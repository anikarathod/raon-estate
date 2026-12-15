
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { parsePhoneNumberFromString } from "libphonenumber-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

function getErrorMessage(
  error: unknown,
  fallback: string
): string {
  if (error instanceof Error) {
    return error.message || fallback;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message || fallback;
  }

  return fallback;
}

async function sendWhatsAppNotification(enquiry: {
  full_name: string;
  phone: string;
  email?: string;
  property_name?: string;
  builder_name?: string;
  city?: string;
  configuration?: string;
  budget?: string;
  message?: string;
  source?: string;
}) {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  const recipient =
    process.env.WHATSAPP_RECIPIENT_NUMBER || "916305370324";

  const apiVersion =
    process.env.WHATSAPP_API_VERSION || "v25.0";

  if (!token || !phoneNumberId) {
    return {
      success: false,
      error: "WhatsApp environment variables are missing",
    };
  }

  const bodyText = [
    "NEW PROPERTY ENQUIRY – RAON ESTATE",
    "",
    `Customer Name: ${enquiry.full_name}`,
    `Phone: ${enquiry.phone}`,
    enquiry.email ? `Email: ${enquiry.email}` : null,
    enquiry.property_name
      ? `Property: ${enquiry.property_name}`
      : null,
    enquiry.builder_name
      ? `Builder: ${enquiry.builder_name}`
      : null,
    enquiry.city ? `City: ${enquiry.city}` : null,
    enquiry.configuration
      ? `Configuration: ${enquiry.configuration}`
      : null,
    enquiry.budget ? `Budget: ${enquiry.budget}` : null,
    enquiry.message ? `Message: ${enquiry.message}` : null,
    "",
    `Source: ${enquiry.source || "RAON ESTATE Website"}`,
  ]
    .filter(Boolean)
    .join("\n");

  const url =
    `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`;

  const payload = {
    messaging_product: "whatsapp",
    to: recipient,
    type: "text",
    text: {
      body: bodyText,
    },
  };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      return {
        success: false,
        error:
          data?.error?.message ||
          `WhatsApp API error ${res.status}`,
      };
    }

    return { success: true };

  } catch (err: unknown) {
    return {
      success: false,
      error: getErrorMessage(err, "Network error"),
    };
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const {
      property_id,
      property_name,
      builder_name,
      city,
      full_name,
      phone,
      email,
      configuration,
      budget,
      message,
      consent = true,
      source = "RAON ESTATE Website",
    } = body;

    // ========================================
    // 1. VALIDATE FULL NAME
    // ========================================

    if (
      !full_name ||
      typeof full_name !== "string" ||
      full_name.trim().length < 2
    ) {
      return NextResponse.json(
        { error: "Please enter your full name." },
        { status: 400 }
      );
    }

    // ========================================
    // 2. VALIDATE INTERNATIONAL PHONE
    // ========================================

    if (!phone || typeof phone !== "string") {
      return NextResponse.json(
        { error: "Please enter a valid phone number." },
        { status: 400 }
      );
    }

    const parsedPhone =
      parsePhoneNumberFromString(phone);

    if (!parsedPhone || !parsedPhone.isValid()) {
      return NextResponse.json(
        {
          error:
            "Please enter a valid international phone number.",
        },
        { status: 400 }
      );
    }

    const e164Phone = parsedPhone.number;

    // ========================================
    // 3. VALIDATE EMAIL
    // ========================================

    if (
      email &&
      (
        typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      )
    ) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    // ========================================
    // 4. SAVE ENQUIRY TO SUPABASE
    // ========================================

    const { data: inserted, error: dbError } =
      await supabaseAdmin
        .from("property_enquiries")
        .insert([
          {
            property_id: property_id || null,
            property_name: property_name || null,
            builder_name: builder_name || null,
            city: city || null,
            full_name: full_name.trim(),
            phone: e164Phone,
            email: email?.trim() || null,
            configuration: configuration || null,
            budget: budget || null,
            message: message?.trim() || null,
            consent: Boolean(consent),
            source,
            status: "new",
            whatsapp_status: "pending",
          },
        ])
        .select("id")
        .single();

    if (dbError || !inserted) {
      console.error(
        "Supabase insert error:",
        dbError?.message || "Insert not confirmed"
      );

      return NextResponse.json(
        {
          error:
            "Unable to save your enquiry. Please try again.",
        },
        { status: 500 }
      );
    }

    // ========================================
    // 5. SEND WHATSAPP NOTIFICATION
    // ========================================

    const waResult = await sendWhatsAppNotification({
      full_name: full_name.trim(),
      phone: e164Phone,
      email: email?.trim() || undefined,
      property_name: property_name || undefined,
      builder_name: builder_name || undefined,
      city: city || undefined,
      configuration: configuration || undefined,
      budget: budget || undefined,
      message: message?.trim() || undefined,
      source,
    });

    // ========================================
    // 6. UPDATE WHATSAPP DELIVERY STATUS
    // ========================================

    const { error: updateError } = await supabaseAdmin
      .from("property_enquiries")
      .update({
        whatsapp_status: waResult.success
          ? "sent"
          : "failed",
        whatsapp_error: waResult.success
          ? null
          : waResult.error,
      })
      .eq("id", inserted.id);

    if (updateError) {
      console.error(
        "WhatsApp status update failed:",
        updateError.message
      );
    }

    // ========================================
    // 7. RETURN SUCCESS RESPONSE
    // ========================================

    return NextResponse.json({
      success: true,
      message:
        "Thank you for contacting RAON ESTATE. Our team will get back to you shortly.",
    });

  } catch (err: unknown) {
    console.error(
      "Enquiry API error:",
      getErrorMessage(err, "Unknown enquiry API error")
    );

    return NextResponse.json(
      {
        error:
          "Something went wrong. Please try again.",
      },
      { status: 500 }
    );
  }
}
