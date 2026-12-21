"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js/max";
import InternationalPhoneInput from "@/components/InternationalPhoneInput";

export type UnlockedFloorPlan = {
  id: string;
  url: string;
};

type Props = {
  propertyId: string;
  propertyName: string;
  planId: string;
  onClose: () => void;
  onUnlock: (
    plans: UnlockedFloorPlan[],
    seconds: number
  ) => void;
};

export default function FloorPlanEnquiryPopup({
  propertyId,
  propertyName,
  planId,
  onClose,
  onUnlock,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const busy = useRef(false);

  const titleId = useId();
  const nameId = useId();
  const phoneId = useId();
  const emailId = useId();

  const [fullName, setFullName] = useState("");
  const [country, setCountry] =
    useState<CountryCode>("IN");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    const overflow = document.body.style.overflow;

    if (!dialog.open) {
      dialog.showModal();
    }

    document.body.style.overflow = "hidden";

    return () => {
      if (dialog.open) {
        dialog.close();
      }

      document.body.style.overflow = overflow;
    };
  }, []);

  async function submit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (busy.current) return;

    setError("");

    const parsed = parsePhoneNumberFromString(phone, {
      defaultCountry: country,
      extract: false,
    });

    if (fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    if (
      !parsed?.isValid() ||
      parsed.country !== country ||
      parsed.ext
    ) {
      setError("Please enter a valid mobile number.");
      return;
    }

    if (
      email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      setError("Please enter a valid email address.");
      return;
    }

    busy.current = true;
    setLoading(true);

    try {
      const response = await fetch("/api/floor-plans", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          propertyId,
          planId,
          fullName: fullName.trim(),
          phone: parsed.number,
          email: email.trim(),
          consent: false,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(
          typeof data.error === "string"
            ? data.error
            : "Unable to unlock floor plans."
        );

        return;
      }

      const valid = (
        item: unknown
      ): item is UnlockedFloorPlan => {
        if (!item || typeof item !== "object") {
          return false;
        }

        const entry = item as Record<string, unknown>;

        return (
          typeof entry.id === "string" &&
          /^floor-plan-\d+$/.test(entry.id) &&
          typeof entry.url === "string" &&
          /^https:\/\//i.test(entry.url)
        );
      };

      const plans: UnlockedFloorPlan[] =
        Array.isArray(data.images)
          ? data.images.filter(valid)
          : [];

      if (!plans.some((plan) => plan.id === planId)) {
        setError(
          "Floor plan is unavailable. Please try again."
        );

        return;
      }

      const seconds =
        typeof data.expiresIn === "number" &&
        Number.isFinite(data.expiresIn)
          ? Math.max(
              1,
              Math.min(data.expiresIn, 3600)
            )
          : 3600;

      onUnlock(plans, seconds);
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  const inputClass =
    "w-full min-h-12 rounded-xl border border-[#E5DFD3] bg-white px-3 py-3 text-base text-[#1D1945] outline-none focus:border-[#087D23] focus:ring-2 focus:ring-[#087D23]/10";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();

        if (!busy.current) {
          onClose();
        }
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-2xl bg-[#F7F4ED] p-0 text-[#1D1945] shadow-2xl backdrop:bg-black/60"
    >
      {/* POPUP HEADER */}

      <div className="relative bg-[#1D1945] p-6 text-white">
        <button
          type="button"
          disabled={loading}
          onClick={onClose}
          aria-label="Close floor plan enquiry"
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-2xl disabled:opacity-50"
        >
          ×
        </button>

        <h2
          id={titleId}
          className="pr-7 font-serif text-2xl"
        >
          Unlock Floor Plans
        </h2>

        <p className="mt-2 break-words text-sm text-white/80">
          Enter your details to view the floor plans
          for {propertyName}.
        </p>
      </div>

      {/* BRAND COLOUR STRIP */}

      <div className="flex h-1">
        <span className="w-1/4 bg-[#FF0808]" />
        <span className="w-1/2 bg-[#12B51C]" />
        <span className="w-1/4 bg-[#F2D927]" />
      </div>

      {/* ENQUIRY FORM */}

      <form
        className="space-y-4 p-5 sm:p-7"
        onSubmit={submit}
      >
        <fieldset
          disabled={loading}
          className="min-w-0 space-y-4"
        >
          {/* FULL NAME */}

          <div>
            <label
              htmlFor={nameId}
              className="mb-2 block text-sm font-semibold"
            >
              Full Name *
            </label>

            <input
              id={nameId}
              autoComplete="name"
              required
              maxLength={100}
              value={fullName}
              onChange={(event) =>
                setFullName(event.target.value)
              }
              placeholder="Enter your full name"
              className={inputClass}
            />
          </div>

          {/* MOBILE NUMBER */}

          <div>
            <label
              htmlFor={phoneId}
              className="mb-2 block text-sm font-semibold"
            >
              Mobile Number *
            </label>

            <InternationalPhoneInput
              id={phoneId}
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
              htmlFor={emailId}
              className="mb-2 block text-sm font-semibold"
            >
              Email Address (Optional)
            </label>

            <input
              id={emailId}
              type="email"
              autoComplete="email"
              maxLength={254}
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
              placeholder="Enter email address"
              className={inputClass}
            />
          </div>
        </fieldset>

        {/* ERROR MESSAGE */}

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        {/* UNLOCK BUTTON */}

        <button
          type="submit"
          disabled={loading}
          className="min-h-12 w-full rounded-xl bg-[#087D23] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
        >
          {loading
            ? "Unlocking..."
            : "Unlock Floor Plans"}
        </button>
      </form>
    </dialog>
  );
}