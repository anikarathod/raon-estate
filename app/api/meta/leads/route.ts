import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// ========================================
// RAON ESTATE META CONFIGURATION
// ========================================

const PAGE_ID = "1514380475087669";

const FORMS: Record<string, string> = {
  "1142055662165528": "Goa Luxury Residences",
  "1595135975759738": "Goa Luxury Residences (v1)",
};

const KNOWN_TEST_LEADS = new Set([
  "1483710200000373",
]);

type GraphLead = {
  id: string;
  created_time?: string;
  form_id?: string;
  ad_id?: string;
  field_data?: {
    name: string;
    values: string[];
  }[];
};

type LeadEvent = {
  leadgen_id?: string;
  form_id?: string;
  page_id?: string;
  ad_id?: string;
};

type Notification = {
  object?: string;
  entry?: {
    id?: string;
    changes?: {
      field?: string;
      value?: LeadEvent;
    }[];
  }[];
};

type Config = {
  secret: string;
  pageToken: string;
  version: string;
  url: string;
  serviceKey: string;
};

// ========================================
// ENVIRONMENT VARIABLES
// ========================================

function config(): Config {
  const secret = process.env.META_APP_SECRET;
  const pageToken = process.env.META_PAGE_ACCESS_TOKEN;
  const version =
    process.env.META_GRAPH_API_VERSION || "v27.0";

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (
    !secret ||
    !pageToken ||
    !url ||
    !serviceKey ||
    !/^v\d+\.\d+$/.test(version)
  ) {
    throw new Error(
      "Meta webhook server configuration is incomplete."
    );
  }

  return {
    secret,
    pageToken,
    version,
    url,
    serviceKey,
  };
}

// ========================================
// SECURITY HELPERS
// ========================================

function equalText(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);

  return (
    x.length === y.length &&
    timingSafeEqual(x, y)
  );
}

function signed(
  raw: Buffer,
  signature: string | null,
  secret: string
) {
  if (
    !signature ||
    !/^sha256=[0-9a-f]{64}$/i.test(signature)
  ) {
    return false;
  }

  const expected = createHmac("sha256", secret)
    .update(raw)
    .digest();

  const provided = Buffer.from(
    signature.slice(7),
    "hex"
  );

  return (
    expected.length === provided.length &&
    timingSafeEqual(expected, provided)
  );
}

function numericId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{5,30}$/.test(value)
  );
}

function json(
  body: Record<string, unknown>,
  status = 200
) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

// ========================================
// META WEBHOOK VERIFICATION
// ========================================

export async function GET(req: Request) {
  const verifyToken =
    process.env.META_WEBHOOK_VERIFY_TOKEN;

  const query = new URL(req.url).searchParams;

  const mode = query.get("hub.mode");
  const token = query.get("hub.verify_token");
  const challenge = query.get("hub.challenge");

  console.info("[META VERIFY]", {
    configured: Boolean(verifyToken),
    modeValid: mode === "subscribe",
    tokenPresent: Boolean(token),
    challengePresent: Boolean(challenge),
    tokenMatches: Boolean(
      token && verifyToken && equalText(token, verifyToken)
    ),
  });

  if (!verifyToken) {
    return new Response("Not configured", {
      status: 503,
    });
  }

  if (
    mode === "subscribe" &&
    token &&
    challenge &&
    equalText(token, verifyToken)
  ) {
    return new Response(challenge, {
      status: 200,
      headers: {
        "Content-Type": "text/plain",
        "Cache-Control": "no-store",
      },
    });
  }

  return new Response("Forbidden", {
    status: 403,
  });
}

// ========================================
// META GRAPH API
// ========================================

