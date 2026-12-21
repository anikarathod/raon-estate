import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Footer from "@/components/Footer";
import AnimatedStatNumber from "@/components/AnimatedStatNumber";
import AboutValues from "@/components/AboutValues";
import { supabase } from "@/lib/supabase";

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
      {/* Contained background: no absolute-positioned Next Image can escape the hero. */}
      <section
        className="relative isolate overflow-hidden bg-[#1D1945] text-white"
        style={{
          position: "relative",
          isolation: "isolate",
          overflow: "hidden",
          backgroundColor: "#1D1945",
          backgroundImage:
            "linear-gradient(90deg, #1D1945 0%, rgba(29,25,69,.97) 24%, rgba(29,25,69,.85) 47%, rgba(29,25,69,.38) 100%), linear-gradient(0deg, rgba(29,25,69,.78), transparent 58%), url('/about/architecture-hero.webp')",
          backgroundSize: "cover",
          backgroundPosition: "center, center, right center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div className="relative mx-auto max-w-7xl px-5 pb-24 pt-10 text-center sm:px-8 sm:pb-28 sm:pt-14 lg:pb-32 lg:pt-16 lg:text-left">
          <nav aria-label="Breadcrumb" className="mb-7 flex items-center justify-center gap-2 text-sm text-white/80 lg:justify-start">
            <Link href="/" className="hover:text-white">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-[#F2D927]">About Us</span>
          </nav>
          <div className="mx-auto max-w-4xl lg:mx-0">
            <h1
              className="font-serif font-normal tracking-tight text-white"
              style={{ fontSize: "clamp(2.35rem, 5vw, 4.8rem)", lineHeight: 1.12, color: "#FFFFFF" }}
            >
              Building Trust.
              <span
                className="mt-2 block font-serif italic text-[#F2D927]"
                style={{ fontSize: "inherit", lineHeight: "inherit", color: "#F2D927", display: "block" }}
              >
                Delivering Dreams.
              </span>
            </h1>
            <p
              className="mx-auto mt-5 max-w-xl text-white/90 lg:mx-0"
              style={{ fontSize: "clamp(1rem, 1.5vw, 1.2rem)", lineHeight: 1.65 }}
            >
              Premium real estate advisory across Hyderabad, Goa and Bangalore.
            </p>
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F2D927]">
              A DREAM HOME WITH US FOR YOU.
            </p>
          </div>
        </div>
      </section>

      {/* Only the statistics overlap the hero; the leadership stays in normal flow. */}
      <section aria-label="RAON ESTATE achievements" className="relative z-10 -mt-12 px-3 pb-10 sm:-mt-16 sm:px-8 sm:pb-12">
        <div className="mx-auto grid max-w-5xl grid-cols-3 gap-2 text-center sm:gap-5">
          {[
            { value: 1000, finalLabel: "1K+", label: "Happy Customers", icon: "people" as const },
            { value: counts.properties, label: "Property Listings", icon: "building" as const },
            { value: counts.builders, label: "Active Builders", icon: "shield" as const },
          ].map((stat) => (
            <div key={stat.label} className="min-w-0 rounded-xl border border-[#E6E0D4] bg-white px-1.5 py-4 text-[#1D1945] shadow-sm motion-safe:transition-transform motion-safe:duration-300 motion-safe:hover:-translate-y-1 sm:rounded-2xl sm:px-5 sm:py-6">
              <div className="mx-auto mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#EAF5EC] text-[#087D23] sm:h-11 sm:w-11"><FeatureIcon name={stat.icon} /></div>
              <div
                className="font-serif leading-none text-[#1D1945] [&_span]:[font-size:inherit] [&_span]:[line-height:inherit]"
                style={{ fontSize: "clamp(1.85rem, 4.3vw, 3.75rem)", lineHeight: 1.05, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.035em" }}
              >
                {stat.value === null ? (
                  <span aria-label="Currently unavailable">—</span>
                ) : (
                  <AnimatedStatNumber value={stat.value} finalLabel={stat.finalLabel} />
                )}
              </div>
              <p className="mt-2 text-[10px] font-semibold leading-snug text-[#596174] sm:text-sm">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Leadership */}
      <section className="relative border-b border-border-main bg-background px-5 pb-12 pt-4 sm:px-8 sm:pb-16 sm:pt-6">
        <div className="mx-auto max-w-4xl">
          <div className="mb-7 text-center">
            <h2 className="font-serif text-3xl text-brand-navy sm:text-4xl">Our Leadership</h2>
            <BrandDivider />
          </div>
          <div className="mx-auto grid max-w-3xl gap-6 sm:grid-cols-2 sm:gap-8">
            {leaders.map((leader) => (
              <article key={leader.name} className={`group mx-auto w-full max-w-[290px] overflow-hidden rounded-2xl border border-[#D6C98F] bg-[#1D1945] p-1 text-center`}>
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
      <section className="px-5 py-12 sm:px-8 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <AboutValues />
          <h2 className="mt-10 text-center font-serif text-2xl text-brand-navy sm:text-3xl">Why Choose RAON ESTATE?</h2>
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

      {/* Contact: no additional image or developer logo marquee */}
      <section className="bg-[#1D1945] px-5 py-14 text-center text-white sm:px-8 sm:py-20">
        <div className="mx-auto max-w-3xl">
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

      <Footer />
    </main>
  );
}
