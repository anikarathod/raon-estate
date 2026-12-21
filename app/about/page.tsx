import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Footer from "@/components/Footer";
import BrandQuote from "@/components/BrandQuote";
import AnimatedStatNumber from "@/components/AnimatedStatNumber";
import AboutValues from "@/components/AboutValues";
import { supabase } from "@/lib/supabase";
import styles from "./about.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Us | RAON ESTATE",
  description:
    "Meet the people behind RAON ESTATE, your real estate advisory partner for premium properties across Hyderabad, Goa and Bangalore.",
};

const leaders = [
  {
    name: "Ravi Mishra",
    role: "Managing Director & CEO",
    image: "/about/ravi-mishra.webp",
    position: "object-[center_24%]",
  },
  {
    name: "Kiran Gupta",
    role: "General Manager",
    image: "/about/kiran-gupta.webp",
    position: "object-[center_30%]",
  },
];

const advantages = [
  {
    title: "Curated Properties",
    description: "A considered selection of apartments, villas and residential plots.",
    icon: "building",
  },
  {
    title: "Transparent Guidance",
    description: "Clear communication to help you compare projects and make informed decisions.",
    icon: "shield",
  },
  {
    title: "Personalised Assistance",
    description: "From shortlisting to site visits, we focus on what matters to you.",
    icon: "people",
  },
] as const;

const locations = [
  { name: "Hyderabad", value: "Hyderabad", image: "/locations/hyderabad.webp" },
  { name: "Goa", value: "Goa", image: "/locations/goa.webp" },
  { name: "Bangalore", value: "Bengaluru", image: "/locations/bangalore.webp" },
];

function FeatureIcon({ name }: { name: (typeof advantages)[number]["icon"] }) {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {name === "building" ? (
        <><rect x="4" y="3" width="16" height="18" rx="1" /><path d="M9 21v-4h6v4M8 7h2M14 7h2M8 11h2M14 11h2" /></>
      ) : name === "shield" ? (
        <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>
      ) : (
        <><circle cx="9" cy="7" r="4" /><path d="M2 21v-2a7 7 0 0 1 14 0v2M17 4a4 4 0 0 1 0 8M22 21v-2a7 7 0 0 0-4-6" /></>
      )}
    </svg>
  );
}

function BrandDivider() {
  return (
    <div className="mx-auto mt-5 flex h-1 w-16 overflow-hidden rounded-full" aria-hidden="true">
      <span className="w-1/4 bg-[#FF0808]" />
      <span className="w-1/2 bg-[#12B51C]" />
      <span className="w-1/4 bg-[#F2D927]" />
    </div>
  );
}

async function getAboutCounts() {
  const [properties, builders] = await Promise.allSettled([
    supabase.from("properties").select("id", { count: "exact", head: true }).eq("listing_type", "buy"),
    supabase.from("builders").select("id", { count: "exact", head: true }).eq("is_active", true),
  ]);

  return {
    properties: properties.status === "fulfilled" && !properties.value.error ? properties.value.count : null,
    builders: builders.status === "fulfilled" && !builders.value.error ? builders.value.count : null,
  };
}

