import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { sendEnquiryNotification } from "@/lib/whatsapp";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const clean = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");

const EXPIRY = 3600;

function reply(
  data: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

function fail(error: string, status = 400) {
  return reply(
    {
      success: false,
      error,
    },
    status
  );
}

// Support existing public URLs and private storage paths.

function storagePath(value: unknown): string | null {
  let path = clean(value);

  if (/^https?:\/\//i.test(path)) {
    try {
      const url = new URL(path);

      const origin =
        process.env.NEXT_PUBLIC_SUPABASE_URL;

      if (
        !origin ||
        url.origin !== new URL(origin).origin
      ) {
        return null;
      }

      const prefix =
        "/storage/v1/object/public/floor-plans/";

      if (!url.pathname.startsWith(prefix)) {
        return null;
      }

      path = decodeURIComponent(
        url.pathname.slice(prefix.length)
      );
    } catch {
      return null;
    }
  }

  return path.length <= 500 &&
    /^[a-zA-Z0-9_./-]+\.(jpg|jpeg|png|webp)$/i.test(path) &&
    !path
      .split("/")
      .some(
        (p) => !p || p === "." || p === ".."
      )
    ? path
    : null;
}

export async function POST(request: NextRequest) {
  try {
    // VALIDATE REQUEST FORMAT

    if (
      request.headers
        .get("content-type")
        ?.split(";")[0]
        .trim() !== "application/json"
    ) {
      return fail("Invalid request format.", 415);
    }

    const reader = request.body?.getReader();

    if (!reader) {
      return fail("Missing request.");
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

          return fail("Request too large.", 413);
        }

        raw += decoder.decode(value, {
          stream: true,
        });
      }

      raw += decoder.decode();
    } finally {
      reader.releaseLock();
    }

    let body: Record<string, unknown>;

    try {
      body = JSON.parse(raw);
    } catch {
      return fail("Invalid request.");
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return fail("Invalid request.");
    }

    // EXTRACT CUSTOMER DETAILS

    const propertyId = clean(body.propertyId);
    const fullName = clean(body.fullName);
    const phone = clean(body.phone);
    const email = clean(body.email).toLowerCase();
    const selectedId = clean(body.planId);

    // VALIDATE CONTACT DETAILS

    if (
      !/^[a-zA-Z0-9_-]{1,100}$/.test(propertyId) ||
      fullName.length < 2 ||
      fullName.length > 100 ||
      /[\u0000-\u001f\u007f]/.test(fullName) ||
      phone.length > 40 ||
      email.length > 254 ||
      (email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ||
      !/^floor-plan-\d+$/.test(selectedId)
    ) {
      return fail(
        "Please enter valid contact details."
      );
    }

    const parsed = parsePhoneNumberFromString(
      phone,
      {
        extract: false,
      }
    );

    if (!parsed?.isValid() || parsed.ext) {
      return fail(
        "Please enter a valid phone number."
      );
    }

    const supabase = getSupabaseAdmin();

    // RATE LIMIT PROTECTION

    const limit = async (
      key: string,
      count: number
    ) => {
      const { data, error } = await supabase.rpc(
        "check_brochure_rate_limit",
        {
          p_key: key,
          p_limit: count,
          p_window_seconds: 3600,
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
      !(await limit(`floor:ip:${hash(ip)}`, 20))
    ) {
      return fail(
        "Too many requests. Try again later.",
        429
      );
    }

    if (
      !(await limit(
        `floor:phone:${hash(parsed.number)}`,
        5
      ))
    ) {
      return fail(
        "Too many requests. Try again later.",
        429
      );
    }

    // FETCH PROPERTY

    const { data: property, error } =
      await supabase
        .from("properties")
        .select(
          "id,title,location_city,location_area,builder_id,floor_plans"
        )
        .eq("id", propertyId)
        .eq("listing_type", "buy")
        .maybeSingle();

    if (error) {
      return fail(
        "Unable to load floor plans.",
        500
      );
    }

    if (!property) {
      return fail("Property not found.", 404);
    }

    // PREPARE FLOOR PLANS

    const rawPlans: unknown[] = Array.isArray(
      property.floor_plans
    )
      ? property.floor_plans
      : [];

    const plans = rawPlans
      .filter(
        (
          item: unknown
        ): item is Record<string, unknown> =>
          Boolean(
            item &&
              typeof item === "object" &&
              !Array.isArray(item)
          )
      )
      .map((item, index) => ({
        id: `floor-plan-${index}`,

        configuration:
          clean(item.configuration) ||
          clean(item.title) ||
          "Floor Plan",

        path: storagePath(item.image),
      }));

    const selected = plans.find(
      (plan) =>
        plan.id === selectedId && plan.path
    );

    if (!selected) {
      return fail(
        "This floor plan is not available.",
        404
      );
    }

    const available = plans.filter(
      (plan) => plan.path !== null
    );

    // GENERATE TEMPORARY SIGNED URLS

    const signed = await Promise.all(
      available.map(async (plan) => {
        const { data, error } =
          await supabase.storage
            .from("floor-plans")
            .createSignedUrl(
              plan.path!,
              EXPIRY
            );

        return !error && data?.signedUrl
          ? {
              id: plan.id,
              url: data.signedUrl,
            }
          : null;
      })
    );

    const images = signed.filter(
      (
        item
      ): item is {
        id: string;
        url: string;
      } => item !== null
    );

    if (
      !images.some(
        (item) => item.id === selectedId
      )
    ) {
      return fail(
        "Unable to unlock this floor plan. Please try again.",
        503
      );
    }

    // FETCH BUILDER DETAILS

    let builderName: string | null = null;

    if (property.builder_id) {
      const {
        data: builder,
        error: builderError,
      } = await supabase
        .from("builders")
        .select("name")
        .eq("id", property.builder_id)
        .maybeSingle();

      if (builderError) {
        return fail(
          "Unable to save enquiry.",
          500
        );
      }

      builderName = builder?.name ?? null;
    }

    const configuration =
      `Floor Plan: ${selected.configuration}`.slice(
        0,
        100
      );

    // SAVE FLOOR PLAN ENQUIRY

    const { error: insertError } =
      await supabase
        .from("property_enquiries")
        .insert({
          property_id: String(property.id),
          property_name: property.title,
          builder_name: builderName,
          city: property.location_city,

          full_name: fullName,
          phone: parsed.number,
          email: email || null,

          configuration,
          budget: null,

          consent: false,

          source: "property_popup",
          status: "new",
        });

    if (insertError) {
      return fail(
        "Unable to save enquiry. Please try again.",
        500
      );
    }

    // SEND WHATSAPP NOTIFICATION

    try {
      await sendEnquiryNotification({
        source: "Floor Plan Enquiry",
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

        configuration,
        budget: null,
      });
    } catch {
      console.error(
        "Floor plan enquiry saved; notification failed."
      );
    }

    // UNLOCK FLOOR PLANS

    return reply({
      success: true,
      images,
      expiresIn: EXPIRY,
    });
  } catch {
    console.error("Floor plan enquiry failed.");

    return fail(
      "Unable to unlock floor plans. Please try again later.",
      503
    );
  }
}