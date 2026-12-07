
"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import ThemeToggle from "@/components/ThemeToggle";

const navLinks = [
  {
    name: "Home",
    href: "/",
  },
  {
    name: "Properties",
    href: "/properties",
  },
  {
    name: "About Us",
    href: "/about",
  },
  {
    name: "Contact Us",
    href: "/contact",
  },
];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  const pathname = usePathname();

  // Hide navbar on admin pages

  if (
    pathname === "/admin" ||
    pathname.startsWith("/admin/")
  ) {
    return null;
  }

  // Highlight the current page

  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }

    return (
      pathname === href ||
      pathname.startsWith(`${href}/`)
    );
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border-main bg-background shadow-sm">

      <nav
        aria-label="Main navigation"
        className="relative mx-auto flex max-w-[1600px] items-center justify-between px-5 py-2 sm:px-8 lg:px-12"
      >

        {/* ========================================
            ORIGINAL RAON ESTATE LOGO
        ======================================== */}

        <Link
          href="/"
          aria-label="RAON ESTATE Home"
          onClick={() => setIsOpen(false)}
          className="relative z-50 flex shrink-0 items-center"
        >

          <Image
            src="/raon-logo.webp"
            alt="RAON ESTATE - A Dream Home With Us For You"
            width={1078}
            height={1071}
            priority
            className="h-[80px] w-auto object-contain sm:h-[90px] lg:h-[100px]"
          />

        </Link>

        {/* ========================================
            DESKTOP NAVIGATION
        ======================================== */}

        <div className="hidden items-center gap-8 md:flex lg:gap-10">

          {navLinks.map((link) => (

            <Link
              key={link.href}
              href={link.href}
              aria-current={
                isActive(link.href)
                  ? "page"
                  : undefined
              }
              className={`group relative py-3 text-xs font-medium uppercase tracking-[0.15em] transition-colors duration-300 lg:text-sm ${
                isActive(link.href)
                  ? "text-champagne"
                  : "text-foreground hover:text-champagne"
              }`}
            >

              {link.name}

              {/* Gold underline */}

              <span
                className={`absolute bottom-0 left-0 h-[1px] bg-champagne transition-all duration-300 ${
                  isActive(link.href)
                    ? "w-full"
                    : "w-0 group-hover:w-full"
                }`}
              />

            </Link>

          ))}

          {/* THEME TOGGLE */}

          <div className="border-l border-border-main pl-6">

            <ThemeToggle />

          </div>

        </div>

        {/* ========================================
            MOBILE NAVIGATION CONTROLS
        ======================================== */}

        <div className="relative z-50 flex items-center gap-5 md:hidden">

          <ThemeToggle />

          <button
            type="button"
            aria-label={
              isOpen
                ? "Close navigation menu"
                : "Open navigation menu"
            }
            aria-expanded={isOpen}
            aria-controls="mobile-navigation"
            onClick={() => setIsOpen(!isOpen)}
            className="flex h-10 w-10 flex-col items-center justify-center gap-[6px]"
          >

            <span
              className={`block h-[2px] w-6 bg-foreground transition-transform duration-300 ${
                isOpen
                  ? "translate-y-[8px] rotate-45"
                  : ""
              }`}
            />

            <span
              className={`block h-[2px] w-6 bg-foreground transition-opacity duration-300 ${
                isOpen
                  ? "opacity-0"
                  : "opacity-100"
              }`}
            />

            <span
              className={`block h-[2px] w-6 bg-foreground transition-transform duration-300 ${
                isOpen
                  ? "-translate-y-[8px] -rotate-45"
                  : ""
              }`}
            />

          </button>

        </div>

      </nav>

      {/* ========================================
          MOBILE MENU
      ======================================== */}

      {isOpen && (

        <div
          id="mobile-navigation"
          className="absolute left-0 top-full w-full max-h-[calc(100dvh-110px)] overflow-y-auto border-t border-border-main bg-background px-6 py-8 shadow-xl md:hidden"
        >

          <div className="flex flex-col gap-3">

            {navLinks.map((link) => (

              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsOpen(false)}
                aria-current={
                  isActive(link.href)
                    ? "page"
                    : undefined
                }
                className={`rounded-lg border-b border-border-main px-4 py-5 text-center font-serif text-xl uppercase tracking-wider transition-colors ${
                  isActive(link.href)
                    ? "text-champagne"
                    : "text-foreground hover:text-champagne"
                }`}
              >

                {link.name}

              </Link>

            ))}

          </div>

          {/* MOBILE CONTACT BUTTON */}

          <div className="mt-8 text-center">

            <a
              href="tel:+916305370324"
              onClick={() => setIsOpen(false)}
              className="inline-flex w-full items-center justify-center gap-3 rounded-lg bg-champagne px-6 py-4 text-sm font-semibold uppercase tracking-widest text-charcoal transition-colors hover:bg-charcoal hover:text-warm-white"
            >

              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.6 3a2 2 0 0 1-.6 2.1l-1.3 1.3a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.6l3 .6a2 2 0 0 1 1.8 2.1Z" />
              </svg>

              Call Us

            </a>

            <p className="mt-6 text-xs uppercase tracking-widest text-foreground/50">

              A Dream Home With Us For You

            </p>

          </div>

        </div>

      )}

    </header>
  );
}
