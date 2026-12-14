import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { sendEnquiryNotification } from "@/lib/whatsapp";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const clean = (v: unknown) => typeof v === "string" ? v.trim() : "";
const hash = (v: string) => createHash("sha256").update(v).digest("hex");
function reply(success: boolean, status = 200, error?: string) {
  return NextResponse.json({ success, ...(error ? { error } : {}) }, {
    status, headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: NextRequest) {
  try {
    if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json")
      return reply(false, 415, "Invalid request format.");
    const reader = request.body?.getReader();
    if (!reader) return reply(false, 400, "Missing request body.");
    const decoder = new TextDecoder();
    let raw = "", bytes = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > 8192) {
          await reader.cancel();
          return reply(false, 413, "Request is too large.");
        }
        raw += decoder.decode(value, { stream: true });
      }
      raw += decoder.decode();
    } finally { reader.releaseLock(); }
    let body;
    try { body = JSON.parse(raw); } catch { return reply(false, 400, "Invalid request."); }
    if (!body || typeof body !== "object" || Array.isArray(body))
      return reply(false, 400, "Invalid request.");
    const propertyId = clean(body.propertyId);
    const fullName = clean(body.fullName);
    const phone = clean(body.phone);
    const email = clean(body.email).toLowerCase();
    const configuration = clean(body.configuration);
    const budget = clean(body.budget);
    if (!/^[a-zA-Z0-9_-]{1,100}$/.test(propertyId)) return reply(false, 400, "Invalid property.");
    if (fullName.length < 2 || fullName.length > 100) return reply(false, 400, "Please enter your full name.");
    if (!phone || phone.length > 40) return reply(false, 400, "Invalid phone number.");
    const parsed = parsePhoneNumberFromString(phone, { extract: false });
    if (!parsed?.isValid() || parsed.ext) return reply(false, 400, "Invalid phone number.");
    if (email.length > 254 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return reply(false, 400, "Invalid email address.");
    if (configuration.length > 100 || budget.length > 100 || body.consent !== true) return reply(false, 400, "Invalid enquiry details or missing consent.");
    const supabase = getSupabaseAdmin();
    const limit = async (key: string, count: number, seconds: number) => {
      const { data, error } = await supabase.rpc("check_brochure_rate_limit", { p_key: key, p_limit: count, p_window_seconds: seconds });
      if (error) throw new Error("Rate limit unavailable");
      return data === true;
    };
    const ip = process.env.VERCEL === "1" ? request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() : undefined;
    if (ip && !(await limit(`popup:ip:${hash(ip)}`, 20, 3600))) return reply(false, 429, "Too many requests. Please try again later.");
    if (!(await limit(`popup:phone:${hash(parsed.number)}`, 5, 3600))) return reply(false, 429, "Too many enquiries. Please try again later.");
    const { data: property, error: propertyError } = await supabase.from("properties").select("id,title,location_city,location_area,builder_id").eq("id", propertyId).eq("listing_type", "buy").maybeSingle();
    if (propertyError) return reply(false, 500, "Unable to process enquiry.");
    if (!property) return reply(false, 404, "Property not found.");
    let builderName: string | null = null;
    if (property.builder_id) {
      const { data: builder, error } = await supabase.from("builders").select("name").eq("id", property.builder_id).maybeSingle();
      if (error) return reply(false, 500, "Unable to process enquiry.");
      builderName = builder?.name ?? null;
    }
    const { error } = await supabase.from("property_enquiries").insert({
      property_id: String(property.id), property_name: property.title,
      builder_name: builderName, city: property.location_city,
      full_name: fullName, phone: parsed.number, email: email || null,
      configuration: configuration || null, budget: budget || null,
      consent: true, source: "property_popup", status: "new",
    });
    if (error) {
      console.error("Property enquiry insert failed:", error.code);
      return reply(false, 500, "Unable to save enquiry. Please try again.");
    }
    try {
      const notification = await sendEnquiryNotification({
        source: "Property Enquiry Popup", fullName, phone: parsed.number,
        email: email || null, propertyName: property.title,
        city: [property.location_area, property.location_city].filter(Boolean).join(", "),
        configuration: configuration || null, budget: budget || null,
      });
      if (!notification.success) console.error("Property enquiry saved; WhatsApp notification failed.");
    } catch { console.error("Property enquiry saved; WhatsApp notification failed."); }
    return reply(true);
  } catch {
    console.error("Property enquiry API failed.");
    return reply(false, 503, "Unable to process enquiry. Please try again later.");
  }
}
