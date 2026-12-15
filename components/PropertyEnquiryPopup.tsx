"use client";

import Image from "next/image";
import InternationalPhoneInput from "@/components/InternationalPhoneInput";
import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/max";
import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";

type Props = {
  propertyId: string;
  propertyName: string;
  city?: string;
  location?: string;
  price?: string;
  image?: string;
  builderName?: string;
  delay?: number;
  manualOnly?: boolean;
  instanceId?: string;
};

const configurations = [
  "1 BHK",
  "2 BHK",
  "3 BHK",
  "4 BHK",
  "5+ BHK",
  "Luxury Villa",
  "Residential Plot",
  "Commercial Property",
  "Not Decided Yet",
];

const budgets = [
  "Below ₹50 Lakhs",
  "₹50 Lakhs - ₹1 Cr",
  "₹1 Cr - ₹2 Cr",
  "₹2 Cr - ₹3 Cr",
  "₹3 Cr - ₹5 Cr",
  "₹5 Cr - ₹10 Cr",
  "Above ₹10 Cr",
  "Flexible Budget",
];

const inputClass =
  "w-full min-w-0 rounded-lg border border-[#DCE1EB] bg-white min-h-12 px-3 py-3 text-base sm:px-4 sm:text-sm text-[#1D1945] outline-none transition-colors placeholder:text-[#9298A6] focus:border-[#087D23] focus:ring-1 focus:ring-[#087D23]";

const labelClass =
  "mb-2 block text-xs font-semibold text-[#1D1945]";

