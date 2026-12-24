"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const GA_ID = "G-WE69516VP1";
const STORAGE_KEY = "raon-analytics-consent-v1";
const DISABLE_KEY = "ga-disable-G-WE69516VP1";
const SITE_ORIGIN = "https://www.raonestate.in";

type Choice = "accepted" | "declined" | null;
type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  [DISABLE_KEY]?: boolean;
};

const DENIED = {
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
} as const;

const GRANTED = {
  ...DENIED,
  analytics_storage: "granted",
} as const;

function isPublicPage(pathname: string | null): pathname is string {
  if (!pathname) return false;
  return (
    ["/", "/about", "/contact", "/properties", "/builders", "/blog",
      "/hyderabad", "/goa", "/bangalore"].includes(pathname) ||
    /^\/(properties|blog)\/[a-z0-9-]+\/?$/i.test(pathname)
  );
}

function isLiveSite() {
  return (
    process.env.NODE_ENV === "production" &&
    ["www.raonestate.in", "raonestate.in"].includes(window.location.hostname)
  );
}

function referrerOrigin() {
  try {
    const url = new URL(document.referrer);
    return ["https:", "http:"].includes(url.protocol) ? url.origin : "";
  } catch {
    return "";
  }
}

function stopTracking() {
  (window as AnalyticsWindow)[DISABLE_KEY] = true;
}

function clearAnalyticsCookies() {
  const names = ["_ga", "_ga_WE69516VP1"];
  for (const name of names) {
    document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax; Secure`;
    document.cookie = `${name}=; Max-Age=0; Path=/; Domain=raonestate.in; SameSite=Lax; Secure`;
    document.cookie = `${name}=; Max-Age=0; Path=/; Domain=${window.location.hostname}; SameSite=Lax; Secure`;
  }
}

export default function Analytics() {
  const pathname = usePathname();
  const [choice, setChoice] = useState<Choice>(null);
  const [ready, setReady] = useState(false);
  const [live, setLive] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const initialized = useRef(false);
  const lastPage = useRef("");
  const previousPage = useRef("");

  useEffect(() => {
    setLive(isLiveSite());
    stopTracking();
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "accepted" || saved === "declined") {
        setChoice(saved);
      }
    } catch {
      // Consent can still be chosen for this visit.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;

    if (!live || choice !== "accepted" || !isPublicPage(pathname)) {
      stopTracking();
      lastPage.current = "";
      return;
    }

    const w = window as AnalyticsWindow;
    const pageLocation = SITE_ORIGIN + pathname;

    if (lastPage.current === pageLocation) return;

    const pageReferrer = previousPage.current || referrerOrigin();
    const pageTitle = pathname === "/"
      ? "RAON Estate - Home"
      : "RAON Estate - " + pathname.slice(1).replace(/[-/]/g, " ");

    w[DISABLE_KEY] = false;

    if (!initialized.current) {
      w.dataLayer = w.dataLayer || [];
      w.gtag = w.gtag || function () {
        w.dataLayer!.push(arguments);
      };

      w.gtag("consent", "default", DENIED);
      w.gtag("set", {
        page_location: pageLocation,
        page_referrer: pageReferrer,
        page_title: pageTitle,
      });
      w.gtag("consent", "update", GRANTED);
      w.gtag("js", new Date());
      w.gtag("config", GA_ID, {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        page_location: pageLocation,
        page_referrer: pageReferrer,
        page_title: pageTitle,
      });

      if (!document.getElementById("raon-ga4-script")) {
        const script = document.createElement("script");
        script.id = "raon-ga4-script";
        script.async = true;
        script.referrerPolicy = "strict-origin";
        script.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
        document.head.appendChild(script);
      }

      initialized.current = true;
    } else {
      w.gtag?.("set", {
        page_location: pageLocation,
        page_referrer: pageReferrer,
        page_title: pageTitle,
      });
      w.gtag?.("consent", "update", GRANTED);
    }

    w.gtag?.("event", "page_view", {
      send_to: GA_ID,
      page_location: pageLocation,
      page_referrer: pageReferrer,
      page_title: pageTitle,
    });

    lastPage.current = pageLocation;
    previousPage.current = pageLocation;
  }, [choice, live, pathname, ready]);

  function saveChoice(value: Exclude<Choice, null>) {
    if (value === "declined") {
      stopTracking();
      (window as AnalyticsWindow).gtag?.("consent", "update", DENIED);
      clearAnalyticsCookies();
      lastPage.current = "";
      previousPage.current = "";
    }

    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // Keep the current visit's choice even if storage is unavailable.
    }

    setChoice(value);
    setShowSettings(false);
  }

  if (!ready || !live || !isPublicPage(pathname)) return null;

  if (choice !== null && !showSettings) {
    return (
      <button
        type="button"
        onClick={() => setShowSettings(true)}
        className="fixed bottom-24 left-3 z-40 rounded-full border border-border-main bg-white px-3 py-2 text-xs font-semibold text-foreground shadow-sm sm:bottom-5 sm:left-5"
      >
        Privacy settings
      </button>
    );
  }

  return (
    <section
      aria-label="Analytics privacy preferences"
      className="fixed bottom-24 left-3 right-3 z-50 rounded-2xl border border-border-main bg-card p-4 text-foreground shadow-xl sm:bottom-5 sm:left-5 sm:right-auto sm:w-full sm:max-w-md sm:p-5"
    >
      <h2 className="font-serif text-lg font-semibold">
        Website privacy preferences
      </h2>

      <p className="mt-2 text-sm leading-relaxed text-muted">
        We use optional analytics cookies to understand how visitors use
        RAON Estate and improve our website. You can decline or change
        your preference at any time.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => saveChoice("accepted")}
          className="min-h-11 rounded-lg bg-[#075C1A] px-4 py-2 text-sm font-semibold text-white"
        >
          Accept analytics
        </button>

        <button
          type="button"
          onClick={() => saveChoice("declined")}
          className="min-h-11 rounded-lg border border-border-main px-4 py-2 text-sm font-semibold"
        >
          Decline
        </button>
      </div>
    </section>
  );
}