async function graph<T>(
  id: string,
  fields: string,
  cfg: Config
): Promise<T> {
  if (!numericId(id)) {
    throw new Error("Invalid Meta object ID.");
  }

  const url = new URL(
    `https://graph.facebook.com/${cfg.version}/${id}`
  );

  url.searchParams.set("fields", fields);

  const appSecretProof = createHmac(
    "sha256",
    cfg.secret
  )
    .update(cfg.pageToken)
    .digest("hex");

  url.searchParams.set(
    "appsecret_proof",
    appSecretProof
  );

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${cfg.pageToken}`,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(
      `Meta Graph request failed (HTTP ${response.status}).`
    );
  }

  return (await response.json()) as T;
}

// ========================================
// LEAD FIELD PROCESSING
// ========================================

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

const trim = (
  value: string | undefined,
  max = 500
) => (value || "").trim().slice(0, max);

function valuesFor(lead: GraphLead) {
  const map = new Map<string, string>();

  for (const field of lead.field_data ?? []) {
    if (
      typeof field.name !== "string" ||
      !Array.isArray(field.values)
    ) {
      continue;
    }

    const value = field.values
      .filter(
        (v): v is string => typeof v === "string"
      )
      .join(", ");

    map.set(
      normalize(field.name),
      trim(value, 1000)
    );
  }

  return map;
}

function getField(
  fields: Map<string, string>,
  ...keys: string[]
) {
  for (const key of keys) {
    const value = fields.get(key);

    if (value) return value;
  }

  return "";
}

function dummyLead(
  id: string,
  fields: Map<string, string>
) {
  return (
    KNOWN_TEST_LEADS.has(id) ||
    [...fields.values()].some((value) =>
      /^<?test lead:\s*dummy data\b/i.test(value)
    )
  );
}

// ========================================
// IMPORT LEAD INTO SUPABASE
// ========================================

async function processLead(
  event: LeadEvent,
  cfg: Config,
  db: SupabaseClient
): Promise<"stored" | "test" | "ignored"> {
  const id = event.leadgen_id;
  const form = event.form_id;

  if (
    !numericId(id) ||
    !numericId(form) ||
    !Object.hasOwn(FORMS, form)
  ) {
    return "ignored";
  }

  if (KNOWN_TEST_LEADS.has(id)) {
    return "test";
  }

  const lead = await graph<GraphLead>(
    id,
    "id,created_time,form_id,ad_id,field_data",
    cfg
  );

  if (
    lead.id !== id ||
    lead.form_id !== form ||
    !Array.isArray(lead.field_data)
  ) {
    throw new Error(
      "Meta lead payload does not match the allowed form."
    );
  }

  const fields = valuesFor(lead);

  if (dummyLead(id, fields)) {
    return "test";
  }

  // ========================================
  // CAMPAIGN ATTRIBUTION
  // ========================================

  const adId = numericId(lead.ad_id)
    ? lead.ad_id
    : numericId(event.ad_id)
      ? event.ad_id
      : null;

  let campaignId: string | null = null;
  let campaignName: string | null = null;

  if (adId) {
    try {
      const ad = await graph<{
        campaign?: {
          id?: string;
          name?: string;
        };
      }>(
        adId,
        "campaign{id,name}",
        cfg
      );

      if (numericId(ad.campaign?.id)) {
        campaignId = ad.campaign.id;
      }

      campaignName =
        trim(ad.campaign?.name, 500) || null;
    } catch {
      console.warn(
        "[meta-leads] Campaign metadata unavailable."
      );
    }
  }

  // ========================================
  // CUSTOMER INFORMATION
  // ========================================

  const property = getField(
    fields,
    "which_property_are_you_interested_in",
    "property_type",
    "property_interest",
    "property"
  );

  const timeline = getField(
    fields,
    "when_are_you_planning_to_purchase",
    "purchase_timeline",
    "buying_timeline"
  );

  const budget = getField(
    fields,
    "budget",
    "property_budget",
    "what_is_your_budget",
    "what_is_your_budget_range"
  );

  const name =
    getField(fields, "full_name", "name") ||
    [
      getField(fields, "first_name"),
      getField(fields, "last_name"),
    ]
      .filter(Boolean)
      .join(" ");

  const phone = getField(
    fields,
    "phone_number",
    "phone",
    "mobile_number",
    "mobile"
  );

  const email = getField(
    fields,
    "email",
    "email_address"
  );

  const configuration = getField(
    fields,
    "configuration",
    "bhk",
    "preferred_configuration"
  );

  const contactKeys = new Set([
    "full_name",
    "name",
    "first_name",
    "last_name",
    "phone_number",
    "phone",
    "mobile_number",
    "mobile",
    "email",
    "email_address",
  ]);

  const answers = [...fields.entries()]
    .filter(([key]) => !contactKeys.has(key))
    .map(
      ([key, value]) =>
        `${key.replace(/_/g, " ")}: ${value}`
    );

  const created = lead.created_time
    ? new Date(lead.created_time)
    : new Date();

  if (Number.isNaN(created.getTime())) {
    throw new Error("Invalid Meta lead timestamp.");
  }

  // ========================================
  // DATABASE RECORD
  // ========================================

  const row = {
    // Form reference, not an inventory property ID.
    property_id: `meta-form:${form}`,

    property_name: trim(
      property || FORMS[form],
      500
    ),

    city: "Goa",

    full_name: trim(name, 250),
    phone: trim(phone, 100),
    email: trim(email, 320) || null,

    configuration: trim(configuration) || null,
    budget: trim(budget) || null,

    message: [
      `Meta form: ${FORMS[form]}`,

      timeline
        ? `Purchase timeline: ${timeline}`
        : "",

      ...answers,
    ]
      .filter(Boolean)
      .join("\n")
      .slice(0, 12000),

    source: "meta_lead",
    status: "new",

    // Retain existing database defaults for
    // consent and marketing_source.

    utm_source: "facebook",
    utm_medium: adId
      ? "paid_social"
      : "lead_form",

    utm_campaign: campaignName,

    meta_lead_id: id,
    meta_form_id: form,
    meta_ad_id: adId,
    meta_campaign_id: campaignId,

    created_at: created.toISOString(),
  };

  // Prevent duplicate imports without overwriting
  // admin notes, follow-ups or lead status.

  const { error } = await db
    .from("property_enquiries")
    .upsert(row, {
      onConflict: "meta_lead_id",
      ignoreDuplicates: true,
    });

  if (error) {
    console.error(
      "[meta-leads] Database write failed:",
      error.code || "unknown"
    );

    throw new Error("Lead could not be stored.");
  }

  return "stored";
}

// ========================================
// RECEIVE META WEBHOOK NOTIFICATIONS
// ========================================

export async function POST(req: Request) {
  let cfg: Config;

  try {
    cfg = config();
  } catch {
    console.error(
      "[meta-leads] Missing server configuration."
    );

    return json(
      { error: "Service unavailable" },
      503
    );
  }

  const length = Number(
    req.headers.get("content-length") || "0"
  );

  if (length > 2_000_000) {
    return json(
      { error: "Payload too large" },
      413
    );
  }

  const raw = Buffer.from(
    await req.arrayBuffer()
  );

  if (raw.byteLength > 2_000_000) {
    return json(
      { error: "Payload too large" },
      413
    );
  }

  const signature = req.headers.get(
    "x-hub-signature-256"
  );

  if (!signed(raw, signature, cfg.secret)) {
    return json(
      { error: "Invalid signature" },
      403
    );
  }

  let notification: Notification;

  try {
    notification = JSON.parse(
      raw.toString("utf8")
    );
  } catch {
    return json(
      { error: "Malformed payload" },
      400
    );
  }

  if (
    notification?.object !== "page" ||
    !Array.isArray(notification.entry)
  ) {
    return json({
      received: true,
      ignored: true,
    });
  }

  // ========================================
  // SECURE SERVER-SIDE SUPABASE CLIENT
  // ========================================

  const db = createClient(
    cfg.url,
    cfg.serviceKey,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    }
  );

  const events = new Map<string, LeadEvent>();

  for (const entry of notification.entry) {
    if (
      entry?.id !== PAGE_ID ||
      !Array.isArray(entry.changes)
    ) {
      continue;
    }

    for (const change of entry.changes) {
      const event = change?.value;

      if (
        change?.field !== "leadgen" ||
        !event ||
        !numericId(event.leadgen_id)
      ) {
        continue;
      }

      if (
        event.page_id &&
        event.page_id !== PAGE_ID
      ) {
        continue;
      }

      events.set(
        event.leadgen_id,
        event
      );
    }
  }

  // ========================================
  // PROCESS LEADS
  // ========================================

  let stored = 0;
  let tests = 0;
  let ignored = 0;
  let failed = 0;

  const list = [...events.values()];

  // Limit concurrent requests for this
  // low-volume webhook.

  for (let i = 0; i < list.length; i += 4) {
    await Promise.all(
      list.slice(i, i + 4).map(async (event) => {
        try {
          const outcome = await processLead(
            event,
            cfg,
            db
          );

          if (outcome === "stored") {
            stored++;
          } else if (outcome === "test") {
            tests++;
          } else {
            ignored++;
          }
        } catch {
          failed++;

          console.error(
            "[meta-leads] Lead import failed; retry requested."
          );
        }
      })
    );
  }

  // ========================================
  // SAFE RESPONSE
  // ========================================

  console.info("[meta-leads]", {
    storedOrAlreadyPresent: stored,
    tests,
    ignored,
    failed,
  });

  return json(
    {
      received: failed === 0,
      storedOrAlreadyPresent: stored,
      tests,
      ignored,
      failed,
    },
    failed ? 503 : 200
  );
}
