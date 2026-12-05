"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";

const navigation = [
  { href: "/properties", label: "Properties" },
  { href: "/properties?category=new_project", label: "New Projects" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  const useSolidNav = pathname !== "/" || isOpen;

  return (
    <nav
      aria-label="Main navigation"
      className={`absolute inset-x-0 top-0 z-50 ${
        useSolidNav
          ? "border-b border-charcoal/10 bg-warm-white text-charcoal"
          : "bg-transparent text-warm-white"
      }`}
      onKeyDown={(event) => {
        if (event.key === "Escape" && isOpen) {
          setIsOpen(false);
          menuButton.current?.focus();
        }
      }}
    >
      <div className="mx-auto flex min-h-20 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link
          href="/"
          onClick={() => setIsOpen(false)}
          className="shrink-0 font-serif text-xl font-bold tracking-widest md:text-2xl"
        >
          RAON <span className="font-light">ESTATE</span>
        </Link>

        <ul className="hidden items-center gap-5 text-sm uppercase tracking-wider md:flex lg:gap-8">
          {navigation.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>

        <button
          ref={menuButton}
          type="button"
          aria-expanded={isOpen}
          aria-controls="raon-mobile-menu"
          onClick={() => setIsOpen((open) => !open)}
          className="inline-flex min-h-11 items-center gap-2 rounded border border-current px-3 text-sm font-medium md:hidden"
        >
          <svg
            aria-hidden="true"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          >
            {isOpen ? (
              <path d="m6 6 12 12M18 6 6 18" />
            ) : (
              <path d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
          {isOpen ? "Close" : "Menu"}
        </button>
      </div>

      <div
        id="raon-mobile-menu"
        hidden={!isOpen}
        className="absolute inset-x-0 top-full border-b border-charcoal/10 bg-warm-white px-5 py-3 text-charcoal shadow-lg md:hidden"
      >
        <ul className="divide-y divide-charcoal/10">
          {navigation.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                onClick={() => setIsOpen(false)}
                className="flex min-h-12 items-center py-3 text-base font-medium"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}