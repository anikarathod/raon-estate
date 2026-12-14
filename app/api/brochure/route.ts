
import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { sendEnquiryNotification } from "@/lib/whatsapp";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_SIZE = 8192;
const SIGNED_URL_EXPIRY = 3600;
const DUPLICATE_WINDOW = 300;

function response(
  data: Record<string, unknown>,
  status = 200,
  headers: Record<string, string> = {}
) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

function clean(value: unknown): string {
  return typeof value === "string"
    ? value.trim()
    : "";
}

function hash(value: string): string {
  return createHash("sha256")
    .update(value)
    .digest("hex");
}

function validBrochurePath(path: string): boolean {
  return (
    path.length > 0 &&
    path.length <= 500 &&
    /^[a-zA-Z0-9_./-]+\.pdf$/i.test(path) &&
    !path.startsWith("/") &&
    !path.split("/").some(
      (part) =>
        part === "" ||
        part === "." ||
        part === ".."
    )
  );
}

async function readBody(
  request: NextRequest
): Promise<unknown> {
  const reader = request.body?.getReader();

  if (!reader) {
    throw new Error("INVALID_BODY");
  }

  const decoder = new TextDecoder();
  let size = 0;
  let text = "";

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      size += value.byteLength;

      if (size > MAX_BODY_SIZE) {
        await reader.cancel();
        throw new Error("BODY_TOO_LARGE");
      }

      text += decoder.decode(value, {
        stream: true,
      });
    }

    text += decoder.decode();

    return JSON.parse(text);
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: NextRequest) {
  try {
    // ==========================================
    // REQUEST VALIDATION
    // ==========================================

    const contentType =
      request.headers.get("content-type") || "";

    if (
      contentType.split(";")[0].trim().toLowerCase()
      !== "application/json"
    ) {
      return response(
        {
          success: false,
          error: "Invalid request format.",
        },
        415
      );
    }

    const contentLength = Number(
      request.headers.get("content-length") || 0
    );

    if (contentLength > MAX_BODY_SIZE) {
      return response(
        {
          success: false,
          error: "Request is too large.",
        },
        413
      );
    }

    let rawBody: unknown;

    try {
      rawBody = await readBody(request);
    } catch (error) {
      const tooLarge =
        error instanceof Error &&
        error.message === "BODY_TOO_LARGE";

      return response(
        {
          success: false,
          error: tooLarge
            ? "Request is too large."
            : "Invalid request data.",
        },
        tooLarge ? 413 : 400
      );
    }

    if (
      !rawBody ||
      typeof rawBody !== "object" ||
      Array.isArray(rawBody)
    ) {
      return response(
        {
          success: false,
          error: "Invalid customer details.",
        },
        400
      );
    }

    const body = rawBody as Record<string, unknown>;

    // ==========================================
    // CUSTOMER DETAILS
    // ==========================================

    const propertyId = clean(body.propertyId);
    const fullName = clean(body.fullName);

    const rawPhone = clean(body.phone);
    const parsedPhone = rawPhone.length <= 40
      ? parsePhoneNumberFromString(rawPhone, {
          defaultCountry: "IN",
          extract: false,
        })
      : undefined;
    const phone = parsedPhone?.number ?? "";

    const email = clean(body.email).toLowerCase();
    const configuration = clean(body.configuration);
    const consent = body.consent === true;

    if (
      !propertyId ||
      propertyId.length > 100 ||
      !/^[a-zA-Z0-9_-]+$/.test(propertyId) ||
      fullName.length < 2 ||
      fullName.length > 120 ||
      /[\u0000-\u001F\u007F]/.test(fullName) ||
      !parsedPhone ||
      !parsedPhone.isValid() ||
      Boolean(parsedPhone.ext) ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      configuration.length > 100 ||
      !consent
    ) {
      return response(
        {
          success: false,
          error:
            "Please enter valid contact details and provide consent.",
        },
        400
      );
    }

    const supabase = getSupabaseAdmin();

    // ==========================================
    // PERSISTENT RATE LIMITING
    // ==========================================

    async function checkRateLimit(
      key: string,
      limit: number,
      seconds: number
    ): Promise<boolean> {
      const { data, error } = await supabase.rpc(
        "check_brochure_rate_limit",
        {
          p_key: key,
          p_limit: limit,
          p_window_seconds: seconds,
        }
      );

      if (error) {
        console.error("Brochure rate limit failed:", {
          code: error.code,
          message: error.message,
        });

        throw new Error("RATE_LIMIT_UNAVAILABLE");
      }

      return data === true;
    }

    // Use Vercel's platform-provided forwarding
    // header only when deployed on Vercel.
    // Do not trust arbitrary client IP headers.

    const ip =
      process.env.VERCEL === "1"
        ? request.headers
            .get("x-vercel-forwarded-for")
            ?.split(",")[0]
            ?.trim()
        : undefined;

    if (ip && ip.length <= 100) {
      const ipAllowed = await checkRateLimit(
        `ip:${hash(ip)}`,
        10,
        3600
      );

      if (!ipAllowed) {
        return response(
          {
            success: false,
            error:
              "Too many requests. Please try again later.",
          },
          429,
          { "Retry-After": "3600" }
        );
      }
    }

    const phoneAllowed = await checkRateLimit(
      `phone:${hash(phone)}`,
      5,
      3600
    );

    if (!phoneAllowed) {
      return response(
        {
          success: false,
          error:
            "Too many brochure requests. Please try again later.",
        },
        429,
        { "Retry-After": "3600" }
      );
    }

    // ==========================================
    // VERIFY PROPERTY
    // ==========================================

    const {
      data: property,
      error: propertyError,
    } = await supabase
      .from("properties")
      .select(
        "id, title, location_city, builder_id, brochure_url"
      )
      .eq("id", propertyId)
      .eq("listing_type", "buy")
      .maybeSingle();

    if (propertyError) {
      console.error(
        "Property lookup failed:",
        propertyError.code
      );

      return response(
        {
          success: false,
          error: "Unable to load the property.",
        },
        500
      );
    }

    if (!property || !property.brochure_url) {
      return response(
        {
          success: false,
          error: "Brochure is currently unavailable.",
        },
        404
      );
    }

    const brochurePath = clean(property.brochure_url);

    if (!validBrochurePath(brochurePath)) {
      return response(
        {
          success: false,
          error: "Brochure is not configured correctly.",
        },
        422
      );
    }

    // ==========================================
    // DUPLICATE SUBMISSION PROTECTION
    // ==========================================

    const duplicateAllowed = await checkRateLimit(
      `duplicate:${hash(
        `${String(property.id)}:${phone}`
      )}`,
      1,
      DUPLICATE_WINDOW
    );

    if (!duplicateAllowed) {
      return response(
        {
          success: false,
          error:
            "A brochure request was recently submitted for this property. Please try again in a few minutes.",
        },
        429,
        { "Retry-After": "300" }
      );
    }

    // ==========================================
    // PREPARE PRIVATE PDF ACCESS
    // ==========================================

    const {
      data: signedData,
      error: signedError,
    } = await supabase.storage
      .from("property-brochures")
      .createSignedUrl(
        brochurePath,
        SIGNED_URL_EXPIRY
      );

    if (signedError || !signedData?.signedUrl) {
      console.error("Brochure signing failed.");

      return response(
        {
          success: false,
          error:
            "The brochure is temporarily unavailable. Please try again later.",
        },
        503
      );
    }

    // ==========================================
    // FETCH BUILDER
    // ==========================================

    let builderName: string | null = null;

    if (property.builder_id) {
      const { data: builder } = await supabase
        .from("builders")
        .select("name")
        .eq("id", property.builder_id)
        .maybeSingle();

      builderName = builder?.name ?? null;
    }

    // ==========================================
    // SAVE CUSTOMER ENQUIRY
    // ==========================================

    const { error: enquiryError } = await supabase
      .from("property_enquiries")
      .insert({
        property_id: String(property.id),
        property_name: property.title,
        builder_name: builderName,
        city: property.location_city,
        full_name: fullName,
        phone,
        email,
        configuration: configuration || null,
        message:
          "Customer requested the project brochure.",
        consent: true,
        source: "brochure_enquiry",
        status: "new",
      });

    if (enquiryError) {
      console.error(
        "Brochure enquiry failed:",
        enquiryError.code
      );

      return response(
        {
          success: false,
          error:
            "Unable to save your enquiry. Please try again later.",
        },
        500
      );
    }

    // Notify the sales team only after the enquiry is saved.
    // Notification failure must not prevent brochure access.
    try {
      const notification = await sendEnquiryNotification({
        source: "Brochure Enquiry",
        fullName,
        phone,
        email,
        propertyName: property.title,
        city: property.location_city,
        configuration: configuration || null,
        message: "Customer requested the project brochure.",
      });

      if (!notification.success) {
        console.error("Brochure enquiry saved, but WhatsApp notification failed.");
      }
    } catch {
      console.error("Brochure enquiry saved, but notification encountered an error.");
    }

    // ==========================================
    // UNLOCK BROCHURE
    // ==========================================

    return response({
      success: true,
      brochureUrl: signedData.signedUrl,
      propertyName: property.title,
      expiresIn: SIGNED_URL_EXPIRY,
    });

  } catch (error) {
    console.error(
      "Brochure API failed:",
      error instanceof Error
        ? error.message
        : "Unknown error"
    );

    return response(
      {
        success: false,
        error:
          "Unable to process the brochure request. Please try again later.",
      },
      503
    );
  }
}
