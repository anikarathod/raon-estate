import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Footer from "@/components/Footer";
import BrandQuote from "@/components/BrandQuote";
import AnimatedStatNumber from "@/components/AnimatedStatNumber";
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
      {/* Hero: lightweight corporate background, no external image. */}
      <section className={`${styles.hero} relative isolate overflow-hidden bg-[#1D1945] px-5 py-16 text-center text-white sm:px-8 sm:py-20 lg:py-24`}>
        <div className="relative mx-auto max-w-4xl">
          <nav aria-label="Breadcrumb" className="mb-8 flex items-center justify-center gap-3 text-sm text-white/70">
            <Link href="/" className="hover:text-white">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-brand-yellow">About Us</span>
          </nav>
          <div className={styles.heroContent}>
            <h1 className="font-serif text-4xl leading-[1.12] sm:text-5xl lg:text-6xl">
              Building Trust.
              <span className="mt-2 block">Delivering Dreams.</span>
            </h1>
            <div className="mx-auto my-6 h-px w-16 bg-brand-yellow" aria-hidden="true" />
            <p className="mx-auto max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
              Helping you find exceptional homes across Hyderabad, Goa and Bangalore.
            </p>
            <p className="mt-6 text-[10px] font-medium uppercase tracking-[0.24em] text-brand-yellow sm:text-xs">
              A Dream Home With Us For You.
            </p>
          </div>
        </div>
      </section>

      {/* Animated achievements: retain live Supabase counts. */}
      <section aria-label="RAON ESTATE achievements" className="border-y border-white/10 bg-[#1D1945] px-4 py-8 text-[#F5F3EE] sm:py-10">
        <div className="mx-auto grid max-w-5xl grid-cols-3 divide-x divide-white/10 text-center">
          {[
            { value: 1000, finalLabel: "1K+", label: "Happy Customers", fallback: "" },
            { value: counts.properties, label: counts.properties === null ? "Property Portfolio" : "Property Listings", fallback: "Premium" },
            { value: counts.builders, label: counts.builders === null ? "Client Experience" : "Active Builders", fallback: "Personalised" },
          ].map((stat) => (
            <div key={stat.label} className="min-w-0 px-2">
              <p className="mb-2 break-words font-serif text-2xl text-brand-yellow sm:text-4xl lg:text-5xl">
                {stat.value === null ? stat.fallback : <AnimatedStatNumber value={stat.value} finalLabel={stat.finalLabel} />}
              </p>
              <p className="text-[9px] font-medium uppercase tracking-wider text-white/75 sm:text-xs">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Introduction */}
      <section className="px-5 py-14 sm:px-8 sm:py-20">
        <div className={`${styles.reveal} mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-2 lg:gap-16`}>
          <div className="relative aspect-[5/4] overflow-hidden rounded-2xl bg-card">
            <Image
              src="https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=80"
              alt="Contemporary residential interior"
              fill
              unoptimized
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-brand-green-dark">Who We Are</p>
            <h2 className="font-serif text-3xl leading-tight text-brand-navy sm:text-4xl lg:text-5xl">Your Trusted Real Estate Partner.</h2>
            <div className="my-5 h-px w-12 bg-brand-green-dark" aria-hidden="true" />
            <p className="leading-relaxed text-muted sm:text-lg">
              RAON ESTATE is a real estate advisory firm helping individuals and families discover homes that suit their lifestyle, aspirations and requirements.
            </p>
            <p className="mt-4 leading-relaxed text-muted">
              Across Hyderabad, Goa and Bangalore, we offer personalised guidance for premium apartments, luxury villas and residential plots.
            </p>
            <Link href="/properties" className="mt-6 inline-flex min-h-11 items-center gap-2 font-semibold text-brand-green-dark underline-offset-4 hover:underline">
              Discover Our Properties <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Leadership */}
      <section className="border-y border-border-main bg-cream-dark px-5 py-14 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-4xl">
          <div className={`${styles.reveal} mb-9 text-center`}>
            <h2 className="font-serif text-3xl text-brand-navy sm:text-4xl">Our Leadership</h2>
            <BrandDivider />
          </div>
          <div className="mx-auto grid max-w-3xl gap-9 sm:grid-cols-2 sm:gap-12">
            {leaders.map((leader) => (
              <article key={leader.name} className={`${styles.reveal} group mx-auto w-full max-w-[340px] text-center`}>
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#141414]">
                  <Image
                    src={leader.image}
                    alt={leader.name}
                    fill
                    unoptimized
                    sizes="(min-width: 640px) 340px, 90vw"
                    className={`object-cover ${leader.position} motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.025]`}
                  />
                </div>
                <h3 className="mt-5 font-serif text-2xl text-brand-navy sm:text-3xl">{leader.name}</h3>
                <p className="mt-2 text-sm font-medium text-brand-green-dark">{leader.role}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Three concise strengths */}
      <section className="px-5 py-14 sm:px-8 sm:py-20">
        <div className={`${styles.reveal} mx-auto max-w-6xl`}>
          <div className="mb-10 text-center">
            <h2 className="font-serif text-3xl text-brand-navy sm:text-4xl">Why Choose RAON ESTATE?</h2>
            <BrandDivider />
          </div>
          <div className="grid gap-8 text-center sm:grid-cols-3 sm:gap-5">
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
