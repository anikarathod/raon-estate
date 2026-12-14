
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

export async function POST(request: NextRequest) {
  let stage = "Request validation";

  try {
    console.log("[Contact API] Request received");

    if (
      request.headers
        .get("content-type")
        ?.split(";")[0]
        .trim()
        .toLowerCase() !== "application/json"
    ) {
      return reply(
        {
          success: false,
          error: "Invalid request format.",
        },
        415
      );
    }

    // ========================================
    // READ REQUEST BODY
    // ========================================

    stage = "Reading request body";

    const reader = request.body?.getReader();

    if (!reader) {
      return reply(
        {
          success: false,
          error: "Missing request body.",
        },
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
        {
          success: false,
          error: "Invalid request.",
        },
        400
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return reply(
        {
          success: false,
          error: "Invalid request.",
        },
        400
      );
    }

    // ========================================
    // CUSTOMER DETAILS
    // ========================================

    stage = "Customer details validation";

    const name = clean(body.name || body.fullName);
    const email = clean(body.email).toLowerCase();
    const phone = clean(body.phone);
    const message = clean(body.message);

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

    // Validate phone number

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

    // Validate message

    if (!message || message.length > 2000) {
      return reply(
        {
          success: false,
          error:
            "Please enter a message of up to 2000 characters.",
        },
        400
      );
    }

    console.log("[Contact API] Validation successful");

    // ========================================
    // CHECK SUPABASE CONFIGURATION
    // ========================================

    stage = "Supabase environment configuration";

    const hasSupabaseUrl = Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL
    );

    const hasServiceRoleKey = Boolean(
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    console.log("[Contact API] Supabase configuration:", {
      hasSupabaseUrl,
      hasServiceRoleKey,
    });

    if (!hasSupabaseUrl || !hasServiceRoleKey) {
      throw new Error(
        "Missing Supabase server environment variables"
      );
    }

    // ========================================
    // INITIALISE SUPABASE
    // ========================================

    stage = "Supabase admin initialisation";

    const supabase = getSupabaseAdmin();

    console.log("[Contact API] Supabase client ready");

    // ========================================
    // SAVE CUSTOMER ENQUIRY
    // ========================================

    stage = "Saving enquiry in Supabase";

    const { error: databaseError } = await supabase
      .from("inquiries")
      .insert({
        name,
        email,
        phone: internationalPhone,
        message,
        source: "contact_page",
      });

    if (databaseError) {
      console.error("[Contact API] Database error:", {
        code: databaseError.code,
        message: databaseError.message,
      });

      return reply(
        {
          success: false,
          error:
            "Unable to submit your enquiry. Please try again.",
        },
        500
      );
    }

    console.log(
      "[Contact API] Enquiry saved successfully"
    );

    // ========================================
    // SEND WHATSAPP NOTIFICATION
    // ========================================

    stage = "WhatsApp notification";

    try {
      console.log(
        "[Contact API] Sending WhatsApp notification"
      );

      console.log("[Contact API] WhatsApp configuration:", {
        hasAccessToken: Boolean(
          process.env.WHATSAPP_ACCESS_TOKEN
        ),
        hasPhoneNumberId: Boolean(
          process.env.WHATSAPP_PHONE_NUMBER_ID
        ),
        hasRecipientNumber: Boolean(
          process.env.WHATSAPP_RECIPIENT_NUMBER
        ),
      });

      const notification =
        await sendEnquiryNotification({
          source: "Website Contact Form",
          fullName: name,
          phone: internationalPhone,
          email,
          message,
        });

      if (notification.success) {
        console.log(
          "[Contact API] WhatsApp message accepted by Meta"
        );
      } else {
        console.error(
          "[Contact API] WhatsApp notification failed:",
          notification.error
        );
      }
    } catch (notificationError) {
      console.error(
        "[Contact API] WhatsApp exception:",
        notificationError instanceof Error
          ? notificationError.name
          : "Unknown error"
      );
    }

    // ========================================
    // SUCCESS RESPONSE
    // ========================================

    console.log(
      "[Contact API] Request completed successfully"
    );

    return reply({
      success: true,
      message:
        "Thank you for contacting us! Our RAON ESTATE team will get back to you shortly.",
    });

  } catch (error) {

    // ========================================
    // DETAILED ERROR LOGGING
    // ========================================

    console.error("[Contact API] REQUEST FAILED");

    console.error("[Contact API] Failed stage:", stage);

    console.error(
      "[Contact API] Error name:",
      error instanceof Error
        ? error.name
        : "Unknown error"
    );

    console.error(
      "[Contact API] Error message:",
      error instanceof Error
        ? error.message
        : "Unknown error"
    );

    return reply(
      {
        success: false,
        error:
          "Something went wrong. Please try again later.",
      },
      500
    );
  }
}
