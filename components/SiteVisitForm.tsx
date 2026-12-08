
"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "@/lib/supabase";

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
  "w-full rounded-lg border border-border-main bg-background px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-champagne focus:ring-1 focus:ring-champagne";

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
  city,
}: Props) {

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [visitDate, setVisitDate] = useState("");
  const [visitTime, setVisitTime] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const submittingRef = useRef(false);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    if (submittingRef.current || success) return;

    setError("");

    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError("Please enter a valid mobile number.");
      return;
    }

    if (
      !visitDate ||
      visitDate < getToday()
    ) {
      setError("Please select a valid visit date.");
      return;
    }

    if (!timeSlots.includes(visitTime)) {
      setError("Please select a preferred time.");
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
        .from("site_visit_requests")
        .insert({
          property_id: propertyId,
          property_name: propertyName,
          city: city || null,
          full_name: name.trim(),
          phone,
          email: email.trim() || null,
          visit_date: visitDate,
          visit_time: visitTime,
          message: message.trim() || null,
          consent: true,
        });

      if (insertError) throw insertError;

      setSuccess(true);

    } catch (err) {

      console.error("Site visit request failed:", err);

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
      className="scroll-mt-32 overflow-hidden rounded-2xl border border-border-main bg-card"
    >

      <div className="bg-[#141613] p-7 text-white sm:p-9">

        <p className="mb-3 text-xs uppercase tracking-[0.25em] text-[#D4B47C]">
          Experience It Yourself
        </p>

        <h2 className="mb-4 font-serif text-3xl sm:text-4xl">
          Book a Site Visit
        </h2>

        <p className="text-sm leading-relaxed text-white/70">
          Schedule a personalised visit to {propertyName}
          with our real estate specialists.
        </p>

      </div>

      <div className="p-6 sm:p-9">

        {success ? (

          <div className="py-10 text-center">

            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green-500/10 text-3xl text-green-600">
              ✓
            </div>

            <h3 className="mb-4 font-serif text-3xl">
              Request Received!
            </h3>

            <p className="mx-auto max-w-md text-sm leading-relaxed text-muted">
              Our team will contact you to confirm
              your preferred site visit date and time.
            </p>

          </div>

        ) : (

          <form
            onSubmit={handleSubmit}
            className="space-y-5"
          >

            <div className="grid gap-5 sm:grid-cols-2">

              <label className="block">

                <span className="mb-2 block text-xs font-medium">
                  Full Name *
                </span>

                <input
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  required
                  maxLength={100}
                  className={inputClass}
                />

              </label>

              <label className="block">

                <span className="mb-2 block text-xs font-medium">
                  Mobile Number (+91) *
                </span>

                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  value={phone}
                  onChange={(e) =>
                    setPhone(
                      e.target.value
                        .replace(/\D/g, "")
                        .slice(0, 10)
                    )
                  }
                  pattern="[6-9][0-9]{9}"
                  placeholder="10-digit mobile number"
                  required
                  className={inputClass}
                />

              </label>

            </div>

            <label className="block">

              <span className="mb-2 block text-xs font-medium">
                Email Address (Optional)
              </span>

              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                maxLength={254}
                className={inputClass}
              />

            </label>

            <div className="grid gap-5 sm:grid-cols-2">

              <label className="block">

                <span className="mb-2 block text-xs font-medium">
                  Preferred Date *
                </span>

                <input
                  type="date"
                  min={getToday()}
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  required
                  className={inputClass}
                />

              </label>

              <label className="block">

                <span className="mb-2 block text-xs font-medium">
                  Preferred Time (IST) *
                </span>

                <select
                  value={visitTime}
                  onChange={(e) => setVisitTime(e.target.value)}
                  required
                  className={inputClass}
                >

                  <option value="">Select time slot</option>

                  {timeSlots.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}

                </select>

              </label>

            </div>

            <label className="block">

              <span className="mb-2 block text-xs font-medium">
                Additional Requirements
              </span>

              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={1000}
                placeholder="Tell us about your requirements..."
                className={`${inputClass} resize-y`}
              />

            </label>

            <label className="flex items-start gap-3">

              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                required
                className="mt-1 h-4 w-4 shrink-0 accent-[#A88A58]"
              />

              <span className="text-xs leading-relaxed text-muted">
                I agree to be contacted by RAON ESTATE
                regarding my property site visit request.
              </span>

            </label>

            {error && (

              <p
                role="alert"
                className="rounded-lg bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300"
              >
                {error}
              </p>

            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-champagne px-6 py-4 text-sm font-semibold text-charcoal transition-colors hover:bg-champagne-light disabled:opacity-50"
            >
              {loading
                ? "Submitting Request..."
                : "Request Site Visit →"}
            </button>

            <p className="text-center text-xs text-muted">
              All visits are subject to confirmation
              by our team.
            </p>

          </form>

        )}

      </div>

    </section>
  );
}
