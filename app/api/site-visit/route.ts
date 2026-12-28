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
      headers: { "Cache-Control": "no-store" },
    }
  );
}

export async function POST(request: NextRequest) {
  let stage = "request";

  try {
    /* ==========================================
       VALIDATE REQUEST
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

    stage = "marketing attribution";

    const attribution = marketingAttribution(
      body.attribution
    );

    /* ==========================================
       DATE AND TIME VALIDATION
    ========================================== */

    stage = "form validation";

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
      (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    ) {
      return reply(false, 400, "Invalid email address.");
    }

    if (message.length > 1000) {
      return reply(false, 400, "Invalid visit details.");
    }

    /* ==========================================
       SUPABASE CONNECTION
    ========================================== */

    stage = "Supabase connection";

    const supabase = getSupabaseAdmin();

    /* ==========================================
       RATE LIMITING
    ========================================== */

    stage = "rate limiting";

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
        console.error("SITE VISIT RATE LIMIT ERROR:", {
          code: error.code,
          message: error.message,
          hint: error.hint,
        });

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

    stage = "property lookup";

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
      console.error(
        "SITE VISIT PROPERTY ERROR:",
        propertyError.code
      );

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
       SAVE SITE VISIT REQUEST
    ========================================== */

    stage = "database insert";

    const { error } = await supabase
      .from("site_visit_requests")
      .insert({
        ...attribution,

        property_id: String(property.id),
        property_name: property.title,
        city: property.location_city,

        full_name: fullName,
        phone: parsed.number,
        email: email || null,

        visit_date: visitDate,
        visit_time: visitTime,
        message: message || null,

        // No separate marketing consent collected.
        consent: false,
      });

    if (error) {
      console.error(
        "SITE VISIT DATABASE ERROR:",
        error.code
      );

      return reply(
        false,
        500,
        "Unable to save enquiry. Please try again."
      );
    }

    console.log("SITE VISIT SAVED SUCCESSFULLY");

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

  } catch (error) {
    console.error("SITE VISIT API FAILED AT:", stage);

    console.error(
      "SITE VISIT ERROR TYPE:",
      error instanceof Error
        ? error.name
        : "Unknown error"
    );

    if (
      error instanceof Error &&
      error.message === "Rate limit unavailable"
    ) {
      console.error(error.message);
    }

    return reply(
      false,
      503,
      "Unable to process enquiry. Please try again later."
    );
  }
}