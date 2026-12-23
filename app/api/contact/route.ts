import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { sendEnquiryNotification } from "@/lib/whatsapp";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 8192;
const MAX_MESSAGE_LENGTH = 2000;

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function reply(data: Record<string, unknown>, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function fail(error: string, status = 400) {
  return reply({ success: false, error }, status);
}

export async function POST(request: NextRequest) {
  let stage = "Request validation";

  try {
    const contentType = request.headers
      .get("content-type")
      ?.split(";")[0]
      .trim()
      .toLowerCase();

    if (contentType !== "application/json") {
      return fail("Invalid request format.", 415);
    }

    // Read a bounded body before parsing JSON.
    stage = "Reading request body";
    const reader = request.body?.getReader();
    if (!reader) return fail("Missing request body.");

    const decoder = new TextDecoder();
    let rawBody = "";
    let totalBytes = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        totalBytes += value.byteLength;
        if (totalBytes > MAX_BODY_BYTES) {
          await reader.cancel();
          return fail("Request is too large.", 413);
        }

        rawBody += decoder.decode(value, { stream: true });
      }
      rawBody += decoder.decode();
    } finally {
      reader.releaseLock();
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return fail("Invalid request.");
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return fail("Invalid request.");
    }

    const body = parsed as Record<string, unknown>;

    // Validate customer details on the server.
    stage = "Customer details validation";
    const name = clean(body.name || body.fullName);
    const email = clean(body.email).toLowerCase();
    const phone = clean(body.phone);
    const message = clean(body.message);

    if (name.length < 2 || name.length > 120) {
      return fail("Please enter a valid full name.");
    }

    // Email is optional. Validate its format only when supplied.
    if (
      (body.email != null && typeof body.email !== "string") ||
      (email !== "" &&
        (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))
    ) {
      return fail("Please enter a valid email address or leave it blank.");
    }

    if (!phone || phone.length > 40) {
      return fail("Please enter a valid phone number.");
    }

    const parsedPhone = parsePhoneNumberFromString(phone, {
      defaultCountry: "IN",
      extract: false,
    });

    if (!parsedPhone?.isValid() || parsedPhone.ext) {
      return fail("Please enter a valid phone number.");
    }

    const internationalPhone = parsedPhone.number;

    // The new contact page includes the preferred city and any selected
    // property type, budget and notes in this existing message field.
    if (!message || message.length > MAX_MESSAGE_LENGTH) {
      return fail("Please provide your preferred city or a message of up to 2000 characters.");
    }

    stage = "Supabase environment configuration";
    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.SUPABASE_SERVICE_ROLE_KEY
    ) {
      throw new Error("Missing Supabase server environment variables");
    }

    stage = "Saving enquiry in Supabase";
    const supabase = getSupabaseAdmin();
    const { error: databaseError } = await supabase
      .from("inquiries")
      .insert({
        name,
        // Keep an empty string when omitted to preserve a text/NOT NULL column.
        email,
        phone: internationalPhone,
        message,
        source: "contact_page",
      });

    if (databaseError) {
      console.error("[Contact API] Database insert failed:", databaseError.code);
      return fail("Unable to submit your enquiry. Please try again.", 500);
    }

    // A notification failure must not cause the customer to resend
    // an enquiry that was already saved successfully.
    stage = "WhatsApp notification";
    try {
      const notification = await sendEnquiryNotification({
        source: "Website Contact Form",
        fullName: name,
        phone: internationalPhone,
        email: email || "Not provided",
        message,
      });

      if (notification.success) {
        console.log("[Contact API] WhatsApp notification accepted");
      } else {
        console.error("[Contact API] WhatsApp notification failed");
      }
    } catch {
      console.error("[Contact API] WhatsApp notification exception");
    }

    return reply({
      success: true,
      message: "Thank you for contacting us! Our RAON ESTATE team will get back to you shortly.",
    });
  } catch (error) {
    console.error("[Contact API] Request failed:", {
      stage,
      type: error instanceof Error ? error.name : "Unknown error",
    });
    return fail("Something went wrong. Please try again later.", 500);
  }
}
