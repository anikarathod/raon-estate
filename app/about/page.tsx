import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Footer from "@/components/Footer";
import BrandQuote from "@/components/BrandQuote";
import AnimatedStatNumber from "@/components/AnimatedStatNumber";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Us | RAON ESTATE",
  description:
    "Discover RAON ESTATE, your trusted real estate partner for premium properties across Hyderabad, Goa and Bangalore.",
};

// ========================================
// WHY CHOOSE US
// ========================================

const advantages = [
  {
    number: "01",
    title: "Premium Property Portfolio",
    description:
      "Discover carefully selected apartments, luxury villas, residential plots and premium developments.",
    icon: "building",
  },
  {
    number: "02",
    title: "Transparency & Integrity",
    description:
      "We believe in clear communication, informed decisions and honest property guidance.",
    icon: "shield",
  },
  {
    number: "03",
    title: "Personalised Guidance",
    description:
      "Every client has unique requirements. We help you discover properties that suit your lifestyle and budget.",
    icon: "people",
  },
  {
    number: "04",
    title: "Local Market Knowledge",
    description:
      "Explore property opportunities across Hyderabad, Goa and Bangalore with location-focused guidance.",
    icon: "location",
  },
  {
    number: "05",
    title: "Developer Network",
    description:
      "Explore residential developments from established builders and discover suitable upcoming projects.",
    icon: "network",
  },
  {
    number: "06",
    title: "Dedicated Assistance",
    description:
      "From your first enquiry to your purchase decision, we help you navigate every important step.",
    icon: "support",
  },
];

// ========================================
// OUR SERVICES
// ========================================

const services = [
  {
    number: "01",
    title: "Property Buying",
    description:
      "Find a home that complements your lifestyle, preferences and financial requirements.",
    image:
      "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1000&q=85",
    href: "/properties",
    label: "Explore Properties",
  },
  {
    number: "02",
    title: "Property Selling",
    description:
      "Connect with our team to discuss positioning and marketing your property to prospective buyers.",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=85",
    href: "/contact",
    label: "Sell Your Property",
  },
  {
    number: "03",
    title: "Real Estate Advisory",
    description:
      "Understand locations, project options, pricing and property opportunities before making your decision.",
    image:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1000&q=85",
    href: "/contact",
    label: "Speak to Our Team",
  },
];

// ========================================
// OUR LOCATIONS
// ========================================

const locations = [
  {
    name: "Hyderabad",
    value: "Hyderabad",
    subtitle: "The City of Opportunities",
    description:
      "Explore premium residences, modern developments and emerging residential destinations.",
    image:
      "/locations/hyderabad.webp",
  },
  {
    name: "Goa",
    value: "Goa",
    subtitle: "A Lifestyle Beyond Ordinary",
    description:
      "Discover tropical villas, beautiful apartments and exceptional coastal living.",
    image:
      "/locations/goa.webp",
  },
  {
    name: "Bangalore",
    value: "Bengaluru",
    subtitle: "Where Modern Living Meets Growth",
    description:
      "Find contemporary residences and premium developments in a dynamic urban environment.",
    image:
      "/locations/bangalore.webp",
  },
];

// ========================================
// BUYING JOURNEY
// ========================================

const journey = [
  {
    number: "01",
    title: "Understand",
    description:
      "Tell us about your preferred location, budget and property requirements.",
  },
  {
    number: "02",
    title: "Discover",
    description:
      "Explore suitable properties and compare available project options.",
  },
  {
    number: "03",
    title: "Experience",
    description:
      "Arrange site visits and gain a better understanding of your shortlisted properties.",
  },
  {
    number: "04",
    title: "Decide",
    description:
      "Receive guidance throughout your property selection and purchase process.",
  },
];

// ========================================
// REUSABLE ICON COMPONENT
// ========================================

