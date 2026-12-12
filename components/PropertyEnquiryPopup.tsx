"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "@/lib/supabase";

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
  "w-full min-w-0 rounded-lg border border-[#DCE1EB] bg-white px-4 py-3 text-sm text-[#1D1945] outline-none transition-colors placeholder:text-[#9298A6] focus:border-[#087D23] focus:ring-1 focus:ring-[#087D23]";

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
  delay = 2000,
  manualOnly = false,
  instanceId,
}: Props) {

  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [configuration, setConfiguration] = useState("");
  const [budget, setBudget] = useState("");
  const [consent, setConsent] = useState(false);

  const uid = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const submittingRef = useRef(false);

  const storageKey = `raon-enquiry-${propertyId}`;

  // ========================================
  // AUTOMATIC AND MANUAL POPUP
  // ========================================

  useEffect(() => {

    let timer: number | undefined;

    function openPopup() {

      if (timer !== undefined) {
        window.clearTimeout(timer);
        timer = undefined;
      }

      setIsOpen(true);

      try {
        sessionStorage.setItem(storageKey, "shown");
      } catch {
        // Browser storage is optional.
      }
    }

    let alreadyShown = false;

    try {
      alreadyShown = Boolean(
        sessionStorage.getItem(storageKey)
      );
    } catch {
      // Continue if storage is unavailable.
    }

    if (!manualOnly && !alreadyShown) {
      timer = window.setTimeout(
        openPopup,
        Math.max(0, delay)
      );
    }

    const eventName = manualOnly
      ? `raon:open-card-enquiry:${instanceId ?? uid}`
      : "raon:open-property-enquiry";

    window.addEventListener(eventName, openPopup);

    return () => {

      if (timer !== undefined) {
        window.clearTimeout(timer);
      }

      window.removeEventListener(eventName, openPopup);

    };

  }, [storageKey, delay, manualOnly, instanceId, uid]);

  // ========================================
  // MODAL AND SCROLL LOCK
  // ========================================

  useEffect(() => {

    const dialog = dialogRef.current;

    if (!isOpen || !dialog) return;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => {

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
    const cleanPhone = phone.replace(/\D/g, "");
    const cleanEmail = email.trim();

    if (
      cleanName.length < 2 ||
      cleanName.length > 100
    ) {

      setError("Please enter your full name.");
      return;

    }

    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {

      setError(
        "Please enter a valid 10-digit mobile number."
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

      const { error: insertError } = await supabase
        .from("property_enquiries")
        .insert({

          property_id: propertyId,

          property_name: propertyName,

          builder_name: builderName || null,

          city: city || null,

          full_name: cleanName,

          phone: cleanPhone,

          email: cleanEmail || null,

          configuration: configuration || null,

          budget: budget || null,

          consent: true,

          source: "property_popup",

        });

      if (insertError) {
        throw insertError;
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
      className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%_-_24px)] max-w-[900px] overflow-y-auto rounded-2xl border border-[#DCE1EB] bg-white p-0 text-[#1D1945] shadow-2xl backdrop:bg-black/65 backdrop:backdrop-blur-sm"
    >

      <div className="relative">

        {/* CLOSE BUTTON */}

        <button
          type="button"
          onClick={closePopup}
          disabled={loading}
          aria-label="Close enquiry popup"
          className="absolute right-3 top-3 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-[#DCE1EB] bg-white text-2xl text-[#1D1945] shadow-md transition-colors hover:bg-[#1D1945] hover:text-white disabled:opacity-50"
        >
          ×
        </button>

        {success ? (

          /* ==================================
             SUCCESS MESSAGE
          ================================== */

          <div className="px-6 py-16 text-center sm:px-12">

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
              className="rounded-lg bg-[#1D1945] px-8 py-4 text-sm font-semibold text-white transition-colors hover:bg-[#087D23]"
            >
              Continue Exploring →
            </button>

          </div>

        ) : (

          <div className="grid md:grid-cols-[0.85fr_1.15fr]">

            {/* ==================================
                PROPERTY IMAGE AND INFORMATION
            ================================== */}

            <div className="relative isolate flex min-h-[230px] flex-col justify-end overflow-hidden bg-[#1D1945] p-6 text-white sm:p-8">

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

                <div className="mb-6 w-fit rounded-lg bg-white px-3 py-2 shadow-sm">

                  <Image
                    src="/raon-logo.webp"
                    alt="RAON ESTATE"
                    width={1078}
                    height={1071}
                    unoptimized
                    className="h-16 w-auto object-contain md:h-24"
                  />

                </div>

                <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#F2D927]">
                  Discover Your Dream Home
                </p>

                <h3 className="mb-3 break-words font-serif text-3xl font-semibold leading-tight sm:text-4xl">
                  {propertyName}
                </h3>

                {displayLocation && (

                  <div className="mb-5 flex items-center gap-2 text-sm text-white/85">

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

                  <p className="mb-4 text-sm text-white/75">
                    Developed by {builderName}
                  </p>

                )}

                {price && (

                  <div className="border-t border-white/25 pt-4">

                    <p className="mb-2 text-xs uppercase tracking-wider text-white/70">
                      Listed Price
                    </p>

                    <p className="font-serif text-3xl font-semibold text-[#F2D927]">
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

            <div className="bg-white p-6 sm:p-9">

              <p className="mb-3 pr-8 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#087D23]">
                Exclusive Property Enquiry
              </p>

              <h2
                id={`property-enquiry-title-${uid}`}
                className="mb-3 pr-5 font-serif text-3xl font-semibold leading-tight text-[#1D1945] sm:text-4xl"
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
                  className="space-y-4 disabled:opacity-70"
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

                    <div className="flex overflow-hidden rounded-lg border border-[#DCE1EB] bg-white focus-within:border-[#087D23] focus-within:ring-1 focus-within:ring-[#087D23]">

                      <span className="flex shrink-0 items-center gap-2 border-r border-[#DCE1EB] bg-[#FAFBFD] px-3 text-sm font-medium text-[#1D1945]">
                        🇮🇳 +91
                      </span>

                      <input
                        id={`enquiry-phone-${uid}`}
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        placeholder="Enter mobile number"
                        value={phone}
                        onChange={(e) =>
                          setPhone(
                            e.target.value
                              .replace(/\D/g, "")
                              .slice(0, 10)
                          )
                        }
                        required
                        maxLength={10}
                        pattern="[6-9][0-9]{9}"
                        className="w-full min-w-0 bg-transparent px-4 py-3 text-sm text-[#1D1945] outline-none placeholder:text-[#9298A6]"
                      />

                    </div>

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

                  <div className="grid gap-4 sm:grid-cols-2">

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
                      className="mt-1 h-4 w-4 shrink-0 accent-[#087D23]"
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

                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />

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
                  className="mx-auto mt-4 block text-xs font-medium text-[#687085] underline underline-offset-4 transition-colors hover:text-[#087D23]"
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
