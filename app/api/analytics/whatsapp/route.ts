
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

const ALLOWED_ORIGINS = [
  "https://www.raonestate.in",
  "https://raonestate.in",
];

export async function POST(request: Request) {
  const origin = request.headers.get("origin");

  if (!origin || !ALLOWED_ORIGINS.includes(origin)) {
    return new Response(null, { status: 403 });
  }

  const fetchSite = request.headers.get("sec-fetch-site");

  if (fetchSite && fetchSite !== "same-origin") {
    return new Response(null, { status: 403 });
  }

  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL;

  const supabaseKey =
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return new Response(null, { status: 503 });
  }

  try {
    const supabase = createClient(
      supabaseUrl,
      supabaseKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const { error } = await supabase.rpc(
      "record_whatsapp_click"
    );

    if (error) {
      console.error(
        "WhatsApp analytics error:",
        error.code
      );

      return new Response(null, { status: 500 });
    }

    return new Response(null, { status: 204 });

  } catch {
    return new Response(null, { status: 500 });
  }
}
