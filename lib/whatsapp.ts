
import "server-only";

type EnquiryDetails = {
  source: string;
  fullName: string;
  phone: string;
  email?: string | null;
  propertyName?: string | null;
  city?: string | null;
  configuration?: string | null;
  budget?: string | null;
  visitDate?: string | null;
  visitTime?: string | null;
  message?: string | null;
};

type WhatsAppResult = {
  success: boolean;
  messageId?: string;
  error?: string;
};

function getConfig() {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const recipientNumber = process.env.WHATSAPP_RECIPIENT_NUMBER;
  const apiVersion = process.env.WHATSAPP_API_VERSION || "v25.0";

  if (
    !accessToken ||
    !phoneNumberId ||
    !recipientNumber
  ) {
    throw new Error(
      "Missing WhatsApp environment variables"
    );
  }

  if (
    !/^\d+$/.test(phoneNumberId) ||
    !/^\d{7,15}$/.test(recipientNumber) ||
    !/^v\d+\.\d+$/.test(apiVersion)
  ) {
    throw new Error("Invalid WhatsApp configuration");
  }

  return {
    accessToken,
    phoneNumberId,
    recipientNumber,
    apiVersion,
  };
}

async function sendWhatsAppRequest(
  payload: Record<string, unknown>
): Promise<WhatsAppResult> {
  try {
    const config = getConfig();

    const url =
      `https://graph.facebook.com/` +
      `${config.apiVersion}/` +
      `${config.phoneNumberId}/messages`;

    const response = await fetch(url, {
      method: "POST",

      headers: {
        Authorization: `Bearer ${config.accessToken}`,
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: config.recipientNumber,
        ...payload,
      }),

      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("WhatsApp API error:", {
        status: response.status,
        code: data?.error?.code,
        subcode: data?.error?.error_subcode,
      });

      return {
        success: false,
        error: "WhatsApp notification failed",
      };
    }

    const messageId = data?.messages?.[0]?.id;

    if (!messageId) {
      return {
        success: false,
        error: "No WhatsApp message ID returned",
      };
    }

    return {
      success: true,
      messageId,
    };
  } catch {
    console.error("WhatsApp request failed");

    return {
      success: false,
      error: "Unable to send WhatsApp notification",
    };
  }
}

// Send a text message.
// Requires an open WhatsApp conversation window.

export async function sendWhatsAppMessage(
  message: string
): Promise<WhatsAppResult> {
  return sendWhatsAppRequest({
    type: "text",
    text: {
      preview_url: false,
      body: message.slice(0, 4096),
    },
  });
}

// Send an approved WhatsApp message template.

export async function sendWhatsAppTemplate(
  templateName: string,
  parameters: string[] = [],
  languageCode = "en_US"
): Promise<WhatsAppResult> {
  return sendWhatsAppRequest({
    type: "template",

    template: {
      name: templateName,

      language: {
        code: languageCode,
      },

      ...(parameters.length > 0
        ? {
            components: [
              {
                type: "body",
                parameters: parameters.map((value) => ({
                  type: "text",
                  text: value,
                })),
              },
            ],
          }
        : {}),
    },
  });
}

// Format website enquiry notifications.

export async function sendEnquiryNotification(
  details: EnquiryDetails
): Promise<WhatsAppResult> {
  const dateTime = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  const lines = [
    "🔔 *NEW WEBSITE ENQUIRY*",
    "",
    "*RAON ESTATE*",
    "━━━━━━━━━━━━━━━━━━━━",
    "",
    `📋 *Enquiry Type:* ${details.source}`,
    `👤 *Name:* ${details.fullName}`,
    `📞 *Phone:* ${details.phone}`,

    details.email
      ? `📧 *Email:* ${details.email}`
      : "",

    details.propertyName
      ? `🏡 *Property:* ${details.propertyName}`
      : "",

    details.city
      ? `📍 *City:* ${details.city}`
      : "",

    details.configuration
      ? `🏢 *Configuration:* ${details.configuration}`
      : "",

    details.budget
      ? `💰 *Budget:* ${details.budget}`
      : "",

    details.visitDate
      ? `📅 *Visit Date:* ${details.visitDate}`
      : "",

    details.visitTime
      ? `🕒 *Visit Time:* ${details.visitTime}`
      : "",

    details.message
      ? `💬 *Message:* ${details.message}`
      : "",

    "",
    `🕒 *Received:* ${dateTime}`,
    "",
    "━━━━━━━━━━━━━━━━━━━━",
    "Please contact the customer shortly.",
    "",
    "🌐 www.raonestate.in",
    "_A DREAM HOME WITH US FOR YOU_",
  ];

  return sendWhatsAppMessage(
    lines.filter(Boolean).join("\n")
  );
}
