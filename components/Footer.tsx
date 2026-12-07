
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

const socialLinks = [
  {
    name: "Instagram",
    href: "https://www.instagram.com/Raon_Estate_Goa/",
    icon: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <path d="M17.5 6.5h.01" />
      </>
    ),
  },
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

  return (
    <footer className="border-t border-[#343831] bg-[#141613] text-[#F5F3EE]">

      <div className="mx-auto max-w-7xl px-6 pb-8 pt-14 sm:px-8 lg:px-12 lg:pt-20">

        {/* MAIN FOOTER GRID */}

        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.3fr] lg:gap-10">

          {/* ========================================
              BRAND AND ORIGINAL OFFICIAL LOGO
          ======================================== */}

          <div>

            <Link
              href="/"
              aria-label="RAON ESTATE Home"
              className="inline-flex items-center justify-center overflow-hidden rounded-xl bg-[#F7F4ED] px-5 py-2"
            >

              <Image
                src="/raon-logo.webp"
                alt="RAON ESTATE Official Logo"
                width={1078}
                height={1071}
                unoptimized
                className="h-[120px] w-auto object-contain"
              />

            </Link>

            <div className="mb-5 mt-6 h-px w-12 bg-[#D4B47C]" />

            <p className="max-w-sm text-sm leading-7 text-[#B5B8B0]">
              Your trusted real estate partner. Discover exceptional
              properties and premium homes across Hyderabad, Goa
              and Bangalore.
            </p>

            <p className="mt-4 text-xs font-medium uppercase tracking-[0.15em] text-[#D4B47C]">
              A Dream Home With Us For You
            </p>

            {/* SOCIAL MEDIA */}

            <div className="mt-6 flex flex-wrap items-center gap-3">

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
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#343831] text-[#D4B47C] transition-all duration-300 hover:-translate-y-1 hover:border-[#D4B47C] hover:bg-[#D4B47C] hover:text-[#141613]"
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

          <div>

            <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-[#D4B47C]">
              Quick Links
            </h3>

            <div className="mb-6 mt-4 h-px w-8 bg-[#D4B47C]/50" />

            <ul className="space-y-4">

              {quickLinks.map((link) => (

                <li key={link.href}>

                  <Link
                    href={link.href}
                    className="group inline-flex items-center gap-2 text-sm text-[#B5B8B0] transition-colors duration-300 hover:text-[#D4B47C]"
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
                      className="transition-transform duration-300 group-hover:translate-x-1"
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

          <div>

            <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-[#D4B47C]">
              Explore Locations
            </h3>

            <div className="mb-6 mt-4 h-px w-8 bg-[#D4B47C]/50" />

            <ul className="space-y-5">

              {locations.map((location) => (

                <li key={location.value}>

                  <Link
                    href={`/properties?city=${encodeURIComponent(
                      location.value
                    )}`}
                    className="group flex items-center gap-3 text-sm text-[#B5B8B0] transition-colors hover:text-[#D4B47C]"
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
                      className="shrink-0 text-[#D4B47C]"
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
              className="mt-7 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#D4B47C] hover:underline"
            >

              View All Properties

              <span aria-hidden="true">→</span>

            </Link>

          </div>

          {/* ========================================
              CONTACT INFORMATION
          ======================================== */}

          <div>

            <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-[#D4B47C]">
              Get In Touch
            </h3>

            <div className="mb-6 mt-4 h-px w-8 bg-[#D4B47C]/50" />

            <div className="space-y-5">

              {/* PHONE */}

              <a
                href="tel:+916305370324"
                className="flex items-start gap-3 text-sm text-[#B5B8B0] transition-colors hover:text-[#D4B47C]"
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
                  className="shrink-0 text-[#D4B47C]"
                  aria-hidden="true"
                >

                  <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.6 3a2 2 0 0 1-.6 2.1l-1.3 1.3a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.6l3 .6a2 2 0 0 1 1.8 2.1Z" />

                </svg>

                +91 63053 70324

              </a>

              {/* EMAIL */}

              <a
                href="mailto:raonestate@gmail.com"
                className="flex items-start gap-3 text-sm text-[#B5B8B0] transition-colors hover:text-[#D4B47C]"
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
                  className="shrink-0 text-[#D4B47C]"
                  aria-hidden="true"
                >

                  <rect x="3" y="5" width="18" height="14" rx="2" />

                  <path d="m3 7 9 6 9-6" />

                </svg>

                <span className="break-all">
                  raonestate@gmail.com
                </span>

              </a>

              {/* WEBSITE */}

              <Link
                href="/"
                className="flex items-start gap-3 text-sm text-[#B5B8B0] transition-colors hover:text-[#D4B47C]"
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
                  className="shrink-0 text-[#D4B47C]"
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
              className="mt-7 inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-[#D4B47C] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#141613] transition-all duration-300 hover:bg-[#F0DFC0]"
            >

              Connect With Us

              <span aria-hidden="true">→</span>

            </Link>

          </div>

        </div>

        {/* ========================================
            BOTTOM FOOTER
        ======================================== */}

        <div className="mt-14 border-t border-[#343831] pt-7 sm:mt-16">

          <div className="flex flex-col items-center justify-between gap-4 pb-10 text-center sm:flex-row sm:pb-4 sm:text-left">

            <p className="text-xs leading-relaxed text-[#B5B8B0]">

              © {currentYear} RAON ESTATE. All rights reserved.

            </p>

            <p className="text-xs font-medium uppercase tracking-[0.15em] text-[#D4B47C]">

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
