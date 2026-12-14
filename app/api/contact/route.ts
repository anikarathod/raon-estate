
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { sendEnquiryNotification } from "@/lib/whatsapp";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: NextRequest) {
  try {
    if (
      !request.headers
        .get("content-type")
        ?.includes("application/json")
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid request format.",
        },
        { status: 415 }
      );
    }

    const rawBody = await request.text();

    if (new TextEncoder().encode(rawBody).length > 8192) {
      return NextResponse.json(
        {
          success: false,
          error: "Request is too large.",
        },
        { status: 413 }
      );
    }

    let body;

    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid request.",
        },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid request.",
        },
        { status: 400 }
      );
    }

    const name = clean(body.name || body.fullName);
    const email = clean(body.email).toLowerCase();
    const phone = clean(body.phone);
    const message = clean(body.message);

    // Validate customer name

    if (name.length < 2 || name.length > 120) {
      return NextResponse.json(
        {
          success: false,
          error: "Please enter a valid full name.",
        },
        { status: 400 }
      );
    }

    // Validate email

    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Please enter a valid email address.",
        },
        { status: 400 }
      );
    }

    // Validate international phone number

    const parsedPhone = parsePhoneNumberFromString(phone, {
      defaultCountry: "IN",
      extract: false,
    });

    if (
      phone.length > 40 ||
      !parsedPhone ||
      !parsedPhone.isValid() ||
      parsedPhone.ext
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Please enter a valid phone number.",
        },
        { status: 400 }
      );
    }

    const internationalPhone = parsedPhone.number;

    // Validate customer message

    if (!message || message.length > 2000) {
      return NextResponse.json(
        {
          success: false,
          error: "Please enter a message of up to 2000 characters.",
        },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    // Save enquiry in Supabase first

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
      console.error(
        "Contact enquiry database error:",
        databaseError.code
      );

      return NextResponse.json(
        {
          success: false,
          error:
            "Unable to submit your enquiry. Please try again.",
        },
        { status: 500 }
      );
    }

    // Send WhatsApp notification to RAON ESTATE

    try {
      const notification = await sendEnquiryNotification({
        source: "Website Contact Form",
        fullName: name,
        phone: internationalPhone,
        email,
        message,
      });

      if (!notification.success) {
        console.error(
          "Contact enquiry saved, but WhatsApp notification failed."
        );
      }
    } catch {
      console.error(
        "Contact enquiry saved, but notification encountered an error."
      );
    }

    // Return success without opening WhatsApp

    return NextResponse.json(
      {
        success: true,
        message:
          "Thank you for contacting us! Our RAON ESTATE team will get back to you shortly.",
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch {
    console.error("Contact API request failed.");

    return NextResponse.json(
      {
        success: false,
        error: "Something went wrong. Please try again later.",
      },
      { status: 500 }
    );
  }
}
