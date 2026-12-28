
function safeTag(value: unknown, limit: number) {
  if (typeof value !== "string") return null;

  const tag = value.trim().toLowerCase();

  if (
    !tag ||
    tag.length > limit ||
    !/^[a-z0-9][a-z0-9_. -]*$/.test(tag)
  ) {
    return null;
  }

  return tag.replace(/ +/g, "_");
}

export function marketingAttribution(value: unknown) {
  const empty = {
    marketing_source: "unknown",
    utm_source: null,
    utm_medium: null,
    utm_campaign: null,
  };

  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return empty;
  }

  const data = value as Record<string, unknown>;

  const utmSource = safeTag(data.utmSource, 64);
  const utmMedium = safeTag(data.utmMedium, 64);
  const utmCampaign = safeTag(data.utmCampaign, 120);

  const candidate =
    typeof data.referrerHost === "string"
      ? data.referrerHost.trim().toLowerCase()
      : "";

  const host =
    candidate.length <= 253 &&
    /^[a-z0-9.-]+$/.test(candidate)
      ? candidate.replace(/\.$/, "")
      : "";

  const domain = (root: string) =>
    host === root || host.endsWith("." + root);

  let source = "direct_or_unknown";

  if (utmSource) {
    if (["instagram", "ig"].includes(utmSource))
      source = "instagram";
    else if (["facebook", "fb"].includes(utmSource))
      source = "facebook";
    else if (utmSource === "meta")
      source = "meta";
    else if (["google", "google_ads"].includes(utmSource))
      source = "google";
    else if (["whatsapp", "wa"].includes(utmSource))
      source = "whatsapp";
    else if (["linkedin", "youtube", "bing"].includes(utmSource))
      source = utmSource;
    else
      source = "other_campaign";
  } else if (domain("instagram.com")) {
    source = "instagram";
  } else if (domain("facebook.com") || domain("fb.com")) {
    source = "facebook";
  } else if (
    domain("google.com") ||
    domain("google.in") ||
    domain("google.co.in")
  ) {
    source = "google";
  } else if (domain("whatsapp.com") || domain("wa.me")) {
    source = "whatsapp";
  } else if (domain("linkedin.com")) {
    source = "linkedin";
  } else if (domain("youtube.com") || domain("youtu.be")) {
    source = "youtube";
  } else if (domain("bing.com")) {
    source = "bing";
  } else if (
    host &&
    !domain("raonestate.in") &&
    host !== "localhost"
  ) {
    source = "other_referral";
  }

  return {
    marketing_source: source,
    utm_source: utmSource,
    utm_medium: utmMedium,
    utm_campaign: utmCampaign,
  };
}
