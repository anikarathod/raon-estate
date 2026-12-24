import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

const ALLOWED_ORIGINS = [
  "https://www.raonestate.in",
  "https://raonestate.in",
];

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");

  if (!origin || !ALLOWED_ORIGINS.includes(origin) ||
      (fetchSite && fetchSite !== "same-origin")) {
    return new Response(null, { status: 403 });
  }

  if (Number(request.headers.get("content-length") || 0) > 1024) {
    return new Response(null, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response(null, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return new Response(null, { status: 400 });
  }

  const { propertyId, event } = body as Record<string, unknown>;
  if (typeof propertyId !== "string" ||
      !/^[A-Za-z0-9_-]{1,100}$/.test(propertyId) ||
      (event !== "view" && event !== "whatsapp")) {
    return new Response(null, { status: 400 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return new Response(null, { status: 503 });

  try {
    const supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase.rpc("record_property_analytics", {
      p_property_id: propertyId,
      p_event: event,
    });

    if (error) {
      console.error("Property analytics error:", error.code);
      return new Response(null, { status: 500 });
    }
    return new Response(null, { status: data === true ? 204 : 404 });
  } catch {
    return new Response(null, { status: 500 });
  }
}
