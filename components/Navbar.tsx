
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

  // Highlight current page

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
    <header
      className="sticky top-0 z-50 w-full border-b border-[#D6D1C7] bg-[#F7F4ED] text-[#1C1E1B] shadow-sm"
      style={{
        colorScheme: "light",
        "--background": "#F7F4ED",
        "--foreground": "#1C1E1B",
        "--card": "#EBE6DD",
        "--card-foreground": "#1C1E1B",
        "--border-main": "#D6D1C7",
        "--accent": "#A88A58",
        "--accent-light": "#E5D3B3",
        "--muted": "#77736B",
      } as React.CSSProperties}
    >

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
                  ? "text-[#806337]"
                  : "text-[#1C1E1B] hover:text-[#806337]"
              }`}
            >

              {link.name}

              {/* Gold underline */}

              <span
                className={`absolute bottom-0 left-0 h-[1px] bg-[#A88A58] transition-all duration-300 ${
                  isActive(link.href)
                    ? "w-full"
                    : "w-0 group-hover:w-full"
                }`}
              />

            </Link>

          ))}

          {/* DESKTOP THEME TOGGLE */}

          <div className="border-l border-[#D6D1C7] pl-6">

            <div className="text-[#1C1E1B] [&_button]:border-[#D6D1C7] [&_button]:bg-transparent [&_button]:text-[#1C1E1B] [&_svg]:text-[#1C1E1B]">

              <ThemeToggle />

            </div>

          </div>

        </div>

        {/* ========================================
            MOBILE NAVIGATION CONTROLS
        ======================================== */}

        <div className="relative z-50 flex items-center gap-5 md:hidden">

          {/* MOBILE THEME TOGGLE */}

          <div className="text-[#1C1E1B] [&_button]:border-[#D6D1C7] [&_button]:bg-transparent [&_button]:text-[#1C1E1B] [&_svg]:text-[#1C1E1B]">

            <ThemeToggle />

          </div>

          {/* HAMBURGER MENU */}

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
              className={`block h-[2px] w-6 bg-[#1C1E1B] transition-transform duration-300 ${
                isOpen
                  ? "translate-y-[8px] rotate-45"
                  : ""
              }`}
            />

            <span
              className={`block h-[2px] w-6 bg-[#1C1E1B] transition-opacity duration-300 ${
                isOpen
                  ? "opacity-0"
                  : "opacity-100"
              }`}
            />

            <span
              className={`block h-[2px] w-6 bg-[#1C1E1B] transition-transform duration-300 ${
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
          className="absolute left-0 top-full max-h-[calc(100dvh-110px)] w-full overflow-y-auto border-t border-[#D6D1C7] bg-[#F7F4ED] px-6 py-8 text-[#1C1E1B] shadow-xl md:hidden"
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
                className={`rounded-lg border-b border-[#D6D1C7] px-4 py-5 text-center font-serif text-xl uppercase tracking-wider transition-colors ${
                  isActive(link.href)
                    ? "bg-[#EBE6DD] text-[#806337]"
                    : "text-[#1C1E1B] hover:bg-[#EBE6DD] hover:text-[#806337]"
                }`}
              >

                {link.name}

              </Link>

            ))}

          </div>

          {/* ========================================
              MOBILE CONTACT BUTTON
          ======================================== */}

          <div className="mt-8 text-center">

            <a
              href="tel:+916305370324"
              onClick={() => setIsOpen(false)}
              className="inline-flex w-full items-center justify-center gap-3 rounded-lg bg-[#A88A58] px-6 py-4 text-sm font-semibold uppercase tracking-widest text-[#1C1E1B] transition-colors hover:bg-[#1C1E1B] hover:text-[#F7F4ED]"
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

            <p className="mt-6 text-xs uppercase tracking-widest text-[#77736B]">

              A Dream Home With Us For You

            </p>

          </div>

        </div>

      )}

    </header>
  );
}
