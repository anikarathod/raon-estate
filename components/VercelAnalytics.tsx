
"use client";

import {
  Analytics,
  type BeforeSendEvent,
} from "@vercel/analytics/next";

const PUBLIC_PAGES = [
  "/",
  "/about",
  "/contact",
  "/properties",
  "/builders",
  "/blog",
  "/hyderabad",
  "/goa",
  "/bangalore",
];

const LIVE_DOMAINS = [
  "www.raonestate.in",
  "raonestate.in",
];

function isPublicPage(pathname: string) {
  const path = pathname.replace(/\/+$/, "") || "/";

  return (
    PUBLIC_PAGES.includes(path) ||
    /^\/(properties|blog)\/[a-z0-9-]+$/i.test(path)
  );
}

export default function VercelAnalytics() {
  function beforeSend(event: BeforeSendEvent) {
    try {
      if (process.env.NODE_ENV !== "production") {
        return null;
      }

      if (
        !LIVE_DOMAINS.includes(window.location.hostname)
      ) {
        return null;
      }

      const url = new URL(
        event.url,
        window.location.origin
      );

      if (!LIVE_DOMAINS.includes(url.hostname)) {
        return null;
      }

      if (!isPublicPage(url.pathname)) {
        return null;
      }

      // Remove query parameters and URL fragments
      // before sending analytics data.

      url.search = "";
      url.hash = "";

      return {
        ...event,
        url: url.toString(),
      };
    } catch {
      return null;
    }
  }

  return <Analytics beforeSend={beforeSend} />;
}
