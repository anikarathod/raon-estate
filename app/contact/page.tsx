"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CheckCircle2, ChevronRight, Mail, MapPin, MessageCircle, Phone, Send } from "lucide-react";
import InternationalPhoneInput from "@/components/InternationalPhoneInput";
import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/max";

const CITIES = ["Goa", "Hyderabad", "Bangalore"];
const TYPES = ["Residential (Any)", "Apartment", "Luxury Villa", "Independent House", "Penthouse", "Residential Plot", "Commercial (Any)", "Office Space", "Retail / Showroom", "New Project", "Other"];
const BUDGETS = ["Below ₹50 Lakhs", "₹50 Lakhs – ₹1 Cr", "₹1 Cr – ₹2 Cr", "₹2 Cr – ₹5 Cr", "₹5 Cr – ₹10 Cr", "Above ₹10 Cr", "Flexible budget"];

const inputClass = "block min-h-11 w-full min-w-0 rounded-lg border border-border-main bg-background px-3 py-2.5 text-base text-foreground outline-none transition-colors focus:border-champagne focus:ring-1 focus:ring-champagne sm:text-sm";
const labelClass = "mb-1.5 block text-sm font-medium text-foreground/80";
const directButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-yellow";

export default function ContactPage() {
  const submittingRef = useRef(false);
  const [country, setCountry] = useState<CountryCode>("IN");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [budget, setBudget] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const preferences = [
    city && `Preferred city: ${city}`,
    propertyType && `Property type: ${propertyType}`,
    budget && `Budget: ${budget}`,
  ].filter(Boolean).join("\n");

  const whatsappHref = "https://wa.me/916305370324?text=" + encodeURIComponent(
    ["Hi RAON ESTATE, I would like to enquire about properties for sale.", preferences].filter(Boolean).join("\n\n")
  );

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submittingRef.current || success) return;

    const fields = new FormData(e.currentTarget);
    const name = String(fields.get("name") ?? "").trim();
    const email = String(fields.get("email") ?? "").trim();
    const notes = String(fields.get("message") ?? "").trim();

    setError(null);
    if (name.length < 2 || !phone.trim() || !CITIES.includes(city)) {
      setError("Please enter your name, phone number and preferred city.");
      return;
    }

    const parsedPhone = parsePhoneNumberFromString(phone.trim(), {
      defaultCountry: country,
      extract: false,
    });
    if (!parsedPhone?.isValid() || parsedPhone.country !== country || parsedPhone.ext) {
      setError("Please enter a valid phone number for your selected country.");
      return;
    }

    // Retain the existing API fields. Preferences travel in the message
    // so the existing enquiry record does not need new database columns.
    const message = [
      preferences,
      notes && `Additional requirements: ${notes}`,
    ].filter(Boolean).join("\n\n");

    submittingRef.current = true;
    setLoading(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone: parsedPhone.number, message }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.success !== true) {
        setError(typeof result?.error === "string" ? result.error : "Unable to send your enquiry. Please try again or contact us directly.");
        return;
      }
      setSuccess(true);
    } catch {
      setError("Something went wrong. Please try again or contact us directly.");
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  }

  function resetForm() {
    setSuccess(false);
    setError(null);
    setCountry("IN");
    setPhone("");
    setCity("");
    setPropertyType("");
    setBudget("");
  }

  return (
    <main className="min-w-0 bg-background px-4 pb-20 pt-4 font-sans text-foreground sm:px-6 sm:pb-16 sm:pt-7">
      <div className="mx-auto max-w-6xl">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-foreground/60 sm:text-sm">
          <Link href="/" className="hover:text-champagne">Home</Link>
          <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
          <span aria-current="page" className="text-foreground">Contact</span>
        </nav>

        <header className="mb-5 mt-5 text-center sm:mb-7 sm:mt-6">
          <h1 className="font-serif text-3xl leading-tight sm:text-5xl">Let&apos;s Talk Real Estate.</h1>
          <div className="mx-auto my-3 h-px w-12 bg-champagne" />
          <p className="text-sm leading-relaxed text-foreground/70 sm:text-base">
            Your next property starts with a conversation.
          </p>
        </header>

        <div className="grid min-w-0 overflow-hidden rounded-2xl border border-border-main bg-card shadow-lg lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
          <section aria-label="Contact information" className="relative min-w-0 bg-charcoal p-5 text-white sm:p-6 lg:p-8">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              <Image
                src="/images/contact-background.png"
                alt=""
                fill
                sizes="(min-width: 1024px) 450px, 100vw"
                className="object-cover object-[center_65%]"
              />
              <div className="absolute inset-0" style={{ background: "linear-gradient(135deg, rgba(22,20,59,.90), rgba(22,20,59,.75) 50%, rgba(22,20,59,.60))" }} />
            </div>
            <div className="relative">
              <p className="mb-2 text-xs font-semibold tracking-[0.22em] text-brand-yellow">RAON ESTATE</p>
              <h2 className="font-serif text-2xl leading-snug lg:text-4xl">Your next chapter starts here.</h2>
              <p className="mt-2 text-sm leading-relaxed text-white/80 lg:mt-3">
                Speak with our team about property recommendations, pricing, availability and site visits.
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2 lg:mt-6">
                <a href="tel:+916305370324" className={directButton + " bg-brand-yellow text-charcoal hover:bg-white"}>
                  <Phone aria-hidden="true" className="h-4 w-4 shrink-0" /> Call Now
                </a>
                <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className={directButton + " bg-[#25D366] text-[#102A19] hover:bg-[#20BA5A]"}>
                  <MessageCircle aria-hidden="true" className="h-4 w-4 shrink-0" /> WhatsApp
                </a>
              </div>

              <div className="mt-4 grid gap-3 border-t border-white/15 pt-4 lg:mt-6 lg:gap-5 lg:pt-6">
                <a href="tel:+916305370324" className="flex min-w-0 items-center gap-3 hover:text-brand-yellow">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/10 text-brand-yellow"><Phone className="h-4 w-4" aria-hidden="true" /></span>
                  <span className="min-w-0">
                    <span className="block text-xs text-white/70">Phone</span>
                    <span className="text-sm font-medium sm:text-base">+91 63053 70324</span>
                  </span>
                </a>
                <a href="mailto:raonestate@gmail.com" className="flex min-w-0 items-center gap-3 hover:text-brand-yellow">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/10 text-brand-yellow"><Mail className="h-4 w-4" aria-hidden="true" /></span>
                  <span className="min-w-0">
                    <span className="block text-xs text-white/70">Email</span>
                    <span className="text-sm font-medium [overflow-wrap:anywhere] sm:text-base">raonestate@gmail.com</span>
                  </span>
                </a>
              </div>

              <div className="mt-4 border-t border-white/15 pt-4 lg:mt-6 lg:pt-6">
                <h3 className="flex items-center gap-2 text-sm font-medium"><MapPin className="h-4 w-4 text-brand-yellow" aria-hidden="true" /> Areas we serve</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {CITIES.map((item) => (
                    <span key={item} className="rounded-md border border-white/20 px-3 py-1.5 text-xs text-white/90">{item}</span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section aria-label="Property enquiry form" className="min-w-0 p-5 sm:p-6 lg:p-8">
            {success ? (
              <div role="status" className="flex min-h-80 flex-col items-center justify-center gap-4 text-center">
                <CheckCircle2 aria-hidden="true" className="h-14 w-14 text-emerald-600 dark:text-emerald-400" />
                <h2 className="font-serif text-3xl">Enquiry received!</h2>
                <p className="max-w-sm text-sm leading-relaxed text-foreground/70">Thank you for contacting RAON ESTATE. Our team will get back to you.</p>
                <Link href="/properties" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-green-dark px-5 py-3 text-sm font-semibold text-white">
                  Explore Properties <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
                <button type="button" onClick={resetForm} className="text-sm font-medium underline underline-offset-4">Send another enquiry</button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} aria-busy={loading} className="space-y-4">
                <div>
                  <h2 className="font-serif text-2xl sm:text-3xl">Send an Enquiry</h2>
                  <p className="mt-1 text-sm text-foreground/70">Tell us what you&apos;re looking for.</p>
                </div>

                {error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">{error}</p>}

                <fieldset disabled={loading} className="min-w-0 space-y-3.5">
                  <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                    <div className="min-w-0">
                      <label htmlFor="name" className={labelClass}>Full Name *</label>
                      <input id="name" name="name" autoComplete="name" required minLength={2} maxLength={120} placeholder="Your name" className={inputClass} />
                    </div>
                    <div className="min-w-0">
                      <label htmlFor="phone" className={labelClass}>Phone Number *</label>
                      <InternationalPhoneInput id="phone" country={country} onCountryChange={setCountry} value={phone} onChange={setPhone} disabled={loading} />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="city" className={labelClass}>Preferred City *</label>
                    <select id="city" name="city" value={city} onChange={(e) => setCity(e.target.value)} required className={inputClass}>
                      <option value="">Select your city</option>
                      {CITIES.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </div>

                  <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="type" className={labelClass}>Property Type</label>
                      <select id="type" name="propertyType" value={propertyType} onChange={(e) => setPropertyType(e.target.value)} className={inputClass}>
                        <option value="">Any property type</option>
                        {TYPES.map((item) => <option key={item} value={item}>{item}</option>)}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="budget" className={labelClass}>Budget</label>
                      <select id="budget" name="budget" value={budget} onChange={(e) => setBudget(e.target.value)} className={inputClass}>
                        <option value="">Select budget (optional)</option>
                        {BUDGETS.map((item) => <option key={item} value={item}>{item}</option>)}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="email" className={labelClass}>Email <span className="font-normal text-foreground/60">(optional)</span></label>
                    <input id="email" name="email" type="email" autoComplete="email" maxLength={254} placeholder="Your email address" className={inputClass} />
                  </div>

                  <div>
                    <label htmlFor="message" className={labelClass}>Additional Requirements <span className="font-normal text-foreground/60">(optional)</span></label>
                    <textarea id="message" name="message" rows={2} maxLength={1750} placeholder="BHK, preferred area, site visit or anything else…" className={inputClass + " resize-y"} />
                  </div>
                </fieldset>

                <button type="submit" disabled={loading} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand-green-dark px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-charcoal disabled:cursor-not-allowed disabled:opacity-60">
                  {loading ? <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent motion-reduce:animate-none" /> : <Send aria-hidden="true" className="h-4 w-4" />}
                  {loading ? "Sending Enquiry…" : "Send Enquiry"}
                </button>
                <p className="text-center text-xs leading-relaxed text-foreground/60">Your details will be used to respond to your enquiry. * Required fields.</p>
              </form>
            )}
          </section>
        </div>

        <section className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-main bg-card px-4 py-3 sm:mt-6 sm:px-5">
          <p className="text-sm font-medium">Still exploring your options?</p>
          <Link href="/properties" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold transition-colors hover:text-champagne">
            Explore Properties <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      </div>
    </main>
  );
}
