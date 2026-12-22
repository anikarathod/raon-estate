"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

const navLinks = [
  { name: "Home", href: "/" },
  { name: "Properties", href: "/properties" },
  { name: "Builders", href: "/builders" },
  { name: "Blog", href: "/blog" },
  { name: "About Us", href: "/about" },
  { name: "Contact Us", href: "/contact" },
];

export default function Navbar() {
  const pathname = usePathname();
  return <NavbarContent key={pathname} pathname={pathname} />;
}

function NavbarContent({ pathname }: { pathname: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const drawerId = "mobile-navigation";

  const isAdmin = pathname === "/gupta" || pathname.startsWith("/gupta/");

  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  /* ========================================
     CLOSE MENU ON OUTSIDE CLICK OR ESCAPE
  ======================================== */

  useEffect(() => {
    if (!isOpen) return;

    function handleOutsideClick(event: PointerEvent) {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    document.addEventListener(
      "pointerdown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [isOpen]);

  /* ========================================
     CLOSE MENU WHEN SWITCHING TO DESKTOP
  ======================================== */

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      "(min-width: 768px)"
    );

    function handleResize() {
      if (mediaQuery.matches) {
        setIsOpen(false);
      }
    }

    mediaQuery.addEventListener(
      "change",
      handleResize
    );

    return () => {
      mediaQuery.removeEventListener(
        "change",
        handleResize
      );
    };
  }, []);

  // Lock background scrolling while the drawer is open.
  useEffect(() => {
    if (!isOpen || isAdmin) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [isOpen, isAdmin]);

  /* ========================================
     HIDE NAVBAR ON ADMIN PAGES
  ======================================== */

  if (
    pathname === "/gupta" ||
    pathname.startsWith("/gupta/")
  ) {
    return null;
  }

  /* ========================================
     ACTIVE NAVIGATION LINK
  ======================================== */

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
      ref={headerRef}
      className="sticky top-0 z-50 w-full min-w-0 border-b border-[#E5DFD3] bg-[#F7F4ED] text-[#1D1945] shadow-sm"
      style={{
        colorScheme: "only light",
        paddingTop: "env(safe-area-inset-top, 0px)",
      }}
    >
      <nav
        aria-label="Main navigation"
        className="relative z-50 bg-[#F7F4ED] mx-auto flex w-full max-w-[1600px] min-w-0 h-16 items-center justify-between gap-3 px-4 py-1 sm:h-[72px] sm:px-8 md:h-auto md:py-2 lg:px-12"
        style={{
          paddingLeft:
            "max(env(safe-area-inset-left, 0px), clamp(16px, 3vw, 48px))",
          paddingRight:
            "max(env(safe-area-inset-right, 0px), clamp(16px, 3vw, 48px))",
        }}
      >

        {/* ========================================
            ORIGINAL RAON ESTATE LOGO
        ======================================== */}

        <Link
          href="/"
          aria-label="RAON ESTATE Home"
          onClick={() => setIsOpen(false)}
          className="relative z-50 flex min-w-0 shrink-0 items-center"
        >
          <Image
            src="/raon-logo.webp"
            alt="RAON ESTATE - A Dream Home With Us For You"
            width={1078}
            height={1071}
            priority
            sizes="(max-width: 639px) 56px, (max-width: 767px) 63px, (max-width: 1023px) 91px, 101px"
            className="h-[54px] w-auto object-contain sm:h-[62px] md:h-[90px] lg:h-[100px]"
          />
        </Link>

        {/* ========================================
            DESKTOP NAVIGATION
        ======================================== */}

        <div className="hidden min-w-0 items-center gap-3 md:flex lg:gap-6 xl:gap-10">

          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              prefetch={link.href === "/properties" || link.href === "/builders" ? true : undefined}
              onClick={() => setIsOpen(false)}
              aria-current={
                isActive(link.href)
                  ? "page"
                  : undefined
              }
              className={`group relative whitespace-nowrap py-3 text-xs font-medium uppercase tracking-[0.06em] transition-colors duration-300 lg:text-sm xl:tracking-[0.15em] ${
                isActive(link.href)
                  ? "text-[#087D23]"
                  : "text-[#1D1945] hover:text-[#087D23]"
              }`}
            >
              {link.name}

              <span
                aria-hidden="true"
                className={`absolute bottom-0 left-0 h-[2px] rounded-full bg-[#087D23] transition-all duration-300 ${
                  isActive(link.href)
                    ? "w-full"
                    : "w-0 group-hover:w-full"
                }`}
              />
            </Link>
          ))}

        </div>

        {/* ========================================
            MOBILE HAMBURGER BUTTON
        ======================================== */}

        <div className="relative z-50 flex shrink-0 items-center md:hidden">

          <button
            ref={menuButtonRef}
            type="button"
            aria-label={
              isOpen
                ? "Close navigation menu"
                : "Open navigation menu"
            }
            aria-expanded={isOpen}
            aria-controls={drawerId}
            onClick={() =>
              setIsOpen((previous) => !previous)
            }
            className="flex h-11 w-11 touch-manipulation flex-col items-center justify-center gap-[6px] rounded-xl transition-colors hover:bg-[#E8F2E7] active:bg-[#E8F2E7] focus-visible:outline-2 focus-visible:outline-[#087D23]"
          >

            <span
              aria-hidden="true"
              className={`block h-[2px] w-6 rounded-full bg-[#1D1945] transition-transform duration-300 motion-reduce:transition-none ${
                isOpen
                  ? "translate-y-[8px] rotate-45"
                  : ""
              }`}
            />

            <span
              aria-hidden="true"
              className={`block h-[2px] w-6 rounded-full bg-[#1D1945] transition-opacity duration-300 motion-reduce:transition-none ${
                isOpen
                  ? "opacity-0"
                  : "opacity-100"
              }`}
            />

            <span
              aria-hidden="true"
              className={`block h-[2px] w-6 rounded-full bg-[#1D1945] transition-transform duration-300 motion-reduce:transition-none ${
                isOpen
                  ? "-translate-y-[8px] -rotate-45"
                  : ""
              }`}
            />

          </button>

        </div>

      </nav>

      {/* ========================================
          RESPONSIVE MOBILE MENU
      ======================================== */}

      {/* Clip the sliding panel locally, not the entire website. */}
      <div
        className={`absolute inset-x-0 top-full h-[calc(100dvh_-_64px_-_env(safe-area-inset-top,0px))] overflow-hidden sm:h-[calc(100dvh_-_72px_-_env(safe-area-inset-top,0px))] md:hidden ${isOpen ? "pointer-events-auto" : "pointer-events-none"}`}
      >
        <button
          type="button"
          tabIndex={isOpen ? 0 : -1}
          aria-label="Close navigation menu"
          onClick={() => setIsOpen(false)}
          className={`absolute inset-0 h-full w-full cursor-default bg-black/40 transition-opacity duration-300 motion-reduce:transition-none ${isOpen ? "opacity-100" : "opacity-0"}`}
        />
        <nav
          id={drawerId}
          aria-label="Mobile navigation"
          aria-hidden={!isOpen}
          inert={!isOpen}
          className={`absolute inset-y-0 right-0 w-[min(85vw,380px)] overflow-y-auto overscroll-contain border-l border-[#E5DFD3] bg-[#F7F4ED] px-4 py-4 text-[#1D1945] shadow-2xl transition-transform duration-300 ease-in-out motion-reduce:transition-none ${isOpen ? "translate-x-0" : "translate-x-full"}`}
          style={{
            paddingBottom: "max(24px, env(safe-area-inset-bottom, 0px))",
            paddingRight: "max(16px, env(safe-area-inset-right, 0px))",
          }}
        >

        <div className="mx-auto max-w-xl">

          {/* MOBILE NAVIGATION LINKS */}

          <div className="flex flex-col gap-1.5 sm:gap-2">

            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                prefetch={link.href === "/properties" || link.href === "/builders" ? true : undefined}
                onClick={() => setIsOpen(false)}
                aria-current={
                  isActive(link.href)
                    ? "page"
                    : undefined
                }
                className={`flex min-h-11 w-full touch-manipulation items-center justify-center rounded-lg border px-4 py-2.5 text-center font-serif text-base uppercase tracking-wider transition-colors duration-300 sm:text-lg ${
                  isActive(link.href)
                    ? "border-[#087D23]/20 bg-[#E8F2E7] text-[#087D23]"
                    : "border-transparent border-b-[#E5DFD3] text-[#1D1945] hover:border-[#087D23]/10 hover:bg-[#E8F2E7] hover:text-[#087D23]"
                }`}
              >
                {link.name}
              </Link>
            ))}

          </div>

          {/* ========================================
              MOBILE CONTACT BUTTON
          ======================================== */}

          <div className="mt-4 text-center sm:mt-6">

            <a
              href="tel:+916305370324"
              onClick={() => setIsOpen(false)}
              className="inline-flex min-h-11 w-full touch-manipulation items-center justify-center gap-3 rounded-lg bg-[#087D23] px-4 py-2.5 text-sm font-semibold uppercase tracking-widest text-white shadow-sm transition-colors duration-300 hover:bg-[#06651C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087D23]"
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
                className="shrink-0"
              >
                <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.6 3a2 2 0 0 1-.6 2.1l-1.3 1.3a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.6l3 .6a2 2 0 0 1 1.8 2.1Z" />
              </svg>

              Call Us

            </a>

            {/* BRAND TAGLINE */}

            <p className="mt-3 px-2 text-[10px] font-medium uppercase leading-relaxed tracking-widest text-[#1D1945]/70 sm:text-xs">
              A Dream Home With Us For You
            </p>

          </div>

        </div>

        </nav>
      </div>

    </header>
  );
}