function FeatureIcon({ name }: { name: string }) {
  const icons: Record<string, React.ReactNode> = {
    building: (
      <>
        <rect x="4" y="3" width="16" height="18" rx="1" />
        <path d="M9 21v-4h6v4M8 7h2M14 7h2M8 11h2M14 11h2" />
      </>
    ),

    shield: (
      <>
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),

    people: (
      <>
        <circle cx="9" cy="7" r="4" />
        <path d="M2 21v-2a7 7 0 0 1 14 0v2M17 4a4 4 0 0 1 0 8M22 21v-2a7 7 0 0 0-4-6" />
      </>
    ),

    location: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="3" />
      </>
    ),

    network: (
      <>
        <rect x="9" y="2" width="6" height="6" rx="1" />
        <rect x="2" y="16" width="6" height="6" rx="1" />
        <rect x="16" y="16" width="6" height="6" rx="1" />
        <path d="M12 8v4M5 16v-4h14v4" />
      </>
    ),

    support: (
      <>
        <path d="M3 14v-3a9 9 0 0 1 18 0v3" />
        <rect x="3" y="12" width="4" height="7" rx="2" />
        <rect x="17" y="12" width="4" height="7" rx="2" />
        <path d="M17 19c0 2-2 3-5 3" />
      </>
    ),

    target: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" />
      </>
    ),

    eye: (
      <>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),

    arrow: (
      <>
        <path d="M4 12h16" />
        <path d="m13 5 7 7-7 7" />
      </>
    ),

    phone: (
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.6A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.7 3.2a2 2 0 0 1-.6 2l-1.3 1.3a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2-.6l3.2.7a2 2 0 0 1 1.6 1.9Z" />
    ),

    message: (
      <path d="M21 11.5a9 9 0 0 1-9 9 9 9 0 0 1-4-.9L3 21l1.4-5a9 9 0 0 1-.9-4 9 9 0 0 1 9-9 9 9 0 0 1 8.5 8.5Z" />
    ),
  };

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
      aria-hidden="true"
    >
      {icons[name] ?? icons.building}
    </svg>
  );
}

// ========================================
// SECTION HEADING
// ========================================

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="mx-auto mb-12 max-w-3xl text-center sm:mb-16">

      <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-champagne">
        {eyebrow}
      </p>

      <h2 className="font-serif text-3xl leading-tight text-foreground sm:text-4xl lg:text-5xl">
        {title}
      </h2>

      <div className="mx-auto my-6 h-px w-16 bg-champagne" />

      {description && (
        <p className="text-base leading-relaxed text-foreground/65 sm:text-lg">
          {description}
        </p>
      )}

    </div>
  );
}

