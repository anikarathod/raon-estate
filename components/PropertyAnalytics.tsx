"use client";

import { useEffect, useRef, type AnchorHTMLAttributes } from "react";

function recordPropertyEvent(propertyId: string, event: "view" | "whatsapp") {
  if (process.env.NODE_ENV !== "production" ||
      !["www.raonestate.in", "raonestate.in"].includes(window.location.hostname)) {
    return;
  }

  void fetch("/api/analytics/property", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ propertyId, event }),
    keepalive: true,
  }).catch(() => {});
}

export default function PropertyAnalytics({ propertyId }: { propertyId: string }) {
  const last = useRef<string | null>(null);

  useEffect(() => {
    if (last.current === propertyId) return;
    last.current = propertyId;
    recordPropertyEvent(propertyId, "view");
  }, [propertyId]);

  return null;
}

type WhatsAppProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "onClick"> & {
  propertyId: string;
};

export function TrackedPropertyWhatsApp({ propertyId, ...props }: WhatsAppProps) {
  return (
    <a
      {...props}
      onClick={() => recordPropertyEvent(propertyId, "whatsapp")}
    />
  );
}