export default function PropertyEnquiryPopup({
  propertyId,
  propertyName,
  city,
  location,
  price,
  image,
  builderName,
  manualOnly = false,
  instanceId,
}: Props) {

  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState<CountryCode>("IN");
  const [email, setEmail] = useState("");
  const [configuration, setConfiguration] = useState("");
  const [budget, setBudget] = useState("");
  const [consent, setConsent] = useState(false);

  const uid = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const submittingRef = useRef(false);

  const storageKey = `raon-enquiry-${propertyId}`;

  // ========================================
  // MANUAL POPUP ONLY
  // ========================================

  useEffect(() => {
    const eventName = manualOnly
      ? `raon:open-card-enquiry:${instanceId ?? uid}`
      : "raon:open-property-enquiry";

    function openPopup() {
      setIsOpen(true);
    }

    window.addEventListener(eventName, openPopup);
    return () => {
      window.removeEventListener(eventName, openPopup);
    };
  }, [manualOnly, instanceId, uid]);

  // ========================================
  // MODAL AND SCROLL LOCK
  // ========================================

  useEffect(() => {

    const dialog = dialogRef.current;

    if (!isOpen || !dialog) return;

    const viewport = window.visualViewport;
    function resizeDialog() {
      if (!dialog) return;
      const height = viewport?.height ?? window.innerHeight;
      const top = viewport?.offsetTop ?? 0;
      dialog.style.setProperty("--popup-height", `${height}px`);
      dialog.style.setProperty("--popup-compact-height", `${height * 0.78}px`);
      dialog.style.setProperty("--popup-center", `${top + height / 2}px`);
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    if (!dialog.open) {
      dialog.showModal();
    }
    resizeDialog();
    viewport?.addEventListener("resize", resizeDialog);
    viewport?.addEventListener("scroll", resizeDialog);
    window.addEventListener("resize", resizeDialog);

    return () => {

      viewport?.removeEventListener("resize", resizeDialog);
      viewport?.removeEventListener("scroll", resizeDialog);
      window.removeEventListener("resize", resizeDialog);
      document.body.style.overflow =
        previousOverflow;

      if (dialog.open) {
        dialog.close();
      }

    };

  }, [isOpen]);

  function closePopup() {

    if (submittingRef.current) return;

    setIsOpen(false);

  }

  // ========================================
  // FORM SUBMISSION
  // ========================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    if (submittingRef.current || success) {
      return;
    }

    setError("");

    const cleanName = name.trim();
    const parsedPhone = parsePhoneNumberFromString(phone, { defaultCountry: country, extract: false });
    const cleanEmail = email.trim();

    if (
      cleanName.length < 2 ||
      cleanName.length > 100
    ) {

      setError("Please enter your full name.");
      return;

    }

    if (!parsedPhone || !parsedPhone.isValid() || parsedPhone.country !== country || parsedPhone.ext) {

      setError(
        "Please enter a valid mobile number for the selected country."
      );

      return;

    }

    if (
      cleanEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {

      setError("Please enter a valid email address.");
      return;

    }

    if (!consent) {

      setError("Please provide contact consent.");
      return;

    }

    submittingRef.current = true;
    setLoading(true);

    try {

      const response = await fetch("/api/property-enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId,
          fullName: cleanName,
          phone: parsedPhone.number,
          email: cleanEmail || null,
          configuration: configuration || null,
          budget: budget || null,
          consent,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        setError(typeof result.error === "string" ? result.error :
          "Unable to submit your enquiry. Please try again.");
        return;
      }

      setSuccess(true);

      try {

        sessionStorage.setItem(
          storageKey,
          "submitted"
        );

      } catch {
        // Browser storage is optional.
      }

    } catch (err) {

      console.error(
        "Property enquiry error:",
        err
      );

      setError(
        "Unable to submit your enquiry. Please try again."
      );

    } finally {

      submittingRef.current = false;
      setLoading(false);

    }

  }

  if (!isOpen) return null;

  // ========================================
  // PROPERTY LOCATION
  // ========================================

  const displayCity =
    city === "Bengaluru"
      ? "Bangalore"
      : city || "";

  const locationParts = (location || "")
    .split(",")
    .map((part) =>
      part.trim().replace(/\bBengaluru\b/gi, "Bangalore")
    )
    .filter(Boolean);

  if (
    displayCity &&
    !locationParts.some(
      (part) =>
        part.toLowerCase() ===
        displayCity.toLowerCase()
    )
  ) {
    locationParts.push(displayCity);
  }

  const displayLocation = locationParts.join(", ");

  // ========================================
  // POPUP DESIGN
  // ========================================

  return (

    <dialog
      ref={dialogRef}
      aria-labelledby={`property-enquiry-title-${uid}`}
      onCancel={(event) => {

        event.preventDefault();
        closePopup();

      }}
      className="fixed inset-x-0 bottom-auto top-[var(--popup-center,50dvh)] mx-auto my-0 -translate-y-1/2 max-h-[min(72dvh,var(--popup-compact-height,78dvh))] md:max-h-[calc(var(--popup-height,100dvh)_-_40px)] w-[calc(100%_-_40px)] max-w-[380px] md:max-w-[900px] overflow-y-auto overscroll-contain rounded-2xl border border-[#DCE1EB] bg-white p-0 text-[#1D1945] shadow-2xl backdrop:bg-black/45"
    >

      <div className="relative min-w-0">

        {/* CLOSE BUTTON */}

        <button
          type="button"
          onClick={closePopup}
          disabled={loading}
          aria-label="Close enquiry popup"
          autoFocus
          className="sticky top-2 z-30 -mb-11 ml-auto mr-2 flex h-11 w-11 items-center justify-center rounded-full border border-[#DCE1EB] bg-white text-2xl text-[#1D1945] shadow-md transition-colors hover:bg-[#1D1945] hover:text-white disabled:opacity-50"
        >
          ×
        </button>

        {success ? (

          /* ==================================
             SUCCESS MESSAGE
          ================================== */

          <div className="px-4 py-12 text-center sm:px-12 sm:py-16 [overflow-wrap:anywhere]">

            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#E3F6E7] text-4xl text-[#087D23]">
              ✓
            </div>

            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#087D23]">
              Enquiry Received
            </p>

            <h2
              id={`property-enquiry-title-${uid}`}
              className="mb-4 font-serif text-3xl font-semibold text-[#1D1945] sm:text-4xl"
            >
              Thank You, {name.trim().split(" ")[0]}!
            </h2>

            <div className="mx-auto mb-6 flex h-1 w-20 overflow-hidden rounded-full">

              <span className="w-1/4 bg-[#FF0808]" />

              <span className="w-2/4 bg-[#12B51C]" />

              <span className="w-1/4 bg-[#F2D927]" />

            </div>

            <p className="mx-auto mb-4 max-w-md leading-relaxed text-[#687085]">
              Your enquiry for{" "}
              <strong className="text-[#1D1945]">
                {propertyName}
              </strong>{" "}
              has been successfully received.
            </p>

            <p className="mx-auto mb-8 max-w-md text-sm leading-relaxed text-[#687085]">
              Our team will contact you regarding your
              property requirements.
            </p>

            <button
              type="button"
              onClick={closePopup}
              className="min-h-12 w-full rounded-lg bg-[#1D1945] px-5 py-4 sm:w-auto sm:px-8 text-sm font-semibold text-white transition-colors hover:bg-[#087D23]"
            >
              Continue Exploring →
            </button>

          </div>

        ) : (

          <div className="grid min-w-0 grid-cols-1 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">

            {/* ==================================
                PROPERTY IMAGE AND INFORMATION
            ================================== */}

            <div className="relative isolate flex min-h-[130px] min-w-0 flex-col justify-end overflow-hidden bg-[#1D1945] p-4 pr-14 text-white sm:p-8 md:min-h-[230px] md:pr-8">

              {image && (

                <Image
                  src={image}
                  alt={propertyName}
                  fill
                  unoptimized
                  sizes="(min-width: 768px) 400px, 100vw"
                  className="object-cover"
                />

              )}

              {/* IMAGE OVERLAY */}

              <div className="absolute inset-0 bg-gradient-to-t from-[#1D1945] via-[#1D1945]/75 to-[#1D1945]/25" />

              <div className="relative z-10">

                {/* OFFICIAL RAON ESTATE LOGO */}

                <div className="mb-3 w-fit rounded-lg bg-white px-2 py-1 sm:mb-6 sm:px-3 sm:py-2 shadow-sm">

                  <Image
                    src="/raon-logo.webp"
                    alt="RAON ESTATE"
                    width={1078}
                    height={1071}
                    unoptimized
                    className="h-10 w-auto object-contain sm:h-16 md:h-24"
                  />

                </div>

                <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#F2D927]">
                  Discover Your Dream Home
                </p>

                <h3 className="mb-2 [overflow-wrap:anywhere] font-serif text-2xl font-semibold leading-tight sm:text-4xl">
                  {propertyName}
                </h3>

                {displayLocation && (

                  <div className="mb-3 flex items-start gap-2 text-xs text-white/85 sm:text-sm [overflow-wrap:anywhere]">

                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      className="shrink-0 text-[#F2D927]"
                      aria-hidden="true"
                    >

                      <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />

                      <circle
                        cx="12"
                        cy="10"
                        r="2.5"
                      />

                    </svg>

                    {displayLocation}

                  </div>

                )}

                {builderName && (

                  <p className="mb-3 text-xs text-white/75 sm:text-sm [overflow-wrap:anywhere]">
                    Developed by {builderName}
                  </p>

                )}

                {price && (

                  <div className="border-t border-white/25 pt-4">

                    <p className="mb-2 text-xs uppercase tracking-wider text-white/70">
                      Listed Price
                    </p>

                    <p className="font-serif text-2xl font-semibold text-[#F2D927] sm:text-3xl [overflow-wrap:anywhere]">
                      {price}
                    </p>

                  </div>

                )}

                {/* ENQUIRY BENEFITS */}

                <div className="mt-8 hidden space-y-4 border-t border-white/25 pt-6 md:block">

                  {[
                    "Latest Pricing & Availability",
                    "Project Brochure & Floor Plans",
                    "Personalised Property Guidance",
                    "Site Visit Assistance",
                  ].map((item) => (

                    <div
                      key={item}
                      className="flex items-center gap-3 text-sm text-white/85"
                    >

                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#087D23] text-xs text-white">
                        ✓
                      </span>

                      {item}

                    </div>

                  ))}

                </div>

                <p className="mt-8 hidden text-[10px] uppercase tracking-widest text-white/65 md:block">
                  A Dream Home With Us For You
                </p>

              </div>

            </div>

            {/* ==================================
                ENQUIRY FORM
            ================================== */}

            <div className="min-w-0 bg-white p-4 sm:p-6 lg:p-9">

              <p className="mb-3 pr-8 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#087D23]">
                Exclusive Property Enquiry
              </p>

              <h2
                id={`property-enquiry-title-${uid}`}
                className="mb-3 pr-5 font-serif text-2xl font-semibold leading-tight text-[#1D1945] sm:text-4xl"
              >
                Interested in this property?
              </h2>

              {/* BRAND DIVIDER */}

              <div className="mb-5 flex h-1 w-20 overflow-hidden rounded-full">

                <span className="w-1/4 bg-[#FF0808]" />

                <span className="w-2/4 bg-[#12B51C]" />

                <span className="w-1/4 bg-[#F2D927]" />

              </div>

              <p className="mb-6 text-sm leading-relaxed text-[#687085]">
                Get the latest pricing, floor plans,
                availability and personalised assistance.
              </p>

              <form onSubmit={handleSubmit}>

                <fieldset
                  disabled={loading}
                  className="min-w-0 space-y-4 disabled:opacity-70"
                >

                  {/* FULL NAME */}

                  <div>

                    <label
                      htmlFor={`enquiry-name-${uid}`}
                      className={labelClass}
                    >
                      Full Name *
                    </label>

                    <input
                      id={`enquiry-name-${uid}`}
                      type="text"
                      autoComplete="name"
                      placeholder="Enter your full name"
                      value={name}
                      onChange={(e) =>
                        setName(e.target.value)
                      }
                      minLength={2}
                      maxLength={100}
                      required
                      className={inputClass}
                    />

                  </div>

                  {/* MOBILE NUMBER */}

                  <div>

                    <label
                      htmlFor={`enquiry-phone-${uid}`}
                      className={labelClass}
                    >
                      Mobile Number *
                    </label>

                    <InternationalPhoneInput
                      id={`enquiry-phone-${uid}`}
                      country={country}
                      onCountryChange={setCountry}
                      value={phone}
                      onChange={setPhone}
                      disabled={loading}
                    />

                  </div>

                  {/* EMAIL ADDRESS */}

                  <div>

                    <label
                      htmlFor={`enquiry-email-${uid}`}
                      className={labelClass}
                    >
                      Email Address (Optional)
                    </label>

                    <input
                      id={`enquiry-email-${uid}`}
                      type="email"
                      autoComplete="email"
                      placeholder="Enter your email address"
                      value={email}
                      onChange={(e) =>
                        setEmail(e.target.value)
                      }
                      maxLength={254}
                      className={inputClass}
                    />

                  </div>

                  {/* CONFIGURATION AND BUDGET */}

                  <div className="grid min-w-0 grid-cols-1 gap-4 min-[480px]:grid-cols-2">

                    <div>

                      <label
                        htmlFor={`enquiry-configuration-${uid}`}
                        className={labelClass}
                      >
                        Interested In
                      </label>

                      <select
                        id={`enquiry-configuration-${uid}`}
                        value={configuration}
                        onChange={(e) =>
                          setConfiguration(e.target.value)
                        }
                        className={inputClass}
                      >

                        <option value="">
                          Select property type
                        </option>

                        {configurations.map((item) => (

                          <option
                            key={item}
                            value={item}
                          >
                            {item}
                          </option>

                        ))}

                      </select>

                    </div>

                    <div>

                      <label
                        htmlFor={`enquiry-budget-${uid}`}
                        className={labelClass}
                      >
                        Preferred Budget
                      </label>

                      <select
                        id={`enquiry-budget-${uid}`}
                        value={budget}
                        onChange={(e) =>
                          setBudget(e.target.value)
                        }
                        className={inputClass}
                      >

                        <option value="">
                          Select budget
                        </option>

                        {budgets.map((item) => (

                          <option
                            key={item}
                            value={item}
                          >
                            {item}
                          </option>

                        ))}

                      </select>

                    </div>

                  </div>

                  {/* CONTACT CONSENT */}

                  <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#DCE1EB] bg-[#FAFBFD] p-3">

                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) =>
                        setConsent(e.target.checked)
                      }
                      required
                      className="mt-0.5 h-5 w-5 shrink-0 accent-[#087D23]"
                    />

                    <span className="text-xs leading-relaxed text-[#687085]">
                      I agree to be contacted by RAON ESTATE
                      via phone, email or WhatsApp regarding
                      this property enquiry.
                    </span>

                  </label>

                  {/* ERROR MESSAGE */}

                  {error && (

                    <div
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-700"
                    >
                      {error}
                    </div>

                  )}

                  {/* SUBMIT BUTTON */}

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex min-h-[52px] w-full items-center justify-center gap-3 rounded-lg bg-[#087D23] px-5 py-4 text-sm font-semibold text-white transition-colors hover:bg-[#06651C] disabled:cursor-not-allowed disabled:opacity-60"
                  >

                    {loading ? (

                      <>

                        <span className="h-4 w-4 motion-safe:animate-spin rounded-full border-2 border-white/30 border-t-white" />

                        Submitting Enquiry...

                      </>

                    ) : (

                      <>

                        Get Property Details

                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >

                          <path d="M5 12h14" />

                          <path d="m12 5 7 7-7 7" />

                        </svg>

                      </>

                    )}

                  </button>

                </fieldset>

                <p className="mt-4 text-center text-xs leading-relaxed text-[#687085]">
                  Your details will be used for your
                  property enquiry.
                </p>

                {/* CONTINUE BROWSING */}

                <button
                  type="button"
                  onClick={closePopup}
                  disabled={loading}
                  className="mx-auto mt-2 block min-h-11 px-3 text-xs font-medium text-[#687085] underline underline-offset-4 transition-colors hover:text-[#087D23]"
                >
                  Continue browsing
                </button>

              </form>

            </div>

          </div>

        )}

      </div>

    </dialog>

  );
}
