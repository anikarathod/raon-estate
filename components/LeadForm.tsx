
"use client";

import { useRef, useState, useId } from "react";
import type { FormEvent } from "react";

import InternationalPhoneInput from "./InternationalPhoneInput";

import {
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js/max";

type LeadFormProps = {
  propertyId: string;
};

// RESPONSIVE INPUT STYLES

const inputClass =
  "block min-h-12 w-full min-w-0 rounded-lg border border-[#E5DFD3] bg-white px-3 py-3 text-base text-[#1D1945] placeholder:text-[#1D1945]/40 outline-none transition-colors focus:border-[#087D23] focus:ring-2 focus:ring-[#087D23]/10 sm:px-4 lg:text-sm";

const labelClass =
  "mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#1D1945]/70 sm:mb-2";

export default function LeadForm({
  propertyId,
}: LeadFormProps) {
  const uid = useId();

  const submittingRef = useRef(false);

  const [country, setCountry] =
    useState<CountryCode>("IN");

  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const [error, setError] = useState<string | null>(
    null
  );

  // FORM SUBMISSION

  const handleSubmit = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (submittingRef.current || success) return;

    setError(null);

    const formData = new FormData(e.currentTarget);

    const name = String(
      formData.get("name") ?? ""
    ).trim();

    const email = String(
      formData.get("email") ?? ""
    ).trim();

    const message = String(
      formData.get("message") ?? ""
    ).trim();

    // VALIDATE FULL NAME

    if (name.length < 2) {
      setError("Please enter your full name.");
      return;
    }

    // VALIDATE EMAIL

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    // VALIDATE INTERNATIONAL PHONE NUMBER

    const parsedPhone = parsePhoneNumberFromString(
      phone,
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
        "Please enter a valid phone number for your selected country."
      );

      return;
    }

    submittingRef.current = true;
    setLoading(true);

    try {
      const response = await fetch("/api/lead", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          propertyId,
          name,
          email,
          phone: parsedPhone.number,
          message,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setError(
          typeof result.error === "string"
            ? result.error
            : "Unable to send your enquiry. Please try again."
        );

        return;
      }

      setSuccess(true);
    } catch {
      setError(
        "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  // SUCCESS MESSAGE

  if (success) {
    return (
      <div
        role="status"
        className="
          w-full min-w-0 rounded-xl
          border border-[#087D23]/20
          bg-[#F0F7EF]
          px-4 py-6 text-center
          sm:px-6 sm:py-8
        "
      >
        <div
          className="
            mx-auto mb-4 flex h-14 w-14
            items-center justify-center
            rounded-full bg-[#087D23]/10
            text-[#087D23]
            sm:mb-5 sm:h-16 sm:w-16
          "
        >
          <svg
            width="30"
            height="30"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="m8 12 3 3 5-6" />
          </svg>
        </div>

        <h4
          className="
            mb-3 font-serif text-xl
            leading-tight text-[#1D1945]
            sm:text-2xl
          "
        >
          Thank You for Your Enquiry!
        </h4>

        <p className="text-sm leading-relaxed text-[#1D1945]/65">
          Your enquiry has been received.
          Our RAON ESTATE team will get back
          to you shortly.
        </p>

        <div
          aria-hidden="true"
          className="mx-auto my-5 h-px w-12 bg-[#087D23]/30"
        />

        <p
          className="
            text-[10px] font-semibold uppercase
            leading-relaxed tracking-[0.18em]
            text-[#087D23]
          "
        >
          A Dream Home With Us For You
        </p>

        <button
          type="button"
          onClick={() => {
            setSuccess(false);
            setError(null);
            setPhone("");
            setCountry("IN");
          }}
          className="
            mt-3 inline-flex min-h-11
            items-center justify-center
            px-3 text-xs font-medium
            text-[#087D23] underline
            underline-offset-4
          "
        >
          Send Another Enquiry
        </button>
      </div>
    );
  }

  // ENQUIRY FORM

  return (
    <form
      onSubmit={handleSubmit}
      aria-busy={loading}
      className="w-full min-w-0"
    >
      {error && (
        <div
          role="alert"
          className="
            mb-4 rounded-lg border border-red-200
            bg-red-50 p-3 text-sm leading-relaxed
            text-red-700 [overflow-wrap:anywhere]
          "
        >
          {error}
        </div>
      )}

      <fieldset
        disabled={loading}
        className="
          w-full min-w-0 space-y-3.5
          disabled:opacity-70
          sm:space-y-4
        "
      >
        {/* FULL NAME */}

        <div className="min-w-0">
          <label
            htmlFor={`${uid}-name`}
            className={labelClass}
          >
            Full Name *
          </label>

          <input
            id={`${uid}-name`}
            type="text"
            name="name"
            required
            minLength={2}
            maxLength={120}
            autoComplete="name"
            placeholder="Enter your full name"
            className={inputClass}
          />
        </div>

        {/* EMAIL ADDRESS */}

        <div className="min-w-0">
          <label
            htmlFor={`${uid}-email`}
            className={labelClass}
          >
            Email Address *
          </label>

          <input
            id={`${uid}-email`}
            type="email"
            inputMode="email"
            name="email"
            required
            maxLength={254}
            autoComplete="email"
            placeholder="Enter your email address"
            className={inputClass}
          />
        </div>

        {/* INTERNATIONAL PHONE NUMBER */}

        <div className="min-w-0">
          <label
            htmlFor={`${uid}-phone`}
            className={labelClass}
          >
            Phone Number *
          </label>

          <InternationalPhoneInput
            id={`${uid}-phone`}
            country={country}
            onCountryChange={(newCountry) => {
              setCountry(newCountry);
              setError(null);
            }}
            value={phone}
            onChange={setPhone}
            disabled={loading}
          />
        </div>

        {/* MESSAGE */}

        <div className="min-w-0">
          <label
            htmlFor={`${uid}-message`}
            className={labelClass}
          >
            Your Message
          </label>

          <textarea
            id={`${uid}-message`}
            name="message"
            rows={3}
            maxLength={2000}
            placeholder="Tell us about your requirements..."
            className={`
              ${inputClass}
              min-h-[100px] resize-y
              leading-relaxed
            `}
          />
        </div>

        {/* SUBMIT BUTTON */}

        <button
          type="submit"
          disabled={loading}
          className="
            flex min-h-[52px] w-full min-w-0
            items-center justify-center gap-2
            rounded-lg bg-[#087D23]
            px-3 py-3.5
            text-center text-xs font-semibold
            uppercase tracking-wider text-white
            transition-colors
            hover:bg-[#1D1945]
            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-[#087D23]
            disabled:cursor-not-allowed
            disabled:opacity-60
            sm:min-h-14 sm:gap-3
            sm:px-5 sm:py-4 sm:text-sm
          "
        >
          {loading ? (
            <>
              <span
                aria-hidden="true"
                className="
                  h-4 w-4 shrink-0
                  animate-spin rounded-full
                  border-2 border-white
                  border-t-transparent
                "
              />

              Sending Enquiry...
            </>
          ) : (
            <>
              Request Details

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
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </>
          )}
        </button>

        {/* CONTACT CONSENT NOTE */}

        <p
          className="
            px-1 text-center text-[11px]
            leading-relaxed text-[#1D1945]/60
          "
        >
          By submitting this form, you agree to
          RAON ESTATE processing your details
          and contacting you regarding your enquiry.
        </p>
      </fieldset>
    </form>
  );
}
