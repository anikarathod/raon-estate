import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { parsePhoneNumberFromString } from "libphonenumber-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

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
  const recipient = process.env.WHATSAPP_RECIPIENT_NUMBER || "916305370324";
  const apiVersion = process.env.WHATSAPP_API_VERSION || "v25.0";

  if (!token || !phoneNumberId) {
    return { success: false, error: "WhatsApp environment variables are missing" };
  }

  const bodyText = [
    "NEW PROPERTY ENQUIRY – RAON ESTATE",
    "",
    `Customer Name: ${enquiry.full_name}`,
    `Phone: ${enquiry.phone}`,
    enquiry.email ? `Email: ${enquiry.email}` : null,
    enquiry.property_name ? `Property: ${enquiry.property_name}` : null,
    enquiry.builder_name ? `Builder: ${enquiry.builder_name}` : null,
    enquiry.city ? `City: ${enquiry.city}` : null,
    enquiry.configuration ? `Configuration: ${enquiry.configuration}` : null,
    enquiry.budget ? `Budget: ${enquiry.budget}` : null,
    enquiry.message ? `Message: ${enquiry.message}` : null,
    "",
    `Source: ${enquiry.source || "RAON ESTATE Website"}`,
  ]
    .filter(Boolean)
    .join("\n");

  const url = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`;

  const payload = {
    messaging_product: "whatsapp",
    to: recipient,
    type: "text",
    text: { body: bodyText },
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
        error: data?.error?.message || `WhatsApp API error ${res.status}`,
      };
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Network error" };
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

    // 1. Validate full_name
    if (!full_name || typeof full_name !== "string" || full_name.trim().length < 2) {
      return NextResponse.json(
        { error: "Please enter your full name." },
        { status: 400 }
      );
    }

    // 2. Validate phone (international, E.164)
    if (!phone || typeof phone !== "string") {
      return NextResponse.json(
        { error: "Please enter a valid phone number." },
        { status: 400 }
      );
    }

    const parsedPhone = parsePhoneNumberFromString(phone);
    if (!parsedPhone || !parsedPhone.isValid()) {
      return NextResponse.json(
        { error: "Please enter a valid international phone number." },
        { status: 400 }
      );
    }
    const e164Phone = parsedPhone.number;

    // 3. Validate email if provided
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    // 4. Insert into property_enquiries FIRST
    const { data: inserted, error: dbError } = await supabaseAdmin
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
          status: "New",
          whatsapp_status: "pending",
        },
      ])
      .select("id")
      .single();

    if (dbError) {
      console.error("Supabase insert error:", dbError);
      return NextResponse.json(
        { error: "Unable to save your enquiry. Please try again." },
        { status: 500 }
      );
    }

    // 5. Send WhatsApp notification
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

    // 6. Update WhatsApp status
    await supabaseAdmin
      .from("property_enquiries")
      .update({
        whatsapp_status: waResult.success ? "sent" : "failed",
        whatsapp_error: waResult.success ? null : waResult.error,
      })
      .eq("id", inserted.id);

    // 7. Return success response
    return NextResponse.json({
      success: true,
      message:
        "Thank you for contacting RAON ESTATE. Our team will get back to you shortly.",
    });
  } catch (err: any) {
    console.error("Enquiry API error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}