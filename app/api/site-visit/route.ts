
import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { sendEnquiryNotification } from "@/lib/whatsapp";
import { marketingAttribution } from "@/lib/marketingAttribution";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const clean = (v: unknown) =>
  typeof v === "string" ? v.trim() : "";

const hash = (v: string) =>
  createHash("sha256").update(v).digest("hex");

function reply(
  success: boolean,
  status = 200,
  error?: string
) {
  return NextResponse.json(
    {
      success,
      ...(error ? { error } : {}),
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function POST(request: NextRequest) {
  try {
    /* ==========================================
       REQUEST VALIDATION
    ========================================== */

    if (
      request.headers
        .get("content-type")
        ?.split(";")[0]
        .trim() !== "application/json"
    ) {
      return reply(false, 415, "Invalid request format.");
    }

    const reader = request.body?.getReader();

    if (!reader) {
      return reply(false, 400, "Missing request body.");
    }

    const decoder = new TextDecoder();

    let raw = "";
    let bytes = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        bytes += value.byteLength;

        if (bytes > 8192) {
          await reader.cancel();

          return reply(
            false,
            413,
            "Request is too large."
          );
        }

        raw += decoder.decode(value, {
          stream: true,
        });
      }

      raw += decoder.decode();
    } finally {
      reader.releaseLock();
    }

    let body;

    try {
      body = JSON.parse(raw);
    } catch {
      return reply(false, 400, "Invalid request.");
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return reply(false, 400, "Invalid request.");
    }

    /* ==========================================
       CUSTOMER AND VISIT DETAILS
    ========================================== */

    const propertyId = clean(body.propertyId);
    const fullName = clean(body.fullName);
    const phone = clean(body.phone);
    const email = clean(body.email).toLowerCase();
    const visitDate = clean(body.visitDate);
    const visitTime = clean(body.visitTime);
    const message = clean(body.message);

    /* ==========================================
       MARKETING ATTRIBUTION
    ========================================== */

    const attribution = marketingAttribution(
      body.attribution
    );

    /* ==========================================
       DATE VALIDATION — IST
    ========================================== */

    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());

    const part = (type: string) =>
      today.find((p) => p.type === type)?.value;

    const todayISO =
      `${part("year")}-${part("month")}-${part("day")}`;

    const date = new Date(`${visitDate}T00:00:00Z`);

    const slots = [
      "10:00 AM - 12:00 PM",
      "12:00 PM - 02:00 PM",
      "02:00 PM - 04:00 PM",
      "04:00 PM - 06:00 PM",
    ];

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(visitDate) ||
      !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== visitDate ||
      visitDate < todayISO ||
      !slots.includes(visitTime)
    ) {
      return reply(
        false,
        400,
        "Please select a valid visit date and time."
      );
    }

    /* ==========================================
       CUSTOMER VALIDATION
    ========================================== */

    if (!/^[a-zA-Z0-9_-]{1,100}$/.test(propertyId)) {
      return reply(false, 400, "Invalid property.");
    }

    if (fullName.length < 2 || fullName.length > 100) {
      return reply(
        false,
        400,
        "Please enter your full name."
      );
    }

    if (!phone || phone.length > 40) {
      return reply(false, 400, "Invalid phone number.");
    }

    const parsed = parsePhoneNumberFromString(phone, {
      extract: false,
    });

    if (!parsed?.isValid() || parsed.ext) {
      return reply(false, 400, "Invalid phone number.");
    }

    if (
      email.length > 254 ||
      (email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    ) {
      return reply(false, 400, "Invalid email address.");
    }

    if (message.length > 1000) {
      return reply(false, 400, "Invalid visit details.");
    }

    /* ==========================================
       SUPABASE CONFIGURATION
    ========================================== */

    const supabase = getSupabaseAdmin();

    /* ==========================================
       RATE LIMITING
    ========================================== */

    const limit = async (
      key: string,
      count: number,
      seconds: number
    ) => {
      const { data, error } = await supabase.rpc(
        "check_brochure_rate_limit",
        {
          p_key: key,
          p_limit: count,
          p_window_seconds: seconds,
        }
      );

      if (error) {
        throw new Error("Rate limit unavailable");
      }

      return data === true;
    };

    const ip =
      process.env.VERCEL === "1"
        ? request.headers
            .get("x-vercel-forwarded-for")
            ?.split(",")[0]
            .trim()
        : undefined;

    if (
      ip &&
      !(await limit(
        `site-visit:ip:${hash(ip)}`,
        20,
        3600
      ))
    ) {
      return reply(
        false,
        429,
        "Too many requests. Please try again later."
      );
    }

    if (
      !(await limit(
        `site-visit:phone:${hash(parsed.number)}`,
        5,
        3600
      ))
    ) {
      return reply(
        false,
        429,
        "Too many enquiries. Please try again later."
      );
    }

    /* ==========================================
       VERIFY PROPERTY
    ========================================== */

    const {
      data: property,
      error: propertyError,
    } = await supabase
      .from("properties")
      .select("id,title,location_city,location_area")
      .eq("id", propertyId)
      .eq("listing_type", "buy")
      .maybeSingle();

    if (propertyError) {
      return reply(
        false,
        500,
        "Unable to process enquiry."
      );
    }

    if (!property) {
      return reply(false, 404, "Property not found.");
    }

    /* ==========================================
       SAVE SITE VISIT WITH MARKETING SOURCE
    ========================================== */

    const { error } = await supabase
      .from("site_visit_requests")
      .insert({
        property_id: property.id,
        property_name: property.title,
        city: property.location_city,
        full_name: fullName,
        phone: parsed.number,
        email: email || null,
        visit_date: visitDate,
        visit_time: visitTime,
        message: message || null,
        consent: false,

        // Marketing campaign information
        ...attribution,
      });

    if (error) {
      console.error("Site visit insert failed:", error.code);

      return reply(
        false,
        500,
        "Unable to save enquiry. Please try again."
      );
    }

    /* ==========================================
       WHATSAPP NOTIFICATION
    ========================================== */

    try {
      const notification = await sendEnquiryNotification({
        source: "Site Visit Request",
        fullName,
        phone: parsed.number,
        email: email || null,
        propertyName: property.title,
        city: [
          property.location_area,
          property.location_city,
        ]
          .filter(Boolean)
          .join(", "),
        visitDate,
        visitTime: `${visitTime} IST`,
        message: message || null,
      });

      if (!notification.success) {
        console.error(
          "Site visit saved; WhatsApp notification failed."
        );
      }
    } catch {
      console.error(
        "Site visit saved; WhatsApp notification failed."
      );
    }

    /* ==========================================
       SUCCESS RESPONSE
    ========================================== */

    return reply(true);
  } catch {
    console.error("Site visit API failed.");

    return reply(
      false,
      503,
      "Unable to process enquiry. Please try again later."
    );
  }
}
