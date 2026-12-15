
"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import InternationalPhoneInput from "@/components/InternationalPhoneInput";
import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/max";

const locations = [
  {
    city: "Goa",
    description: "North Goa & South Goa",
  },
  {
    city: "Hyderabad",
    description: "Hyderabad, Telangana",
  },
  {
    city: "Bangalore",
    description: "Bengaluru, Karnataka",
  },
];

const inputClass =
  "block min-h-12 w-full min-w-0 rounded-lg border border-border-main bg-background px-3 py-3 text-base sm:px-4 lg:text-sm text-foreground outline-none transition-all focus:border-champagne focus:ring-1 focus:ring-champagne";

const labelClass =
  "mb-2 block text-xs font-medium uppercase tracking-wider text-foreground/60";

export default function ContactPage() {
  const submittingRef = useRef(false);
  const [country, setCountry] = useState<CountryCode>("IN");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ========================================
  // CONTACT FORM SUBMISSION
  // ========================================

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (submittingRef.current || success) return;
    submittingRef.current = true;

    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);

    const data = {
      name: String(formData.get("name") ?? "").trim(),
      email: String(formData.get("email") ?? "").trim(),
      phone: phone.trim(),
      message: String(formData.get("message") ?? "").trim(),
    };

    try {
      if (
        !data.name ||
        !data.email ||
        !data.phone ||
        !data.message
      ) {
        setError("Please complete all required fields.");
        return;
      }

      const parsedPhone = parsePhoneNumberFromString(data.phone, {
        defaultCountry: country,
        extract: false,
      });
      if (!parsedPhone?.isValid() || parsedPhone.country !== country || parsedPhone.ext) {
        setError("Please enter a valid phone number for your selected country.");
        return;
      }
      data.phone = parsedPhone.number;

      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || result?.success !== true) {
        setError(
          typeof result?.error === "string"
            ? result.error
            : "Failed to send your message. Please try again or contact us directly."
        );
        return;
      }

      setSuccess(true);

    } catch {

      setError(
        "Something went wrong. Please try again."
      );

    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  // ========================================
  // CONTACT PAGE
  // ========================================

  return (
    <main className="min-h-dvh min-w-0 bg-background px-4 pb-24 pt-6 font-sans text-foreground sm:px-8 sm:pt-14">

      {/*
        GLOBAL NAVBAR

        Navbar is already included inside
        app/layout.tsx.
      */}

      <div className="mx-auto w-full min-w-0 max-w-7xl">

        {/* ========================================
            BREADCRUMB
        ======================================== */}

        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 sm:mb-10 text-sm text-foreground/60"
        >

          <Link
            href="/"
            className="transition-colors hover:text-champagne"
          >
            Home
          </Link>

          <span>/</span>

          <span className="text-foreground">
            Contact Us
          </span>

        </nav>

        {/* ========================================
            PAGE HEADER
        ======================================== */}

        <header className="mb-8 text-center sm:mb-16">

          <p className="mb-4 text-xs font-medium uppercase tracking-[0.3em] text-champagne sm:text-sm">

            Get in Touch

          </p>

          <h1 className="mb-4 font-serif text-3xl leading-tight text-foreground sm:text-5xl lg:text-6xl">

            Contact Us

          </h1>

          <div className="mx-auto mb-6 h-px w-16 bg-champagne" />

          <p className="mx-auto max-w-2xl text-base leading-relaxed text-foreground/60 sm:text-lg">

            Whether you are buying, selling or exploring
            premium real estate opportunities, our team
            is here to guide you every step of the way.

          </p>

        </header>

        {/* ========================================
            CONTACT INFORMATION AND FORM
        ======================================== */}

        <div className="grid min-w-0 grid-cols-1 overflow-hidden rounded-2xl border border-border-main bg-card shadow-xl lg:grid-cols-2">

          {/* ========================================
              LEFT SIDE - CONTACT INFORMATION
          ======================================== */}

          <section className="min-w-0 bg-charcoal p-4 text-warm-white sm:p-10 lg:p-14">

            <p className="mb-3 text-xs uppercase tracking-[0.25em] text-brand-yellow">

              RAON ESTATE

            </p>

            <h2 className="mb-4 font-serif text-2xl leading-tight sm:text-4xl">

              Let&apos;s Find Your Dream Property

            </h2>

            <p className="mb-6 text-sm leading-relaxed text-white/80 sm:mb-10 sm:text-base">

              Connect with our real estate specialists
              for personalised property recommendations,
              pricing, availability and site visits.

            </p>

            {/* ========================================
                OUR LOCATIONS
            ======================================== */}

            <h3 className="mb-6 font-serif text-2xl">

              Our Locations

            </h3>

            <div className="space-y-4 sm:space-y-6">

              {locations.map((location) => (

                <div
                  key={location.city}
                  className="flex min-w-0 items-start gap-3 sm:gap-4"
                >

                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/15 text-brand-yellow">

                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >

                      <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />

                      <circle cx="12" cy="10" r="3" />

                    </svg>

                  </div>

                  <div>

                    <h4 className="mb-1 text-sm font-medium uppercase tracking-widest text-brand-yellow">

                      {location.city}

                    </h4>

                    <p className="text-sm text-white/80">

                      {location.description}

                    </p>

                  </div>

                </div>

              ))}

            </div>

            {/* ========================================
                CONTACT DETAILS
            ======================================== */}

            <div className="mt-10 space-y-4 sm:space-y-6 border-t border-white/15 pt-8">

              {/* PHONE */}

              <div className="flex min-w-0 items-start gap-3 sm:gap-4">

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/15 text-brand-yellow">

                  <svg
                    width="21"
                    height="21"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >

                    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.6 3a2 2 0 0 1-.6 2.1l-1.3 1.3a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.6l3 .6a2 2 0 0 1 1.8 2.1Z" />

                  </svg>

                </div>

                <div>

                  <h4 className="mb-1 text-xs uppercase tracking-widest text-brand-yellow">

                    Call Us

                  </h4>

                  <a
                    href="tel:+916305370324"
                    className="text-base text-white transition-colors hover:text-brand-yellow"
                  >

                    +91 63053 70324

                  </a>

                </div>

              </div>

              {/* EMAIL */}

              <div className="flex min-w-0 items-start gap-3 sm:gap-4">

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/15 text-brand-yellow">

                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >

                    <rect
                      x="3"
                      y="5"
                      width="18"
                      height="14"
                      rx="2"
                    />

                    <path d="m3 7 9 6 9-6" />

                  </svg>

                </div>

                <div className="min-w-0">

                  <h4 className="mb-1 text-xs uppercase tracking-widest text-brand-yellow">

                    Email Us

                  </h4>

                  <a
                    href="mailto:raonestate@gmail.com"
                    className="[overflow-wrap:anywhere] text-base text-white transition-colors hover:text-brand-yellow"
                  >

                    raonestate@gmail.com

                  </a>

                </div>

              </div>

              {/* WEBSITE */}

              <div className="flex min-w-0 items-start gap-3 sm:gap-4">

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/15 text-brand-yellow">

                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >

                    <circle cx="12" cy="12" r="9" />

                    <path d="M3 12h18" />

                    <ellipse
                      cx="12"
                      cy="12"
                      rx="4"
                      ry="9"
                    />

                  </svg>

                </div>

                <div>

                  <h4 className="mb-1 text-xs uppercase tracking-widest text-brand-yellow">

                    Website

                  </h4>

                  <a
                    href="https://raonestate.in"
                    className="text-base text-white transition-colors hover:text-brand-yellow"
                  >

                    www.raonestate.in

                  </a>

                </div>

              </div>

            </div>

            {/* ========================================
                DIRECT CONTACT BUTTONS
            ======================================== */}

            <div className="mt-6 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:mt-10">

              <a
                href="tel:+916305370324"
                className="flex min-h-12 items-center justify-center rounded-lg bg-brand-yellow px-5 py-3 text-sm font-semibold text-charcoal transition-colors hover:bg-white"
              >

                Call Now

              </a>

              <a
                href={`https://wa.me/916305370324?text=${encodeURIComponent(
                  "Hi Raon Estate, I would like to know more about your available properties."
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-12 items-center justify-center rounded-lg bg-[#25D366] px-5 py-3 text-sm font-semibold text-[#102A19] transition-colors hover:bg-[#20BA5A]"
              >

                WhatsApp Us

              </a>

            </div>

          </section>

          {/* ========================================
              RIGHT SIDE - CONTACT FORM
          ======================================== */}

          <section className="min-w-0 bg-card p-4 sm:p-10 lg:p-14">

            {success ? (

              <div
                role="status"
                className="flex min-h-[280px] sm:min-h-[500px] flex-col items-center justify-center text-center"
              >

                <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-500/10 text-green-600">

                  <svg
                    width="38"
                    height="38"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >

                    <path d="m5 12 4 4L19 6" />

                  </svg>

                </div>

                <h2 className="mb-4 font-serif text-3xl text-foreground">

                  Thank You for Contacting Us!

                </h2>

                <p className="mb-8 max-w-sm text-sm leading-relaxed text-foreground/60">

                  Your enquiry has been received. Our RAON ESTATE team
                  will get back to you shortly.

                </p>

                <div className="flex flex-wrap justify-center gap-3">

                  <Link
                    href="/"
                    className="rounded-lg bg-charcoal px-7 py-3.5 text-sm font-medium text-warm-white transition-colors hover:bg-brand-green-dark hover:text-white"
                  >

                    Return Home

                  </Link>

                  <Link
                    href="/properties"
                    className="rounded-lg border border-border-main px-7 py-3.5 text-sm font-medium transition-colors hover:border-champagne hover:text-champagne"
                  >

                    Explore Properties

                  </Link>

                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSuccess(false);
                    setError(null);
                    setPhone("");
                    setCountry("IN");
                  }}
                  className="mt-6 text-sm text-champagne underline underline-offset-4"
                >

                  Send Another Message

                </button>

              </div>

            ) : (

              <form
                onSubmit={handleSubmit}
                aria-busy={loading}
                className="space-y-4 sm:space-y-6"
              >

                {/* FORM HEADER */}

                <div className="mb-5 sm:mb-8">

                  <p className="mb-3 text-xs uppercase tracking-[0.2em] text-champagne">

                    We&apos;re Here to Help

                  </p>

                  <h2 className="mb-3 font-serif text-3xl text-foreground sm:text-4xl">

                    Send a Message

                  </h2>

                  <p className="text-sm leading-relaxed text-foreground/60">

                    Fill in your details and let us know
                    how we can assist you.

                  </p>

                </div>

                {/* ERROR MESSAGE */}

                {error && (

                  <div
                    role="alert"
                    className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600"
                  >

                    {error}

                  </div>

                )}

                <fieldset disabled={loading} className="min-w-0 space-y-4 sm:space-y-6">
                {/* FULL NAME */}

                <div>

                  <label
                    htmlFor="name"
                    className={labelClass}
                  >

                    Full Name *

                  </label>

                  <input
                    id="name"
                    type="text"
                    name="name"
                    autoComplete="name"
                    minLength={2}
                    placeholder="Enter your full name"
                    required
                    maxLength={120}
                    className={inputClass}
                  />

                </div>

                {/* EMAIL AND PHONE */}

                <div className="grid min-w-0 grid-cols-1 gap-4">

                  <div>

                    <label
                      htmlFor="email"
                      className={labelClass}
                    >

                      Email Address *

                    </label>

                    <input
                      id="email"
                      type="email"
                      name="email"
                      autoComplete="email"
                      placeholder="Your email address"
                      required
                      maxLength={254}
                      className={inputClass}
                    />

                  </div>

                  <div>

                    <label
                      htmlFor="phone"
                      className={labelClass}
                    >

                      Phone Number *

                    </label>

                    <InternationalPhoneInput
                      id="phone"
                      country={country}
                      onCountryChange={setCountry}
                      value={phone}
                      onChange={setPhone}
                      disabled={loading}
                    />

                  </div>

                </div>

                {/* MESSAGE */}

                <div>

                  <label
                    htmlFor="message"
                    className={labelClass}
                  >

                    Your Message *

                  </label>

                  <textarea
                    id="message"
                    name="message"
                    required
                    rows={4}
                    maxLength={2000}
                    placeholder="Tell us about your preferred location, property type, budget or any other requirements..."
                    className={`${inputClass} resize-y`}
                  />

                </div>

                </fieldset>

                {/* SUBMIT BUTTON */}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex min-h-14 w-full items-center justify-center gap-3 rounded-lg bg-brand-green-dark px-3 py-4 text-sm font-semibold uppercase tracking-wider text-white transition-all duration-300 hover:bg-charcoal hover:text-warm-white disabled:cursor-not-allowed disabled:opacity-60"
                >

                  {loading && (

                    <span
                      aria-hidden="true"
                      className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                    />

                  )}

                  {loading
                    ? "Sending Message..."
                    : "Send Message"}

                  {!loading && (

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

                      <path d="M5 12h14" />

                      <path d="m12 5 7 7-7 7" />

                    </svg>

                  )}

                </button>

                <p className="text-center text-xs leading-relaxed text-foreground/50">

                  By submitting this form, you agree to
                  be contacted by RAON ESTATE regarding
                  your enquiry.

                </p>

              </form>

            )}

          </section>

        </div>

        {/* ========================================
            EXPLORE PROPERTIES CTA
        ======================================== */}

        <section className="mt-8 rounded-xl border border-border-main bg-card px-4 py-8 sm:mt-16 sm:py-12 text-center sm:px-10">

          <p className="mb-3 text-xs uppercase tracking-[0.25em] text-champagne">

            Discover Your Next Address

          </p>

          <h2 className="mb-4 font-serif text-3xl text-foreground sm:text-4xl">

            Your Dream Home Awaits

          </h2>

          <p className="mx-auto mb-7 max-w-xl text-sm leading-relaxed text-foreground/60 sm:text-base">

            Explore our collection of premium apartments,
            luxury villas, residential plots and exclusive
            projects across Goa, Hyderabad and Bangalore.

          </p>

          <Link
            href="/properties"
            className="inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-charcoal px-4 py-4 sm:w-auto sm:px-8 text-sm font-medium uppercase tracking-wider text-warm-white transition-colors hover:bg-brand-green-dark hover:text-white"
          >

            Explore Properties

          </Link>

        </section>

      </div>

    </main>
  );
}
