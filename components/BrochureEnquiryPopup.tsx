
"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/max";
import InternationalPhoneInput from "@/components/InternationalPhoneInput";

type Props = {
  propertyId: string;
  propertyName: string;
  onClose: () => void;
  onUnlock: (brochureUrl: string) => void;
};

export default function BrochureEnquiryPopup({
  propertyId,
  propertyName,
  onClose,
  onUnlock,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const submittingRef = useRef(false);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState<CountryCode>("IN");
  const [email, setEmail] = useState("");
  const [configuration, setConfiguration] = useState("");
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;

    if (!dialog) return;
    if (!dialog.open) dialog.showModal();

    const viewport = window.visualViewport;
    function resizeDialog() {
      if (!dialog) return;
      if (!dialog) return;
      const height = viewport?.height ?? window.innerHeight;
      const top = viewport?.offsetTop ?? 0;
      dialog.style.setProperty("--popup-height", `${height}px`);
      dialog.style.setProperty("--popup-compact-height", `${height * 0.78}px`);
      dialog.style.setProperty("--popup-center", `${top + height / 2}px`);
    }
    resizeDialog();
    viewport?.addEventListener("resize", resizeDialog);
    viewport?.addEventListener("scroll", resizeDialog);
    window.addEventListener("resize", resizeDialog);
    document.body.style.overflow = "hidden";

    return () => {
      viewport?.removeEventListener("resize", resizeDialog);
      viewport?.removeEventListener("scroll", resizeDialog);
      window.removeEventListener("resize", resizeDialog);
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const inputClass =
    "w-full min-w-0 min-h-12 rounded-xl border border-[#E5DFD3] bg-white px-3 py-3 text-base sm:px-4 sm:text-sm text-[#1D1945] outline-none transition focus:border-[#087D23] focus:ring-2 focus:ring-[#087D23]/10";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (submittingRef.current) return;

    setError("");

    if (fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    const parsedPhone = parsePhoneNumberFromString(phone, { defaultCountry: country, extract: false });
    if (!parsedPhone?.isValid() || parsedPhone.country !== country) {
      setError("Please enter a valid phone number for the selected country.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!consent) {
      setError("Please provide consent to continue.");
      return;
    }

    submittingRef.current = true;
    setLoading(true);

    try {
      const response = await fetch("/api/brochure", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          propertyId,
          fullName: fullName.trim(),
          phone: parsedPhone.number,
          email: email.trim(),
          configuration,
          consent,
        }),
      });

      const data = await response.json();

      if (
        !response.ok ||
        !data.success ||
        typeof data.brochureUrl !== "string"
      ) {
        setError(
          (typeof data.error === "string" && data.error) ||
            "Unable to unlock the brochure. Please try again."
        );
        return;
      }

      onUnlock(data.brochureUrl);
    } catch {
      setError(
        "Unable to connect. Please check your internet connection."
      );
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="brochure-popup-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!submittingRef.current) onClose();
      }}
      className="fixed inset-x-0 bottom-auto top-[var(--popup-center,50dvh)] mx-auto my-0 -translate-y-1/2 max-h-[min(72dvh,var(--popup-compact-height,78dvh))] md:max-h-[calc(var(--popup-height,100dvh)_-_40px)] w-[calc(100%_-_40px)] max-w-[380px] md:max-w-[480px] overflow-y-auto overscroll-contain rounded-2xl border-0 bg-[#F7F4ED] p-0 text-[#1D1945] shadow-2xl backdrop:bg-black/45"
    >
      {/* Sticky close control stays visible during form scrolling. */}
      <div className="sticky top-0 z-20 flex h-0 justify-end px-2">
        <button
          type="button"
          aria-label="Close brochure enquiry"
          disabled={loading}
          onClick={onClose}
          className="mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#E5DFD3] bg-white text-2xl text-[#1D1945] shadow-md disabled:opacity-50"
        >
          ×
        </button>
      </div>
      {/* Header */}

      <div className="relative bg-[#1D1945] px-4 pb-4 pt-4 text-white sm:px-8 sm:pb-7 sm:pt-8">



        <div className="mb-3 flex h-11 w-11 sm:h-14 sm:w-14 items-center justify-center rounded-xl bg-white/10 text-[#F2D927]">

          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            <path d="M12 15v3" />
          </svg>

        </div>

        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#F2D927]">
          Exclusive Project Access
        </p>

        <h2
          id="brochure-popup-title"
          className="pr-8 font-serif text-2xl leading-tight [overflow-wrap:anywhere] sm:text-3xl"
        >
          Unlock Project Brochure
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-white/75 [overflow-wrap:anywhere]">
          Enter your details to explore the complete brochure
          for {propertyName}.
        </p>

      </div>

      {/* Brand divider */}

      <div className="flex h-1">
        <div className="w-1/4 bg-[#FF0808]" />
        <div className="w-1/2 bg-[#12B51C]" />
        <div className="w-1/4 bg-[#F2D927]" />
      </div>

      {/* Enquiry form */}

      <form
        onSubmit={handleSubmit}
        className="space-y-3 p-4 sm:p-8"
      >
        <fieldset
          disabled={loading}
          className="min-w-0 space-y-3"
        >

          <div>
            <label
              htmlFor="brochure-name"
              className="mb-2 block text-sm font-semibold"
            >
              Full Name *
            </label>

            <input
              id="brochure-name"
              type="text"
              autoComplete="name"
              placeholder="Enter your full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              maxLength={120}
              required
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="brochure-phone"
              className="mb-2 block text-sm font-semibold"
            >
              Mobile Number *
            </label>

            <InternationalPhoneInput
              id="brochure-phone"
              country={country}
              onCountryChange={setCountry}
              value={phone}
              onChange={setPhone}
              disabled={loading}
            />
          </div>

          <div>
            <label
              htmlFor="brochure-email"
              className="mb-2 block text-sm font-semibold"
            >
              Email Address *
            </label>

            <input
              id="brochure-email"
              type="email"
              autoComplete="email"
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={254}
              required
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="brochure-configuration"
              className="mb-2 block text-sm font-semibold"
            >
              Preferred Configuration
            </label>

            <select
              id="brochure-configuration"
              value={configuration}
              onChange={(e) =>
                setConfiguration(e.target.value)
              }
              className={inputClass}
            >
              <option value="">Select configuration</option>
              <option value="1 BHK">1 BHK</option>
              <option value="2 BHK">2 BHK</option>
              <option value="3 BHK">3 BHK</option>
              <option value="3.5 BHK">3.5 BHK</option>
              <option value="4 BHK">4 BHK</option>
              <option value="5 BHK">5 BHK</option>
              <option value="6+ BHK">6+ BHK</option>
              <option value="Villa">Villa</option>
              <option value="Plot">Plot</option>
              <option value="Commercial">Commercial</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#E5DFD3] bg-white p-3">

            <input
              type="checkbox"
              checked={consent}
              onChange={(e) =>
                setConsent(e.target.checked)
              }
              required
              className="mt-0.5 h-5 w-5 shrink-0 accent-[#087D23]"
            />

            <span className="text-xs leading-relaxed text-[#41465A]">
              I agree to be contacted by RAON ESTATE
              regarding this property and my enquiry.
            </span>

          </label>

        </fieldset>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-[#087D23] px-5 py-4 text-sm font-semibold text-white transition hover:bg-[#06651C] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <span className="h-5 w-5 shrink-0 motion-safe:animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Unlocking Brochure...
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
                <rect x="3" y="11" width="18" height="11" rx="2" />
                <path d="M7 11V7a5 5 0 0 1 9.9-1" />
              </svg>

              Submit & Unlock Brochure
            </>
          )}
        </button>

        <p className="text-center text-xs leading-relaxed text-[#687085]">
          Your contact details will be used to assist
          you with your property enquiry.
        </p>

        <div className="border-t border-[#E5DFD3] pt-4 text-center">

          <p className="font-serif text-lg font-bold tracking-wider text-[#1D1945]">
            RAON ESTATE
          </p>

          <p className="mt-1 text-[10px] tracking-widest text-[#087D23]">
            A DREAM HOME WITH US FOR YOU
          </p>

        </div>

      </form>
    </dialog>
  );
}