// ========================================
// ABOUT US PAGE
// ========================================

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

      {/* ========================================
          1. HERO BANNER
      ======================================== */}

      <section className="relative isolate flex min-h-[520px] items-center justify-center overflow-hidden bg-charcoal px-5 py-24 text-center text-white sm:min-h-[620px] lg:min-h-[680px]">

        <Image
          src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=2200&q=90"
          alt="Contemporary luxury residential architecture"
          fill
          priority
          unoptimized
          sizes="100vw"
          className="object-cover"
        />

        <div className="absolute inset-0 bg-[#1D1945]/60" />

        <div className="absolute inset-0 bg-gradient-to-t from-[#1D1945]/80 via-transparent to-[#1D1945]/20" />

        <div className="relative z-10 mx-auto max-w-5xl">

          {/* BREADCRUMB */}

          <nav
            aria-label="Breadcrumb"
            className="mb-10 flex items-center justify-center gap-3 text-sm text-white/70"
          >
            <Link
              href="/"
              className="transition-colors hover:text-white"
            >
              Home
            </Link>

            <span>/</span>

            <span
              aria-current="page"
              className="text-brand-yellow"
            >
              About Us
            </span>
            
          </nav>

          <p className="mb-6 text-xs font-medium uppercase tracking-[0.35em] text-brand-yellow sm:text-sm">
            About RAON ESTATE
          </p>

          <h1 className="font-serif text-4xl leading-tight sm:text-6xl lg:text-7xl">
            Building Trust.

            <span className="mt-3 block">
              Delivering Dreams.
            </span>
          </h1>

          <div className="mx-auto my-8 h-px w-20 bg-brand-yellow" />

          <p className="mx-auto max-w-2xl text-base leading-relaxed text-white/85 sm:text-xl">
            Connecting exceptional properties with extraordinary
            aspirations across Hyderabad, Goa and Bangalore.
          </p>

          <p className="mt-8 text-xs uppercase tracking-[0.25em] text-brand-yellow sm:text-sm">
            A Dream Home With Us For You.
          </p>

        </div>

      </section>

      {/* ========================================
          2. BRAND INTRODUCTION
      ======================================== */}

      <section className="px-5 py-16 sm:px-8 lg:py-24">

        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2 lg:gap-20">

          {/* COMPANY IMAGE */}

          <div className="relative pb-6 pr-6">

            <div className="absolute bottom-0 right-0 h-[85%] w-[85%] border border-champagne/60" />

            <div className="relative h-[380px] overflow-hidden rounded-2xl sm:h-[480px] lg:h-[560px]">

              <Image
                src="https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=85"
                alt="Premium contemporary home interior"
                fill
                unoptimized
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />

            </div>

          </div>

          {/* COMPANY DESCRIPTION */}

          <div>

            <div className="mb-8 inline-flex items-center justify-center rounded-xl border border-border-main bg-white px-6 py-3">

              <Image
                src="/raon-logo.webp"
                alt="Official RAON ESTATE logo"
                width={1078}
                height={1071}
                className="h-28 w-auto object-contain sm:h-32"
              />

            </div>

            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-champagne">
              Who We Are
            </p>

            <h2 className="mb-6 font-serif text-3xl leading-tight sm:text-4xl lg:text-5xl">
              Your Trusted Partner in Real Estate
            </h2>

            <div className="mb-7 h-px w-16 bg-champagne" />

            <p className="mb-5 text-base leading-relaxed text-foreground/70 sm:text-lg">
              RAON ESTATE is a real estate advisory firm focused
              on helping individuals and families discover
              exceptional residential properties across
              Hyderabad, Goa and Bangalore.
            </p>

            <p className="mb-5 leading-relaxed text-foreground/70">
              We believe that finding a home is more than a
              transaction. It is about discovering a space
              that reflects your aspirations, complements
              your lifestyle and supports your future.
            </p>

            <p className="mb-8 leading-relaxed text-foreground/70">
              From luxury apartments and exclusive villas to
              residential plots and upcoming developments,
              our approach is centred on understanding your
              requirements and helping you make informed
              property decisions.
            </p>

            <Link
              href="/properties"
              className="inline-flex items-center gap-3 border-b border-champagne pb-2 text-sm font-semibold uppercase tracking-widest text-champagne transition-colors hover:text-foreground"
            >
              Discover Our Properties

              <FeatureIcon name="arrow" />
            </Link>

          </div>

        </div>

      </section>

      {/* ========================================
          3. BRAND HIGHLIGHTS
      ======================================== */}

      <section className="border-y border-[#34305C] bg-[#1D1945] px-5 py-12 text-[#F5F3EE] sm:px-8">

        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 text-center sm:grid-cols-3">

          <div className="border-b border-white/10 pb-8 sm:border-b-0 sm:border-r sm:pb-0">

            <p className="mb-3 font-serif text-4xl text-[#F2D927] sm:text-5xl">
              <AnimatedStatNumber value={1000} finalLabel="1K+" />
            </p>

            <p className="text-xs uppercase tracking-[0.2em] text-white/70">
              Happy Customers
            </p>

          </div>

          <div className="border-b border-white/10 pb-8 sm:border-b-0 sm:border-r sm:pb-0">

            <p className="mb-3 font-serif text-4xl text-[#F2D927] sm:text-5xl">
              {counts.properties !== null ? (
                <AnimatedStatNumber value={counts.properties} />
              ) : "Premium"}
            </p>

            <p className="text-xs uppercase tracking-[0.2em] text-white/70">
              {counts.properties !== null ? "Property Listings" : "Property Portfolio"}
            </p>

          </div>

          <div>

            <p className="mb-3 font-serif text-4xl text-[#F2D927] sm:text-5xl">
              {counts.builders !== null ? (
                <AnimatedStatNumber value={counts.builders} />
              ) : "Personalised"}
            </p>

            <p className="text-xs uppercase tracking-[0.2em] text-white/70">
              {counts.builders !== null ? "Active Builders" : "Client Experience"}
            </p>

          </div>

        </div>

      </section>

      <section className="bg-background px-5 py-16 sm:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="Our Story" title="A Journey Built Around You" description="Connecting aspirations with homes across three distinct real estate markets." />
          <div className="grid gap-6 md:grid-cols-3">
            {[
              { title: "Our Purpose", text: "Help individuals and families discover homes that reflect their aspirations and budget." },
              { title: "Our Markets", text: "Bring location-focused property guidance to Hyderabad, Goa and Bangalore." },
              { title: "Our Commitment", text: "Support informed property decisions through clear communication and personalised assistance." },
            ].map((item, index) => (
              <article key={item.title} className="rounded-2xl border border-border-main bg-card p-7">
                <span className="font-serif text-3xl text-brand-green-dark">0{index + 1}</span>
                <h3 className="mt-4 font-serif text-2xl">{item.title}</h3>
                <p className="mt-3 leading-relaxed text-muted">{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================
          4. MISSION AND VISION
      ======================================== */}

      <section className="bg-cream-dark px-5 py-16 sm:px-8 lg:py-24">

        <div className="mx-auto max-w-7xl">

          <SectionHeading
            eyebrow="Our Purpose"
            title="Driven by Purpose. Guided by Values."
            description="Building meaningful relationships through trust, transparency and a client-focused approach."
          />

          <div className="grid gap-6 md:grid-cols-2 lg:gap-8">

            {/* MISSION */}

            <article className="group relative overflow-hidden rounded-2xl border border-border-main bg-card p-8 transition-all duration-300 hover:border-champagne sm:p-12">

              <span
                aria-hidden="true"
                className="absolute right-6 top-3 font-serif text-8xl text-foreground/[0.04]"
              >
                01
              </span>

              <div className="mb-7 flex h-16 w-16 items-center justify-center rounded-full border border-champagne/40 bg-champagne/10 text-champagne">
                <FeatureIcon name="target" />
              </div>

              <p className="mb-3 text-xs uppercase tracking-[0.25em] text-champagne">
                What Drives Us
              </p>

              <h3 className="mb-5 font-serif text-3xl">
                Our Mission
              </h3>

              <p className="leading-relaxed text-foreground/70">
                To simplify the real estate journey by
                connecting clients with suitable properties,
                offering personalised guidance and supporting
                informed decisions through transparent
                communication.
              </p>

              <div className="mt-8 h-px w-12 bg-champagne transition-all duration-300 group-hover:w-24" />

            </article>

            {/* VISION */}

            <article className="group relative overflow-hidden rounded-2xl border border-border-main bg-card p-8 transition-all duration-300 hover:border-champagne sm:p-12">

              <span
                aria-hidden="true"
                className="absolute right-6 top-3 font-serif text-8xl text-foreground/[0.04]"
              >
                02
              </span>

              <div className="mb-7 flex h-16 w-16 items-center justify-center rounded-full border border-champagne/40 bg-champagne/10 text-champagne">
                <FeatureIcon name="eye" />
              </div>

              <p className="mb-3 text-xs uppercase tracking-[0.25em] text-champagne">
                Where We Aspire to Be
              </p>

              <h3 className="mb-5 font-serif text-3xl">
                Our Vision
              </h3>

              <p className="leading-relaxed text-foreground/70">
                To become a trusted name in premium real
                estate advisory, recognised for our
                commitment to client relationships,
                professional service and meaningful
                property experiences.
              </p>

              <div className="mt-8 h-px w-12 bg-champagne transition-all duration-300 group-hover:w-24" />

            </article>

          </div>

        </div>

      </section>

      <section className="border-y border-border-main bg-background px-5 py-16 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="Our Core Values" title="What We Stand For" />
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { title: "Integrity", icon: "shield", text: "Honest guidance and transparent communication." },
              { title: "Client First", icon: "people", text: "Your needs and aspirations guide our approach." },
              { title: "Professional Care", icon: "support", text: "Thoughtful assistance throughout your property journey." },
            ].map(value => (
              <article key={value.title} className="rounded-xl bg-white p-6 text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-brand-green-dark"><FeatureIcon name={value.icon} /></div>
                <h3 className="font-serif text-xl">{value.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{value.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================
          5. WHY CHOOSE RAON ESTATE
      ======================================== */}

      <section className="px-5 py-16 sm:px-8 lg:py-24">

        <div className="mx-auto max-w-7xl">

          <SectionHeading
            eyebrow="The Raon Estate Difference"
            title="Why Choose Us?"
            description="A thoughtful approach to real estate, built around your requirements and aspirations."
          />

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

            {advantages.map((item) => (

              <article
                key={item.number}
                className="group relative rounded-xl border border-border-main bg-card p-8 transition-all duration-300 motion-safe:hover:-translate-y-1 hover:border-champagne hover:shadow-lg"
              >

                <div className="mb-8 flex items-center justify-between">

                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-champagne/30 bg-champagne/10 text-champagne transition-colors group-hover:bg-champagne group-hover:text-white">

                    <FeatureIcon name={item.icon} />

                  </div>

                  <span className="font-serif text-3xl text-foreground/15">
                    {item.number}
                  </span>

                </div>

                <h3 className="mb-4 font-serif text-2xl">
                  {item.title}
                </h3>

                <p className="text-sm leading-relaxed text-foreground/65">
                  {item.description}
                </p>

              </article>

            ))}

          </div>

        </div>

      </section>

      {/* ========================================
          6. OUR SERVICES
      ======================================== */}

      <section className="border-y border-border-main bg-cream-dark px-5 py-16 sm:px-8 lg:py-24">

        <div className="mx-auto max-w-7xl">

          <SectionHeading
            eyebrow="What We Do"
            title="Exceptional Real Estate Services"
            description="Helping you discover, understand, buy and sell premium properties."
          />

          <div className="grid gap-7 md:grid-cols-3">

            {services.map((service) => (

              <article
                key={service.number}
                className="group overflow-hidden rounded-xl border border-border-main bg-card transition-all duration-300 hover:border-champagne hover:shadow-xl"
              >

                <div className="relative h-64 overflow-hidden">

                  <Image
                    src={service.image}
                    alt={service.title}
                    fill
                    unoptimized
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />

                  <span className="absolute bottom-4 left-5 font-serif text-4xl text-white">
                    {service.number}
                  </span>

                </div>

                <div className="p-7">

                  <h3 className="mb-4 font-serif text-2xl">
                    {service.title}
                  </h3>

                  <p className="mb-7 leading-relaxed text-foreground/65">
                    {service.description}
                  </p>

                  <Link
                    href={service.href}
                    className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-widest text-champagne transition-colors hover:text-foreground"
                  >
                    {service.label}

                    <FeatureIcon name="arrow" />

                  </Link>

                </div>

              </article>

            ))}

          </div>

        </div>

      </section>

      {/* ========================================
          7. OUR PRESENCE
      ======================================== */}

      <section className="px-5 py-16 sm:px-8 lg:py-24">

        <div className="mx-auto max-w-7xl">

          <SectionHeading
            eyebrow="Our Presence"
            title="Three Cities. Endless Possibilities."
            description="Discover exceptional real estate opportunities across our key property markets."
          />

          <div className="grid gap-6 md:grid-cols-3">

            {locations.map((location) => (

              <Link
                key={location.value}
                href={`/properties?city=${encodeURIComponent(location.value)}`}
                className="group relative isolate flex min-h-[420px] items-end overflow-hidden rounded-xl p-7 text-white lg:min-h-[480px]"
              >

                <Image
                  src={location.image}
                  alt={`Real estate lifestyle in ${location.name}`}
                  fill
                  unoptimized
                  sizes="(min-width: 768px) 33vw, 100vw"
                  className="object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-110"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/10" />

                <div className="relative z-10 w-full">

                  <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.2em] text-[#F2D927]">

                    {location.subtitle}

                  </p>

                  <h3 className="mb-4 font-serif text-4xl">

                    {location.name}

                  </h3>

                  <p className="mb-6 text-sm leading-relaxed text-white/75">

                    {location.description}

                  </p>

                  <div className="flex items-center justify-between border-t border-white/20 pt-5">

                    <span className="text-xs uppercase tracking-widest text-[#F2D927]">
                      Explore Properties
                    </span>

                    <div className="transition-transform duration-300 group-hover:translate-x-1">
                      <FeatureIcon name="arrow" />
                    </div>

                  </div>

                </div>

              </Link>

            ))}

          </div>

        </div>

      </section>

      {/* ========================================
          8. PROPERTY BUYING JOURNEY
      ======================================== */}

      <section className="border-y border-border-main bg-cream-dark px-5 py-16 sm:px-8 lg:py-24">

        <div className="mx-auto max-w-7xl">

          <SectionHeading
            eyebrow="Your Journey With Us"
            title="From Aspirations to Your New Address"
            description="A simple, personalised approach to discovering your next property."
          />

          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">

            {journey.map((step, index) => (

              <article
                key={step.number}
                className="relative text-center"
              >

                {index !== journey.length - 1 && (
                  <div className="absolute left-[calc(50%+40px)] top-10 hidden h-px w-[calc(100%-56px)] bg-champagne/40 lg:block" />
                )}

                <div className="relative mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-full border border-champagne bg-background">

                  <span className="font-serif text-3xl text-champagne">
                    {step.number}
                  </span>

                </div>

                <h3 className="mb-4 font-serif text-2xl">
                  {step.title}
                </h3>

                <p className="mx-auto max-w-xs text-sm leading-relaxed text-foreground/65">
                  {step.description}
                </p>

              </article>

            ))}

          </div>

        </div>

      </section>

      {/* ========================================
          9. OUR BUILDER NETWORK
      ======================================== */}

      <section className="px-5 py-16 sm:px-8 lg:py-24">

        <div className="mx-auto grid max-w-7xl overflow-hidden rounded-2xl border border-border-main bg-card lg:grid-cols-2">

          <div className="relative min-h-[320px] lg:min-h-[450px]">

            <Image
              src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1400&q=85"
              alt="Contemporary architectural development"
              fill
              unoptimized
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />

          </div>

          <div className="flex flex-col items-start justify-center p-8 sm:p-12 lg:p-16">

            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-champagne">
              Discover Our Network
            </p>

            <h2 className="mb-6 font-serif text-3xl leading-tight sm:text-4xl">
              Exceptional Developments.
              Meaningful Opportunities.
            </h2>

            <div className="mb-6 h-px w-16 bg-champagne" />

            <p className="mb-8 leading-relaxed text-foreground/70">
              Explore our builder directory and discover
              residential projects, premium developments
              and upcoming property opportunities across
              our key markets.
            </p>

            <Link
              href="/builders"
              className="inline-flex items-center gap-3 rounded-lg bg-brand-green-dark px-7 py-4 text-sm font-semibold text-white transition-all hover:bg-[#06651C]"
            >
              Explore Our Builders

              <FeatureIcon name="arrow" />

            </Link>

          </div>

        </div>

      </section>

      {/* ========================================
          10. FINAL CALL TO ACTION
      ======================================== */}

      <section className="relative isolate overflow-hidden bg-[#1D1945] px-5 py-24 text-center text-[#F5F3EE] sm:px-8 lg:py-32">

        <Image
          src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=2000&q=85"
          alt=""
          fill
          unoptimized
          sizes="100vw"
          className="object-cover opacity-20"
        />

        <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/30 to-black/60" />

        <div className="relative z-10 mx-auto max-w-4xl">

          <p className="mb-5 text-xs font-medium uppercase tracking-[0.3em] text-[#F2D927]">
            Your Next Chapter Begins Here
          </p>

          <h2 className="mb-7 font-serif text-4xl leading-tight sm:text-5xl lg:text-6xl">
            Let&apos;s Find Your Dream Property.
          </h2>

          <div className="mx-auto mb-7 h-px w-20 bg-[#F2D927]" />

          <p className="mx-auto mb-10 max-w-2xl text-base leading-relaxed text-white/70 sm:text-lg">
            Whether you are searching for your dream home,
            exploring a new development or looking to sell
            your property, our team is here to guide you.
          </p>

          <div className="flex flex-col justify-center gap-4 sm:flex-row">

            <Link
              href="/properties"
              className="inline-flex items-center justify-center gap-3 rounded-lg bg-[#F2D927] px-8 py-4 text-sm font-semibold text-[#1D1945] transition-all hover:bg-white"
            >
              Explore Properties

              <FeatureIcon name="arrow" />

            </Link>

            <Link
              href="/contact"
              className="inline-flex items-center justify-center rounded-lg border border-[#F2D927] px-8 py-4 text-sm font-semibold text-[#F2D927] transition-all hover:bg-[#F2D927] hover:text-[#1D1945]"
            >
              Contact Us
            </Link>

          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-5">

            <a
              href="tel:+916305370324"
              className="inline-flex items-center gap-3 text-sm text-white/75 transition-colors hover:text-[#F2D927]"
            >
              <FeatureIcon name="phone" />

              +91 63053 70324

            </a>

            <a
              href="https://wa.me/916305370324?text=Hello%20Raon%20Estate%2C%20I%20would%20like%20to%20know%20more%20about%20your%20properties."
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-3 text-sm text-white/75 transition-colors hover:text-[#F2D927]"
            >
              <FeatureIcon name="message" />

              Chat on WhatsApp

            </a>

          </div>

          <p className="mt-12 text-xs uppercase tracking-[0.25em] text-[#F2D927]">
            Hyderabad &nbsp; · &nbsp; Goa &nbsp; · &nbsp; Bangalore
          </p>

        </div>

      </section>

      {/* ========================================
          11. PREMIUM FOOTER
      ======================================== */}

      <BrandQuote />

      <Footer />

    </main>
  );
}
