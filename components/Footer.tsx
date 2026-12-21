"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";

const quickLinks = [
  { name: "Home", href: "/" },
  { name: "Properties", href: "/properties" },
  { name: "Our Builders", href: "/builders" },
  { name: "About Us", href: "/about" },
  { name: "Contact Us", href: "/contact" },
];

const locations = [
  { name: "Hyderabad", value: "Hyderabad" },
  { name: "Goa", value: "Goa" },
  { name: "Bangalore", value: "Bengaluru" },
];

// Platform icons. Account URLs are managed in Supabase.
const socialAccounts = [
  { name: "Instagram", platform: "instagram", icon: <><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/></> },
  { name: "Facebook", platform: "facebook", icon: <path d="M14 21v-8h3l.5-4H14V7c0-1 .5-2 2-2h2V2h-3c-4 0-5 2-5 5v2H7v4h3v8"/> },
  { name: "LinkedIn", platform: "linkedin", icon: <><rect x="3" y="9" width="4" height="12"/><circle cx="5" cy="4.5" r="2"/><path d="M11 21V9h4v2c1-3 6-3 6 2v8h-4v-7c0-3-2-3-2 0v7z"/></> },
  { name: "YouTube", platform: "youtube", icon: <><rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/></> },
  { name: "X (Twitter)", platform: "twitter", icon: <><path d="M4 3h4l12 18h-4z"/><path d="M20 3 4 21"/></> },
];
type SocialAccount = {
  city: string;
  platform: string;
  url: string;
};

const platformDomains: Record<string, string[]> = {
  instagram: ["instagram.com"],
  facebook: ["facebook.com", "fb.com"],
  linkedin: ["linkedin.com"],
  youtube: ["youtube.com", "youtu.be"],
  twitter: ["x.com", "twitter.com"],
};

function validSocialUrl(value: string, platform: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password &&
      (platformDomains[platform] ?? []).some(domain =>
        url.hostname === domain || url.hostname.endsWith("." + domain));
  } catch {
    return false;
  }
}

