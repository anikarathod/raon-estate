"use client";

import { Suspense, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

type LeadAttribution = {
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  referrerHost: string;
};

// Keep campaign attribution in this browser document's memory only.
// No cookies, localStorage, sessionStorage, or persistent visitor IDs.
let currentAttribution: LeadAttribution | null = null;

function safeTag(value: string | null, limit: number): string | null {
  const tag = value?.trim().toLowerCase() || "";
  if (!tag || tag.length > limit || !/^[a-z0-9][a-z0-9_. -]*$/.test(tag)) {
    return null;
  }
  return tag.replace(/ +/g, "_");
}

function getExternalReferrerHost(): string {
  try {
    const ref = new URL(document.referrer);
    const host = ref.hostname.toLowerCase().replace(/\.$/, "");

    if (
      !["http:", "https:"].includes(ref.protocol) ||
      host.length > 253 ||
      !/^[a-z0-9.-]+$/.test(host) ||
      host === window.location.hostname ||
      host === "raonestate.in" ||
      host.endsWith(".raonestate.in") ||
      host === "localhost"
    ) {
      return "";
    }

    return host;
  } catch {
    return "";
  }
}

function captureAttribution() {
  if (typeof window === "undefined") return;

  const path = window.location.pathname;
  if (path === "/gupta" || path.startsWith("/gupta/")) return;

  const params = new URLSearchParams(window.location.search);
  const utmSource = safeTag(params.get("utm_source"), 64);
  const utmMedium = safeTag(params.get("utm_medium"), 64);
  const utmCampaign = safeTag(params.get("utm_campaign"), 120);

  if (utmSource || utmMedium || utmCampaign || !currentAttribution) {
    currentAttribution = {
      utmSource,
      utmMedium,
      utmCampaign,
      referrerHost: currentAttribution?.referrerHost || getExternalReferrerHost(),
    };
  }
}

// Called immediately before a customer submits a property enquiry.
export function getLeadAttribution(): LeadAttribution | null {
  captureAttribution();
  return currentAttribution ? { ...currentAttribution } : null;
}

function Capture() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    captureAttribution();
  }, [pathname, searchParams]);

  return null;
}

export default function LeadAttribution() {
  return (
    <Suspense fallback={null}>
      <Capture />
    </Suspense>
  );
}
