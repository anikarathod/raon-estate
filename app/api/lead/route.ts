
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { sendEnquiryNotification } from "@/lib/whatsapp";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function reply(
  body: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    if (
      !request.headers
        .get("content-type")
        ?.includes("application/json")
    ) {
      return reply(
        { success: false, error: "Invalid request format." },
        415
      );
    }

    const reader = request.body?.getReader();

    if (!reader) {
      return reply(
        { success: false, error: "Missing request body." },
        400
      );
    }

    const decoder = new TextDecoder();
    let rawBody = "";
    let totalBytes = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        totalBytes += value.byteLength;

        if (totalBytes > 8192) {
          await reader.cancel();

          return reply(
            {
              success: false,
              error: "Request is too large.",
            },
            413
          );
        }

        rawBody += decoder.decode(value, {
          stream: true,
        });
      }

      rawBody += decoder.decode();
    } finally {
      reader.releaseLock();
    }

    let body;

    try {
      body = JSON.parse(rawBody);
    } catch {
      return reply(
        { success: false, error: "Invalid request." },
        400
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return reply(
        { success: false, error: "Invalid request." },
        400
      );
    }

    const propertyId = clean(body.propertyId);
    const name = clean(body.name);
    const email = clean(body.email).toLowerCase();
    const phone = clean(body.phone);
    const message = clean(body.message);

    // Validate property ID

    if (
      !propertyId ||
      propertyId.length > 100 ||
      !/^[a-zA-Z0-9_-]+$/.test(propertyId)
    ) {
      return reply(
        {
          success: false,
          error: "Invalid property.",
        },
        400
      );
    }

    // Validate customer name

    if (name.length < 2 || name.length > 120) {
      return reply(
        {
          success: false,
          error: "Please enter a valid full name.",
        },
        400
      );
    }

    // Validate email

    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return reply(
        {
          success: false,
          error: "Please enter a valid email address.",
        },
        400
      );
    }

    // Validate international phone number

    if (!phone || phone.length > 40) {
      return reply(
        {
          success: false,
          error: "Please enter a valid phone number.",
        },
        400
      );
    }

    const parsedPhone = parsePhoneNumberFromString(
      phone,
      {
        defaultCountry: "IN",
        extract: false,
      }
    );

    if (
      !parsedPhone ||
      !parsedPhone.isValid() ||
      parsedPhone.ext
    ) {
      return reply(
        {
          success: false,
          error: "Please enter a valid phone number.",
        },
        400
      );
    }

    const internationalPhone = parsedPhone.number;

    if (message.length > 2000) {
      return reply(
        {
          success: false,
          error: "Message cannot exceed 2000 characters.",
        },
        400
      );
    }

    const supabase = getSupabaseAdmin();

    // Fetch actual property details from Supabase

    const {
      data: property,
      error: propertyError,
    } = await supabase
      .from("properties")
      .select("id, title, location_city, location_area")
      .eq("id", propertyId)
      .eq("listing_type", "buy")
      .maybeSingle();

    if (propertyError) {
      console.error(
        "Property lookup failed:",
        propertyError.code
      );

      return reply(
        {
          success: false,
          error: "Unable to process this enquiry.",
        },
        500
      );
    }

    if (!property) {
      return reply(
        {
          success: false,
          error: "Property not found.",
        },
        404
      );
    }

    // Rate limit repeated enquiries

    const {
      data: allowed,
      error: rateLimitError,
    } = await supabase.rpc(
      "check_brochure_rate_limit",
      {
        p_key: `lead:${internationalPhone}`,
        p_limit: 5,
        p_window_seconds: 3600,
      }
    );

    if (rateLimitError) {
      console.error(
        "Lead rate limit failed:",
        rateLimitError.code
      );

      return reply(
        {
          success: false,
          error: "Please try again later.",
        },
        503
      );
    }

    if (allowed !== true) {
      return reply(
        {
          success: false,
          error:
            "Too many enquiries. Please try again later.",
        },
        429
      );
    }

    // Save enquiry in Supabase

    const { error: databaseError } = await supabase
      .from("inquiries")
      .insert({
        property_id: property.id,
        name,
        email,
        phone: internationalPhone,
        message: message || null,
        source: "property_detail",
      });

    if (databaseError) {
      console.error(
        "Lead database error:",
        databaseError.code
      );

      return reply(
        {
          success: false,
          error:
            "Unable to submit your enquiry. Please try again.",
        },
        500
      );
    }

    // Send WhatsApp notification

    try {
      const location = [
        property.location_area,
        property.location_city,
      ]
        .filter(Boolean)
        .join(", ");

      const notification =
        await sendEnquiryNotification({
          source: "Property Details Enquiry",
          fullName: name,
          phone: internationalPhone,
          email,
          propertyName: property.title,
          city: location,
          message: message || null,
        });

      if (!notification.success) {
        console.error(
          "Lead saved, but WhatsApp notification failed."
        );
      }
    } catch {
      console.error(
        "Lead saved, but notification encountered an error."
      );
    }

    // Return success without opening WhatsApp

    return reply({
      success: true,
      message:
        "Thank you for your enquiry! Our RAON ESTATE team will get back to you shortly.",
    });
  } catch {
    console.error("Lead API request failed.");

    return reply(
      {
        success: false,
        error: "Something went wrong. Please try again.",
      },
      500
    );
  }
}