const socialLinks = [
  {
    name: "Email",
    href: "mailto:raonestate@gmail.com",
    icon: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </>
    ),
  },
  {
    name: "WhatsApp",
    href: "https://wa.me/916305370324",
    icon: (
      <>
        <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
        <path d="M9 8c0 4 3 7 7 7" />
      </>
    ),
  },
];

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const [activeSocial, setActiveSocial] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [accountsRequested, setAccountsRequested] = useState(false);
  const [accountStatus, setAccountStatus] = useState<"loading" | "ready" | "error">("loading");

  // Social handles are only needed when a visitor opens a city menu.
  // Defer both the module import and database request until that interaction.
  useEffect(() => {
    if (!accountsRequested) return;
    let cancelled = false;
    async function loadAccounts() {
      try {
        const { supabase } = await import("@/lib/supabase");
        if (cancelled) return;
        const { data, error } = await supabase
          .from("social_media_links")
          .select("city, platform, url")
          .eq("is_active", true)
          .neq("url", "");
        if (error) throw error;
        if (!cancelled) {
          setAccounts((data ?? []).filter(account => validSocialUrl(account.url, account.platform)));
          setAccountStatus("ready");
        }
      } catch (error) {
        console.error("Unable to load social media links", error);
        if (!cancelled) {
          setAccounts([]);
          setAccountStatus("error");
        }
      }
    }
    void loadAccounts();
    return () => { cancelled = true; };
  }, [accountsRequested]);

  const socialRef = useRef<HTMLDivElement>(null);
  const activeAccount = socialAccounts.find((item) => item.name === activeSocial);

  useEffect(() => {
    if (!activeSocial) return;
    function outside(event: PointerEvent) {
      if (!socialRef.current?.contains(event.target as Node)) setActiveSocial(null);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setActiveSocial(null);
        socialRef.current?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [activeSocial]);

  return (
    <footer className="border-t border-[#DCE1EB] bg-white text-[#1D1945]">
      <div aria-hidden="true" className="flex h-1 w-full"><span className="w-1/4 bg-[#FF0808]"/><span className="w-2/4 bg-[#12B51C]"/><span className="w-1/4 bg-[#F2D927]"/></div>

      <div className="mx-auto max-w-7xl px-4 pb-6 pt-8 sm:px-8 sm:pt-12 lg:px-12 lg:pt-20">

        {/* MAIN FOOTER GRID */}

        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-8 lg:grid-cols-[1.5fr_1fr_1fr_1.3fr] lg:gap-10">

          {/* ========================================
              BRAND AND ORIGINAL OFFICIAL LOGO
          ======================================== */}

          <div className="col-span-2 min-w-0 lg:col-span-1">

            <Link
              href="/"
              aria-label="RAON ESTATE Home"
              className="inline-flex items-center justify-center overflow-hidden rounded-xl bg-white px-0 py-1 sm:px-5 sm:py-2"
            >

              <Image
                src="/raon-logo.webp"
                alt="RAON ESTATE Official Logo"
                width={400}
                height={397}
                sizes="(max-width: 639px) 91px, 121px"
                quality={85}
                loading="lazy"
                className="h-[90px] w-auto object-contain sm:h-[120px]"
              />

            </Link>

            <div className="mb-3 mt-3 h-px sm:mb-5 sm:mt-6 w-12 bg-[#087D23]" />

            <p className="max-w-sm text-sm leading-6 sm:leading-7 text-[#41465A]">
              Your trusted real estate partner. Discover exceptional
              properties and premium homes across Hyderabad, Goa
              and Bangalore.
            </p>

            <p className="mt-4 text-xs font-medium uppercase tracking-[0.15em] text-[#1D1945]">
              A Dream Home With Us For You
            </p>

            {/* SOCIAL MEDIA */}

            <div ref={socialRef} className="relative mt-4 sm:mt-6">
              <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-[#1D1945]">Follow Us</p>
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                {socialAccounts.map((social) => (
                  <button key={social.name} type="button"
                    aria-label={`Choose ${social.name} city account`}
                    title={social.name}
                    aria-expanded={activeSocial === social.name}
                    aria-controls={activeSocial === social.name ? "footer-social-cities" : undefined}
                    onClick={() => {
                      setAccountsRequested(true);
                      setActiveSocial((current) => current === social.name ? null : social.name);
                    }}
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-[#087D23] ${activeSocial === social.name ? "border-[#087D23] bg-[#087D23] text-white" : "border-[#DCE1EB] text-[#1D1945] hover:bg-[#087D23] hover:text-white"}`}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{social.icon}</svg>
                  </button>
                ))}
              </div>
              {activeAccount && (
                <div id="footer-social-cities" className="relative z-40 mt-3 w-full max-w-xs sm:absolute sm:bottom-full sm:left-0 sm:mb-3 sm:mt-0 sm:w-64 rounded-xl border border-[#DCE1EB] bg-white p-3 text-[#1D1945] shadow-2xl">
                  <p className="mb-2 border-b border-[#DCE1EB] px-2 pb-2 text-sm font-bold">{activeAccount.name} — Select City</p>
                  {locations.map((location) => {
                    const city = location.name;
                    const href = accounts.find(account => account.city === location.value && account.platform === activeAccount.platform)?.url;
                    return href ? (
                      <a key={city} href={href} target="_blank" rel="noopener noreferrer" onClick={() => setActiveSocial(null)} className="flex items-center justify-between rounded-lg px-3 py-3 text-sm font-semibold hover:bg-[#E3F6E7] hover:text-[#087D23]">
                        {city}<span aria-hidden="true">↗</span>
                      </a>
                    ) : (
                      <div key={city} aria-disabled="true" className="flex items-center justify-between gap-2 rounded-lg px-3 py-3 text-sm text-[#687085]">
                        {city}<span className="text-[10px]">{accountStatus === "loading" ? "Loading..." : accountStatus === "error" ? "Unavailable" : "Coming soon"}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 sm:gap-3">

              {socialLinks.map((social) => (

                <a
                  key={social.name}
                  href={social.href}
                  target={
                    social.href.startsWith("https:")
                      ? "_blank"
                      : undefined
                  }
                  rel={
                    social.href.startsWith("https:")
                      ? "noopener noreferrer"
                      : undefined
                  }
                  aria-label={social.name}
                  title={social.name}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#DCE1EB] text-[#1D1945] transition-all duration-300 motion-safe:hover:-translate-y-1 hover:border-[#087D23] hover:bg-[#087D23] hover:text-white"
                >

                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >

                    {social.icon}

                  </svg>

                </a>

              ))}

            </div>

          </div>

          {/* ========================================
              QUICK LINKS
          ======================================== */}

          <div className="min-w-0">

            <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-[#1D1945]">
              Quick Links
            </h3>

            <div className="mb-3 mt-2 h-px sm:mb-6 sm:mt-4 w-8 bg-[#087D23]/50" />

            <ul className="space-y-1 sm:space-y-4">

              {quickLinks.map((link) => (

                <li key={link.href}>

                  <Link
                    href={link.href}
                    prefetch={false}
                    className="group inline-flex min-h-10 items-center gap-1.5 sm:gap-2 text-sm text-[#41465A] transition-colors duration-300 hover:text-[#087D23]"
                  >

                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="transition-transform duration-300 motion-safe:group-hover:translate-x-1"
                      aria-hidden="true"
                    >

                      <path d="m9 18 6-6-6-6" />

                    </svg>

                    {link.name}

                  </Link>

                </li>

              ))}

            </ul>

          </div>

          {/* ========================================
              EXPLORE LOCATIONS
          ======================================== */}

          <div className="min-w-0">

            <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-[#1D1945]">
              Explore Locations
            </h3>

            <div className="mb-3 mt-2 h-px sm:mb-6 sm:mt-4 w-8 bg-[#087D23]/50" />

            <ul className="space-y-2 sm:space-y-5">

              {locations.map((location) => (

                <li key={location.value}>

                  <Link
                    href={`/properties?city=${encodeURIComponent(
                      location.value
                    )}`}
                    prefetch={false}
                    className="group flex min-h-10 items-center gap-2 sm:gap-3 text-sm text-[#41465A] transition-colors hover:text-[#087D23]"
                  >

                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="shrink-0 text-[#1D1945]"
                      aria-hidden="true"
                    >

                      <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />

                      <circle cx="12" cy="10" r="3" />

                    </svg>

                    {location.name}

                  </Link>

                </li>

              ))}

            </ul>

            <Link
              href="/properties"
              prefetch={false}
              className="mt-3 inline-flex min-h-11 items-center gap-2 sm:mt-7 text-xs font-medium uppercase tracking-wider text-[#1D1945] hover:underline"
            >

              View All Properties

              <span aria-hidden="true">→</span>

            </Link>

          </div>

          {/* ========================================
              CONTACT INFORMATION
          ======================================== */}

          <div className="col-span-2 min-w-0 lg:col-span-1">

            <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-[#1D1945]">
              Get In Touch
            </h3>

            <div className="mb-3 mt-2 h-px sm:mb-6 sm:mt-4 w-8 bg-[#087D23]/50" />

            <div className="space-y-2 sm:space-y-5">

              {/* PHONE */}

              <a
                href="tel:+916305370324"
                className="flex min-h-11 min-w-0 items-center gap-3 text-sm text-[#41465A] transition-colors hover:text-[#087D23]"
              >

                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="shrink-0 text-[#1D1945]"
                  aria-hidden="true"
                >

                  <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.6 3a2 2 0 0 1-.6 2.1l-1.3 1.3a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.6l3 .6a2 2 0 0 1 1.8 2.1Z" />

                </svg>

                +91 63053 70324

              </a>

              {/* EMAIL */}

              <a
                href="mailto:raonestate@gmail.com"
                className="flex min-h-11 min-w-0 items-center gap-3 text-sm text-[#41465A] transition-colors hover:text-[#087D23]"
              >

                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="shrink-0 text-[#1D1945]"
                  aria-hidden="true"
                >

                  <rect x="3" y="5" width="18" height="14" rx="2" />

                  <path d="m3 7 9 6 9-6" />

                </svg>

                <span className="min-w-0 [overflow-wrap:anywhere]">
                  raonestate@gmail.com
                </span>

              </a>

              {/* WEBSITE */}

              <Link
                href="/"
                className="flex min-h-11 min-w-0 items-center gap-3 text-sm text-[#41465A] transition-colors hover:text-[#087D23]"
              >

                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="shrink-0 text-[#1D1945]"
                  aria-hidden="true"
                >

                  <circle cx="12" cy="12" r="9" />

                  <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />

                </svg>

                www.raonestate.in

              </Link>

            </div>

            {/* CONTACT BUTTON */}

            <Link
              href="/contact"
              prefetch={false}
              className="mt-4 inline-flex min-h-12 sm:mt-7 w-full items-center justify-center gap-3 rounded-lg bg-[#087D23] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white transition-all duration-300 hover:bg-[#06651C]"
            >

              Connect With Us

              <span aria-hidden="true">→</span>

            </Link>

          </div>

        </div>

        {/* ========================================
            BOTTOM FOOTER
        ======================================== */}

        <div className="mt-8 border-t border-[#DCE1EB] pt-5 sm:mt-16 sm:pt-7">

          <div className="flex flex-col items-center justify-between gap-3 pb-[max(1rem,env(safe-area-inset-bottom))] text-center sm:flex-row sm:pb-4 sm:text-left">

            <p className="text-xs leading-relaxed text-[#41465A]">

              © {currentYear} RAON ESTATE. All rights reserved.

            </p>

            <p className="text-xs font-medium uppercase tracking-[0.15em] text-[#1D1945]">

              Hyderabad <span className="mx-1">·</span>
              Goa <span className="mx-1">·</span>
              Bangalore

            </p>

          </div>

        </div>

      </div>

    </footer>
  );
}