export default async function AboutPage() {
  const counts = await getAboutCounts();

  return (
    <main className="min-h-screen bg-background font-sans text-foreground">
      {/* Compact corporate hero — no background photo. */}
      <section className={`${styles.hero} relative isolate overflow-hidden bg-[#1D1945] px-5 pb-24 pt-9 text-white sm:px-8 sm:pb-28 sm:pt-12 lg:pb-32 lg:pt-14`}>
        <div className="relative z-10 mx-auto max-w-6xl">
          <nav aria-label="Breadcrumb" className="mb-7 flex items-center justify-center gap-2 text-xs text-white/75 sm:text-sm lg:justify-start">
            <Link href="/" className="transition-colors hover:text-white">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-brand-yellow">About Us</span>
          </nav>

          <div className={`${styles.heroContent} mx-auto max-w-3xl text-center lg:mx-0 lg:text-left`}>
            <h1 className="font-serif text-[clamp(2.25rem,5.4vw,4.5rem)] leading-[1.08] tracking-tight text-white">
              Building Trust.
              <span className="mt-2 block italic text-brand-yellow">Delivering Dreams.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base lg:mx-0 lg:text-lg">
              Premium real estate advisory across Hyderabad, Goa and Bangalore.
            </p>
            <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-yellow sm:text-xs">
              A Dream Home With Us For You.
            </p>
          </div>
        </div>
      </section>

      {/* Animated achievements — separate raised panel using the original brand palette. */}
      <section aria-label="RAON ESTATE achievements" className="relative z-10 -mt-14 px-4 pb-10 sm:px-8 sm:pb-12">
        <div className={`${styles.statsPanel} mx-auto grid max-w-5xl grid-cols-3 gap-2 text-center sm:gap-5`}>
          {[
            { value: 1000, finalLabel: "1K+", label: "Happy Customers", fallback: "", icon: "people" as const },
            { value: counts.properties, label: counts.properties === null ? "Property Portfolio" : "Property Listings", fallback: "Premium", icon: "building" as const },
            { value: counts.builders, label: counts.builders === null ? "Client Experience" : "Active Builders", fallback: "Personalised", icon: "shield" as const },
          ].map((stat) => (
            <div key={stat.label} className={`${styles.stat} min-w-0 rounded-xl border border-border-main bg-card px-1.5 py-4 sm:rounded-2xl sm:px-5 sm:py-6 lg:py-8`}>
              <div className="mx-auto mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-brand-green-dark/10 text-brand-green-dark sm:h-12 sm:w-12"><FeatureIcon name={stat.icon} /></div>
              <p className={stat.value === null
                ? "mb-2 break-words font-serif text-base leading-tight text-brand-navy sm:text-2xl"
                : `${styles.statNumber} mb-2 font-serif leading-none text-brand-navy`}>
                {stat.value === null ? stat.fallback : <AnimatedStatNumber value={stat.value} finalLabel={stat.finalLabel} />}
              </p>
              <p className="mx-auto max-w-[10rem] text-[10px] font-semibold leading-snug text-muted sm:text-sm">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Leadership */}
      <section className="border-b border-border-main bg-background px-5 pb-14 pt-2 sm:px-8 sm:pb-20 sm:pt-4">
        <div className="mx-auto max-w-4xl">
          <div className={`${styles.reveal} mb-9 text-center`}>
            <h2 className="font-serif text-3xl text-brand-navy sm:text-4xl">Our Leadership</h2>
            <BrandDivider />
          </div>
          <div className="mx-auto grid max-w-3xl gap-6 sm:grid-cols-2 sm:gap-8">
            {leaders.map((leader) => (
              <article key={leader.name} className={`${styles.reveal} group mx-auto w-full max-w-[290px] overflow-hidden rounded-2xl border border-[#D6C98F] bg-[#1D1945] p-1 text-center`}>
                <div className="relative aspect-square overflow-hidden rounded-t-xl bg-[#141414]">
                  <Image
                    src={leader.image}
                    alt={leader.name}
                    fill
                    unoptimized
                    sizes="(min-width: 640px) 290px, 90vw"
                    className={`object-cover ${leader.position} motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.025]`}
                  />
                </div>
                <div className="px-3 py-5 text-white sm:py-6">
                  <h3 className="font-serif text-2xl sm:text-3xl">{leader.name}</h3>
                  <p className="mt-2 text-sm font-medium text-brand-yellow">{leader.role}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Brand purpose and three concise service strengths */}
      <section className="px-5 py-14 sm:px-8 sm:py-20">
        <div className={`${styles.reveal} mx-auto max-w-6xl`}>
          <AboutValues />
          <h2 className="mt-12 text-center font-serif text-2xl text-brand-navy sm:text-3xl">Why Choose RAON ESTATE?</h2>
          <div className="mt-8 grid gap-6 text-center sm:grid-cols-3 sm:gap-5">
            {advantages.map((advantage) => (
              <div key={advantage.title} className="px-4 py-2">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-border-main text-brand-green-dark">
                  <FeatureIcon name={advantage.icon} />
                </div>
                <h3 className="mb-2 font-serif text-xl text-brand-navy">{advantage.title}</h3>
                <p className="mx-auto max-w-xs text-sm leading-relaxed text-muted">{advantage.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Existing local city images and filtered property links */}
      <section className="border-t border-border-main bg-cream-dark px-5 py-14 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <div className={`${styles.reveal} mb-9 text-center`}>
            <h2 className="font-serif text-3xl text-brand-navy sm:text-4xl">Our Presence</h2>
            <BrandDivider />
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted">Discover our property portfolio across three markets, including our expansion into Goa.</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            {locations.map((location) => (
              <Link
                key={location.name}
                href={`/properties?city=${encodeURIComponent(location.value)}`}
                className={`${styles.reveal} group relative isolate flex aspect-[5/4] items-end overflow-hidden rounded-xl bg-[#1D1945] p-5 text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-green-dark`}
              >
                <Image
                  src={location.image}
                  alt=""
                  fill
                  unoptimized
                  sizes="(min-width: 640px) 33vw, 100vw"
                  className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" aria-hidden="true" />
                <div className="relative flex w-full items-end justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-2xl sm:text-3xl">{location.name}</h3>
                    <p className="mt-2 text-xs font-medium text-brand-yellow">Explore Properties</p>
                  </div>
                  <span className="text-2xl" aria-hidden="true">→</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Contact: no additional image or developer logo marquee */}
      <section className="bg-[#1D1945] px-5 py-14 text-center text-white sm:px-8 sm:py-20">
        <div className={`${styles.reveal} mx-auto max-w-3xl`}>
          <h2 className="font-serif text-3xl leading-tight sm:text-4xl lg:text-5xl">Every Dream Deserves an Address.</h2>
          <p className="mt-4 text-base text-white/75 sm:text-lg">Let RAON ESTATE help you find yours.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/properties" className="inline-flex min-h-12 items-center justify-center rounded-lg bg-brand-green-dark px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-green">
              Explore Properties <span className="ml-2" aria-hidden="true">→</span>
            </Link>
            <a href="https://wa.me/916305370324?text=Hello%20RAON%20ESTATE%2C%20I%20would%20like%20to%20explore%20properties."
              target="_blank" rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center rounded-lg border border-white/60 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-brand-navy">
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </section>

      <BrandQuote />
      <Footer />
    </main>
  );
}
