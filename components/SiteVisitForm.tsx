"use client";

import { useRef, useState, useId } from "react";
import type { FormEvent } from "react";
import { getLeadAttribution } from "@/components/LeadAttribution";

import InternationalPhoneInput from "./InternationalPhoneInput";

import {
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js/max";

type Props = {
  propertyId: string;
  propertyName: string;
  city?: string | null;
};

const timeSlots = [
  "10:00 AM - 12:00 PM",
  "12:00 PM - 02:00 PM",
  "02:00 PM - 04:00 PM",
  "04:00 PM - 06:00 PM",
];

const inputClass =
  "block min-h-11 w-full min-w-0 max-w-full rounded-lg border border-[#E5DFD3] bg-white px-3 py-2 text-base text-[#1D1945] sm:min-h-12 sm:rounded-xl sm:px-4 sm:py-3 sm:text-sm outline-none transition placeholder:text-[#9296A0] focus:border-[#087D23] focus:ring-2 focus:ring-[#087D23]/10";

const labelClass =
  "mb-1 block text-xs font-semibold text-[#1D1945] sm:mb-2 sm:text-sm";

function getToday() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value;

  return `${get("year")}-${get("month")}-${get("day")}`;
}

export default function SiteVisitForm({
  propertyId,
  propertyName,
}: Props) {

  const phoneId = useId();
  const optionalId = useId();
  const [showOptional, setShowOptional] = useState(false);

  const [name, setName] = useState("");
  const [country, setCountry] =
    useState<CountryCode>("IN");

  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [visitDate, setVisitDate] = useState("");
  const [visitTime, setVisitTime] = useState("");
  const [message, setMessage] = useState("");
  const [contactConsent, setContactConsent] = useState(false);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const submittingRef = useRef(false);
  const hasOptionalDetails = Boolean(email || message);
  const optionalVisible = showOptional || hasOptionalDetails;

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (submittingRef.current || success) return;

    setError("");

    // Validate full name

    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    // Validate international phone number

    const parsedPhone = parsePhoneNumberFromString(
      phone.trim(),
      {
        defaultCountry: country,
        extract: false,
      }
    );

    if (
      !parsedPhone ||
      !parsedPhone.isValid() ||
      parsedPhone.country !== country ||
      parsedPhone.ext
    ) {
      setError(
        "Please enter a valid mobile number for your selected country."
      );
      return;
    }

    // Save full international number

    const internationalPhone = parsedPhone.number;

    // Validate optional email

    if (
      email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      setError("Please enter a valid email address.");
      return;
    }

    // Validate visit date

    if (
      !visitDate ||
      visitDate < getToday()
    ) {
      setError("Please select a valid visit date.");
      return;
    }

    // Validate time slot

    if (!timeSlots.includes(visitTime)) {
      setError("Please select a preferred time.");
      return;
    }

    if (!contactConsent) {
      setError("Please agree to be contacted about your site visit request.");
      return;
    }

    submittingRef.current = true;
    setLoading(true);

    try {

      const response = await fetch("/api/site-visit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId,
          fullName: name.trim(),
          phone: internationalPhone,
          email: email.trim(),
          visitDate,
          visitTime,
          message: message.trim(),
          consent: contactConsent,
          attribution: getLeadAttribution(),
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        setError(typeof result.error === "string" ? result.error : "Unable to submit your request. Please try again.");
        return;
      }

      setSuccess(true);

    } catch (err) {

      console.error(
        "Site visit request failed:",
        err
      );

      setError(
        "Unable to submit your request. Please try again."
      );

    } finally {

      submittingRef.current = false;
      setLoading(false);

    }
  }

  return (
    <section
      id="site-visit"
      style={{ padding: 0 }}
      className="scroll-mt-28 w-full min-w-0 overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#F7F4ED] text-[#1D1945] shadow-sm sm:scroll-mt-32 sm:rounded-2xl"
    >

      {/* HEADER */}

      <div className="bg-[#1D1945] p-3.5 text-white sm:p-7 lg:p-9">

        <p className="mb-3 hidden text-xs font-semibold uppercase tracking-[0.25em] text-[#F2D927] sm:block">
          Experience It Yourself
        </p>

        <h2 className="mb-1.5 font-serif text-xl font-semibold text-white sm:mb-3 sm:text-4xl sm:font-normal">
          Book a Site Visit
        </h2>

        <p className="text-xs leading-relaxed text-white/75 sm:text-sm">
          Schedule a personalised visit to{" "}
          <span className="font-medium text-white [overflow-wrap:anywhere]">
            {propertyName}
          </span>{" "}
          with our real estate specialists.
        </p>

      </div>

      {/* RAON ESTATE BRAND DIVIDER */}

      <div
        className="flex h-1"
        aria-hidden="true"
      >
        <div className="w-1/4 bg-[#FF0808]" />
        <div className="w-1/2 bg-[#12B51C]" />
        <div className="w-1/4 bg-[#F2D927]" />
      </div>

      {/* FORM CONTAINER */}

      <div className="min-w-0 bg-[#F7F4ED] p-3.5 sm:p-6 lg:p-9">

        {success ? (

          /* SUCCESS MESSAGE */

          <div
            role="status"
            className="py-3 text-center sm:py-10"
          >

            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#087D23]/10 text-2xl text-[#087D23] sm:mb-5 sm:h-16 sm:w-16 sm:text-3xl">
              ✓
            </div>

            <h3 className="mb-2 font-serif text-xl text-[#1D1945] sm:mb-4 sm:text-3xl">
              Thank You! Request Received!
            </h3>

            <p className="mx-auto max-w-md text-sm leading-relaxed text-[#687085]">
              Our team will contact you to confirm
              your preferred site visit date and time.
            </p>

            <div className="mt-3 rounded-xl border border-[#E5DFD3] bg-white p-3 sm:mt-6 sm:p-4">

              <p className="text-xs font-semibold uppercase tracking-wider text-[#087D23]">
                Your Preferred Visit
              </p>

              <p className="mt-2 font-semibold text-[#1D1945] [overflow-wrap:anywhere]">
                {propertyName}
              </p>

              <p className="mt-1 text-sm text-[#687085]">
                {visitDate} | {visitTime} IST
              </p>

            </div>

          </div>

        ) : (

          /* SITE VISIT FORM */

          <form
            onSubmit={handleSubmit}
            className="min-w-0 space-y-3 sm:space-y-5"
          >

            <fieldset
              disabled={loading}
              className="min-w-0 space-y-3 sm:space-y-5"
            >

              {/* NAME AND MOBILE NUMBER */}

              <div className="grid min-w-0 items-start gap-3 sm:gap-4 lg:grid-cols-2">

                <label className="block min-w-0">

                  <span className={labelClass}>
                    Full Name *
                  </span>

                  <input
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) =>
                      setName(e.target.value)
                    }
                    placeholder="Your full name"
                    required
                    maxLength={100}
                    className={inputClass}
                  />

                </label>

                {/* INTERNATIONAL PHONE SELECTOR */}

                <div className="min-w-0">

                  <label
                    htmlFor={phoneId}
                    className={labelClass}
                  >
                    Mobile Number *
                  </label>

                  <InternationalPhoneInput
                    id={phoneId}
                    country={country}
                    onCountryChange={(newCountry) => {
                      setCountry(newCountry);
                      setError("");
                    }}
                    value={phone}
                    onChange={setPhone}
                    disabled={loading}
                  />

                </div>

              </div>

              {/* VISIT DATE AND TIME */}

              <div className="grid min-w-0 gap-3 min-[480px]:grid-cols-2 sm:gap-4">

                <label className="block min-w-0">

                  <span className={labelClass}>
                    Preferred Date *
                  </span>

                  <input
                    type="date"
                    min={getToday()}
                    value={visitDate}
                    onChange={(e) =>
                      setVisitDate(e.target.value)
                    }
                    required
                    className={`${inputClass} appearance-none min-w-0`}
                    style={{ colorScheme: "light" }}
                  />

                </label>

                <label className="block min-w-0">

                  <span className={labelClass}>
                    Preferred Time (IST) *
                  </span>

                  <select
                    value={visitTime}
                    onChange={(e) =>
                      setVisitTime(e.target.value)
                    }
                    required
                    className={inputClass}
                  >

                    <option value="">
                      Select time slot
                    </option>

                    {timeSlots.map((slot) => (
                      <option
                        key={slot}
                        value={slot}
                      >
                        {slot}
                      </option>
                    ))}

                  </select>

                </label>

              </div>

              {/* Optional fields are collapsed only on mobile, until opened. */}
              {!hasOptionalDetails && (
                <button
                  type="button"
                  aria-expanded={optionalVisible}
                  aria-controls={optionalId}
                  onClick={() => setShowOptional(value => !value)}
                  className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-[#E5DFD3] bg-white px-3 py-2 text-left text-xs font-semibold text-[#087D23] sm:hidden"
                >
                  <span>{optionalVisible ? "Hide optional details" : "Add email or special requirements (optional)"}</span>
                  <span aria-hidden="true" className="text-base">{optionalVisible ? "−" : "+"}</span>
                </button>
              )}

              <div id={optionalId} className={`min-w-0 space-y-3 sm:block sm:space-y-5 ${optionalVisible ? "block" : "hidden"}`}>
                {/* EMAIL ADDRESS */}

              <label className="block min-w-0">

                <span className={labelClass}>
                  Email Address{" "}
                  <span className="font-normal text-[#687085]">
                    (Optional)
                  </span>
                </span>

                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                  placeholder="Your email address"
                  maxLength={254}
                  className={inputClass}
                />

              </label>

                {/* ADDITIONAL REQUIREMENTS */}

              <label className="block min-w-0">

                <span className={labelClass}>
                  Additional Requirements (Optional)
                </span>

                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) =>
                    setMessage(e.target.value)
                  }
                  maxLength={1000}
                  placeholder="Any special requirements?"
                  className={`${inputClass} resize-y`}
                />

                <span className="mt-1 block text-right text-[11px] text-[#687085]">
                  {message.length}/1000
                </span>

              </label>
              </div>

            </fieldset>

            {/* ERROR MESSAGE */}

            {error && (

              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 sm:p-3 sm:text-sm"
              >
                {error}
              </p>

            )}

            {/* CONTACT PERMISSION */}

            <label className="flex items-start gap-3 rounded-lg border border-[#E5DFD3] bg-white p-3 text-xs leading-relaxed text-[#1D1945] sm:text-sm">
              <input
                type="checkbox"
                name="contactConsent"
                checked={contactConsent}
                onChange={(event) => setContactConsent(event.target.checked)}
                disabled={loading}
                required
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#087D23] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087D23]"
              />
              <span>I agree to be contacted by RAON ESTATE regarding my site visit request.</span>
            </label>

            {/* SUBMIT BUTTON */}

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#087D23] px-3 py-2.5 text-sm sm:min-h-[52px] sm:rounded-xl sm:px-6 sm:py-4 font-semibold text-white shadow-sm transition hover:bg-[#06651C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087D23] disabled:cursor-not-allowed disabled:opacity-60"
            >

              {loading ? (

                <>
                  <span
                    aria-hidden="true"
                    className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white"
                  />

                  Submitting Request...
                </>

              ) : (

                <>

                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect
                      x="3"
                      y="5"
                      width="18"
                      height="16"
                      rx="2"
                    />
                    <path d="M16 3v4M8 3v4M3 10h18" />
                    <path d="m9 15 2 2 4-4" />
                  </svg>

                  Request Site Visit

                  <span aria-hidden="true">
                    →
                  </span>

                </>

              )}

            </button>

            {/* CONFIRMATION NOTE */}

            <p className="text-center text-xs leading-relaxed text-[#687085]">
              All visits are subject to confirmation by our team.
              If available, the campaign or referral source is recorded
              to improve our marketing.
            </p>

          </form>

        )}

      </div>

    </section>
  );
}

