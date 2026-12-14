
import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { sendEnquiryNotification } from "@/lib/whatsapp";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_SIZE = 8192;

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function hash(value: string): string {
  return createHash("sha256")
    .update(value)
    .digest("hex");
}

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
  let stage = "Request validation";

  try {
    console.log("[Property Enquiry] Request received");

    // ==========================================
    // REQUEST VALIDATION
    // ==========================================

    const contentType =
      request.headers.get("content-type") || "";

    if (
      contentType.split(";")[0].trim().toLowerCase() !==
      "application/json"
    ) {
      return reply(false, 415, "Invalid request format.");
    }

    stage = "Reading request body";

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

        if (bytes > MAX_BODY_SIZE) {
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

    // ==========================================
    // CUSTOMER DETAILS
    // ==========================================

    stage = "Customer validation";

    const propertyId = clean(body.propertyId);
    const fullName = clean(body.fullName);
    const phone = clean(body.phone);
    const email = clean(body.email).toLowerCase();
    const configuration = clean(body.configuration);
    const budget = clean(body.budget);

    if (
      !/^[a-zA-Z0-9_-]{1,100}$/.test(propertyId)
    ) {
      return reply(false, 400, "Invalid property.");
    }

    if (
      fullName.length < 2 ||
      fullName.length > 100 ||
      /[\u0000-\u001F\u007F]/.test(fullName)
    ) {
      return reply(
        false,
        400,
        "Please enter your full name."
      );
    }

    if (!phone || phone.length > 40) {
      return reply(
        false,
        400,
        "Invalid phone number."
      );
    }

    const parsed = parsePhoneNumberFromString(phone, {
      defaultCountry: "IN",
      extract: false,
    });

    if (!parsed?.isValid() || parsed.ext) {
      return reply(
        false,
        400,
        "Please enter a valid phone number."
      );
    }

    const internationalPhone = parsed.number;

    if (
      email.length > 254 ||
      (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    ) {
      return reply(
        false,
        400,
        "Invalid email address."
      );
    }

    if (
      configuration.length > 100 ||
      budget.length > 100 ||
      body.consent !== true
    ) {
      return reply(
        false,
        400,
        "Invalid enquiry details or missing consent."
      );
    }

    console.log(
      "[Property Enquiry] Validation successful"
    );

    // ==========================================
    // SUPABASE CONFIGURATION
    // ==========================================

    stage = "Supabase configuration";

    console.log("[Property Enquiry] Configuration:", {
      hasSupabaseUrl: Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_URL
      ),
      hasServiceRoleKey: Boolean(
        process.env.SUPABASE_SERVICE_ROLE_KEY
      ),
    });

    const supabase = getSupabaseAdmin();

    console.log(
      "[Property Enquiry] Supabase client ready"
    );

    // ==========================================
    // RATE LIMITING
    // ==========================================

    stage = "Rate limiting";

    async function checkRateLimit(
      key: string,
      count: number,
      seconds: number
    ): Promise<boolean> {
      const { data, error } = await supabase.rpc(
        "check_brochure_rate_limit",
        {
          p_key: key,
          p_limit: count,
          p_window_seconds: seconds,
        }
      );

      if (error) {
        console.error(
          "[Property Enquiry] Rate limit failed:",
          {
            code: error.code,
            message: error.message,
          }
        );

        throw new Error("RATE_LIMIT_UNAVAILABLE");
      }

      return data === true;
    }

    const ip =
      process.env.VERCEL === "1"
        ? request.headers
            .get("x-vercel-forwarded-for")
            ?.split(",")[0]
            ?.trim()
        : undefined;

    if (ip && ip.length <= 100) {
      stage = "IP rate limiting";

      const ipAllowed = await checkRateLimit(
        `popup:ip:${hash(ip)}`,
        20,
        3600
      );

      if (!ipAllowed) {
        return reply(
          false,
          429,
          "Too many requests. Please try again later."
        );
      }
    }

    stage = "Phone rate limiting";

    const phoneAllowed = await checkRateLimit(
      `popup:phone:${hash(internationalPhone)}`,
      5,
      3600
    );

    if (!phoneAllowed) {
      return reply(
        false,
        429,
        "Too many enquiries. Please try again later."
      );
    }

    console.log(
      "[Property Enquiry] Rate limit passed"
    );

    // ==========================================
    // VERIFY PROPERTY
    // ==========================================

    stage = "Property lookup";

    const {
      data: property,
      error: propertyError,
    } = await supabase
      .from("properties")
      .select(
        "id,title,location_city,location_area,builder_id"
      )
      .eq("id", propertyId)
      .eq("listing_type", "buy")
      .maybeSingle();

    if (propertyError) {
      console.error(
        "[Property Enquiry] Property lookup failed:",
        {
          code: propertyError.code,
          message: propertyError.message,
        }
      );

      return reply(
        false,
        500,
        "Unable to process enquiry."
      );
    }

    if (!property) {
      return reply(
        false,
        404,
        "Property not found."
      );
    }

    console.log(
      "[Property Enquiry] Property verified"
    );

    // ==========================================
    // FETCH BUILDER
    // ==========================================

    stage = "Builder lookup";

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
        console.error(
          "[Property Enquiry] Builder lookup failed:",
          {
            code: builderError.code,
            message: builderError.message,
          }
        );

        return reply(
          false,
          500,
          "Unable to process enquiry."
        );
      }

      builderName = builder?.name ?? null;
    }

    // ==========================================
    // SAVE ENQUIRY IN SUPABASE
    // ==========================================

    stage = "Saving enquiry";

    const { error: insertError } = await supabase
      .from("property_enquiries")
      .insert({
        property_id: String(property.id),
        property_name: property.title,
        builder_name: builderName,
        city: property.location_city,
        full_name: fullName,
        phone: internationalPhone,
        email: email || null,
        configuration: configuration || null,
        budget: budget || null,
        consent: true,
        source: "property_popup",
        status: "new",
      });

    if (insertError) {
      console.error(
        "[Property Enquiry] Database insert failed:",
        {
          code: insertError.code,
          message: insertError.message,
        }
      );

      return reply(
        false,
        500,
        "Unable to save enquiry. Please try again."
      );
    }

    console.log(
      "[Property Enquiry] Enquiry saved successfully"
    );

    // ==========================================
    // WHATSAPP NOTIFICATION
    // ==========================================

    stage = "WhatsApp notification";

    try {
      console.log(
        "[Property Enquiry] Sending WhatsApp notification"
      );

      const notification =
        await sendEnquiryNotification({
          source: "Property Enquiry Popup",
          fullName,
          phone: internationalPhone,
          email: email || null,
          propertyName: property.title,
          city: [
            property.location_area,
            property.location_city,
          ]
            .filter(Boolean)
            .join(", "),
          configuration: configuration || null,
          budget: budget || null,
        });

      if (notification.success) {
        console.log(
          "[Property Enquiry] WhatsApp message accepted by Meta"
        );
      } else {
        console.error(
          "[Property Enquiry] Enquiry saved but WhatsApp notification failed."
        );
      }
    } catch (notificationError) {
      console.error(
        "[Property Enquiry] WhatsApp exception:",
        notificationError instanceof Error
          ? notificationError.name
          : "Unknown error"
      );
    }

    // ==========================================
    // SUCCESS RESPONSE
    // ==========================================

    console.log(
      "[Property Enquiry] Request completed successfully"
    );

    return reply(true);

  } catch (error) {
    console.error(
      "[Property Enquiry] REQUEST FAILED"
    );

    console.error(
      "[Property Enquiry] Failed stage:",
      stage
    );

    console.error(
      "[Property Enquiry] Error name:",
      error instanceof Error
        ? error.name
        : "Unknown error"
    );

    console.error(
      "[Property Enquiry] Error message:",
      error instanceof Error
        ? error.message
        : "Unknown error"
    );

    return reply(
      false,
      503,
      "Unable to process enquiry. Please try again later."
    );
  }
}
