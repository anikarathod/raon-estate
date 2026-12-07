
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import BuilderMarquee from "@/components/BuilderMarquee";
import HeroSlideshow from "@/components/HeroSlideshow";
import PropertyCard from "@/components/PropertyCard";
import { supabase } from "@/lib/supabase";

// ========================================
// HERO CITY BUTTONS
// ========================================

const heroCities = [
  {
    name: "Hyderabad",
    value: "Hyderabad",
  },
  {
    name: "Goa",
    value: "Goa",
  },
  {
    name: "Bangalore",
    value: "Bengaluru",
  },
];

// ========================================
// LOCATIONS
// ========================================

const locations = [
  {
    city: "Goa",
    image:
      "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80",
  },
  {
    city: "Hyderabad",
    image:
      "https://images.unsplash.com/photo-1572445271230-a78b5944a659?auto=format&fit=crop&w=800&q=80",
  },
  {
    city: "Bengaluru",
    image:
      "https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=800&q=80",
  },
];

// ========================================
// FOOTER NAVIGATION
// ========================================

const footerLinks = [
  {
    href: "/properties",
    label: "Properties",
  },
  {
    href: "/about",
    label: "About Us",
  },
  {
    href: "/contact",
    label: "Contact Us",
  },
];

// ========================================
// FETCH RECENT PROPERTIES
// ========================================

function getRecentProperties() {
  return supabase
    .from("properties")
    .select("*")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(3);
}

// ========================================
// FEATURED PROPERTIES
// ========================================

async function FeaturedProperties() {
  const featured = await getRecentProperties().eq(
    "is_featured",
    true
  );

  const result = featured.data?.length
    ? featured
    : await getRecentProperties();

  if (result.error) {
    return (
      <p className="py-12 text-center text-foreground">
        Listings are temporarily unavailable.
      </p>
    );
  }

  const properties = result.data ?? [];

  if (properties.length === 0) {
    return (
      <p className="py-12 text-center text-foreground">
        Ask us about upcoming listings.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">

      {properties.map((property) => (
        <PropertyCard
          key={property.id}
          property={property}
        />
      ))}

    </div>
  );
}

// ========================================
// EXPLORE LOCATIONS
// ========================================

async function ExploreLocations() {
  const results = await Promise.all(
    locations.map(async (location) => {
      const { count, error } = await supabase
        .from("properties")
        .select("id", {
          count: "exact",
          head: true,
        })
        .eq("location_city", location.city);

      return {
        ...location,
        count: error ? null : count,
      };
    })
  );

  return (
    <div className="grid gap-6 md:grid-cols-3">

      {results.map(({ city, image, count }) => {
        const href =
          count === 0
            ? "/contact"
            : `/properties?city=${encodeURIComponent(city)}`;

        const label =
          count === null
            ? "Explore properties"
            : count === 0
              ? "Enquire about availability"
              : `${count} ${
                  count === 1
                    ? "property"
                    : "properties"
                }`;

        return (
          <Link
            key={city}
            href={href}
            className="group relative isolate flex min-h-[320px] items-end overflow-hidden bg-card p-8 lg:min-h-[400px]"
          >

            <Image
              src={image}
              alt={city}
              fill
              unoptimized
              sizes="(min-width: 768px) 33vw, 100vw"
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

            <div className="relative text-white">

              <h3 className="mb-2 font-serif text-3xl">
                {city === "Bengaluru"
                  ? "Bangalore"
                  : city}
              </h3>

              <p className="text-sm uppercase tracking-widest text-champagne">
                {label}
              </p>

            </div>

          </Link>
        );
      })}

    </div>
  );
}

// ========================================
// BUILDERS FROM SUPABASE
// ========================================

async function HomepageBuilders() {
  const { data, error } = await supabase
    .from("builders")
    .select("name")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error || !data || data.length === 0) {
    return null;
  }

  const builders = Array.from(
    new Set(
      data
        .map(({ name }) => name.trim())
        .filter(Boolean)
    )
  );

  if (builders.length === 0) {
    return null;
  }

  return <BuilderMarquee builders={builders} />;
}

// ========================================
// HOMEPAGE
// ========================================

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col bg-background font-sans">

      {/* 
        Navbar is now handled globally
        inside app/layout.tsx.

        Do not add another Navbar here.
      */}

      {/* ========================================
          1. HERO SECTION
      ======================================== */}

      <section className="relative isolate flex min-h-[calc(100svh-80px)] items-center overflow-hidden bg-charcoal px-5 py-16 sm:px-8 sm:py-24">

        {/* AUTOMATIC BACKGROUND SLIDESHOW */}

        <HeroSlideshow />

        {/* HERO CONTENT */}

        <div className="relative z-10 mx-auto w-full max-w-6xl text-center text-white">

          {/* TOP TAGLINE */}

          <p className="mb-6 text-xs font-medium uppercase tracking-[0.3em] text-champagne sm:text-sm">

            Exceptional Properties. Extraordinary Living.

          </p>

          {/* MAIN HEADING */}

          <h1 className="mx-auto max-w-5xl font-serif text-4xl leading-tight drop-shadow-xl sm:text-6xl lg:text-7xl">

            Discover Your Dream Home.

            <span className="mt-2 block">
              Invest in Your Future.
            </span>

          </h1>

          {/* HERO DESCRIPTION */}

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">

            Discover exceptional properties across
            India&apos;s most sought-after destinations
            with Raon Estate.

          </p>

          {/* CITY BUTTONS */}

          <div className="mx-auto mt-12 w-full max-w-3xl">

            <p className="mb-6 text-xs font-medium uppercase tracking-[0.25em] text-white/90 sm:text-sm">

              Choose Your Preferred Location

            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

              {heroCities.map((city) => (

                <Link
                  key={city.value}
                  href={`/properties?city=${encodeURIComponent(city.value)}`}
                  className="group flex min-h-[64px] items-center justify-center gap-3 rounded-lg border border-champagne bg-champagne px-6 py-5 text-base font-semibold text-charcoal shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-white hover:bg-white hover:shadow-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >

                  {/* LOCATION ICON */}

                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >

                    <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />

                    <circle
                      cx="12"
                      cy="10"
                      r="3"
                    />

                  </svg>

                  {/* CITY NAME */}

                  <span>{city.name}</span>

                  {/* ARROW ICON */}

                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden="true"
                  >

                    <path d="M5 12h14" />

                    <path d="m12 5 7 7-7 7" />

                  </svg>

                </Link>

              ))}

            </div>

          </div>

        </div>

      </section>

      {/* ========================================
          2. BUILDERS MARQUEE
      ======================================== */}

      <Suspense fallback={null}>
        <HomepageBuilders />
      </Suspense>

      {/* ========================================
          3. ABOUT RAON ESTATE
      ======================================== */}

      <section className="bg-background px-5 py-24 sm:px-8">

        <div className="mx-auto flex max-w-7xl flex-col items-center gap-12 lg:flex-row lg:gap-16">

          {/* ABOUT IMAGE */}

          <div className="relative h-[400px] w-full overflow-hidden lg:h-[600px] lg:w-1/2">

            <Image
              src="https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=80"
              alt="Luxury Interior"
              fill
              unoptimized
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />

          </div>

          {/* ABOUT CONTENT */}

          <div className="w-full lg:w-1/2">

            <h2 className="mb-6 font-serif text-4xl leading-tight text-foreground sm:text-5xl">

              A Legacy of Excellence in Real Estate

            </h2>

            <p className="mb-6 leading-relaxed text-foreground/70">

              RAON ESTATE is a premier real estate advisory
              firm specializing in the acquisition and sale
              of exceptional properties. We believe that
              finding a home is more than a transaction;
              it is a curation of lifestyle, architecture,
              and investment.

            </p>

            <Link
              href="/about"
              className="inline-block border-b border-champagne pb-1 text-sm uppercase tracking-widest text-champagne transition-all hover:border-foreground hover:text-foreground"
            >

              Discover Our Story

            </Link>

          </div>

        </div>

      </section>

      {/* ========================================
          4. FEATURED PROPERTIES
      ======================================== */}

      <section className="bg-background px-5 py-20 sm:px-8">

        <div className="mx-auto max-w-7xl">

          <div className="mb-10 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3 border-b border-border-main pb-5">

            <h2 className="font-serif text-3xl text-foreground sm:text-4xl">

              Selected Properties

            </h2>

            <Link
              href="/properties"
              className="border-b border-foreground pb-1 text-sm uppercase tracking-widest text-foreground transition-all hover:border-champagne hover:text-champagne"
            >

              View All Properties

            </Link>

          </div>

          <Suspense
            fallback={
              <p className="py-12 text-center text-foreground">
                Loading properties…
              </p>
            }
          >

            <FeaturedProperties />

          </Suspense>

        </div>

      </section>

      {/* ========================================
          5. EXPLORE BY LOCATION
      ======================================== */}

      <section className="border-y border-border-main bg-card px-5 py-20 sm:px-8">

        <div className="mx-auto max-w-7xl">

          <h2 className="mb-10 font-serif text-3xl text-foreground sm:text-4xl">

            Explore by Location

          </h2>

          <Suspense
            fallback={
              <p className="py-12 text-center text-foreground">
                Loading locations…
              </p>
            }
          >

            <ExploreLocations />

          </Suspense>

        </div>

      </section>

      {/* ========================================
          6. SELL YOUR PROPERTY
      ======================================== */}

      <section className="relative overflow-hidden bg-charcoal px-5 py-24 text-center text-warm-white sm:px-8 dark:border-y dark:border-border-main dark:bg-card">

        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=2000&q=80')] bg-cover bg-center opacity-20" />

        <div className="relative z-10 mx-auto max-w-3xl">

          <h2 className="mb-6 font-serif text-4xl sm:text-5xl">

            Looking to sell your premium property?

          </h2>

          <p className="mb-10 text-lg text-gray-300 dark:text-foreground/70">

            Connect with our luxury specialists to get
            the best value for your home.

          </p>

          <Link
            href="/contact"
            className="inline-block bg-champagne px-10 py-4 text-sm font-medium uppercase tracking-widest text-charcoal transition-colors hover:bg-white"
          >

            Contact Us

          </Link>

        </div>

      </section>

      {/* ========================================
          7. FOOTER
      ======================================== */}

      <footer className="mt-auto border-t border-border-main bg-card px-5 py-16 text-foreground sm:px-8">

        <div className="mx-auto max-w-7xl">

          <div className="flex flex-wrap justify-between gap-x-12 gap-y-10">

            {/* COMPANY DETAILS */}

            <div>

              <Link
                href="/"
                className="font-serif text-2xl font-bold tracking-widest"
              >

                RAON{" "}

                <span className="font-light text-champagne">
                  ESTATE
                </span>

              </Link>

              <p className="mt-4 max-w-xs text-sm font-light leading-relaxed text-foreground/60">

                Discover exceptional properties in Goa,
                Hyderabad, and Bengaluru. Your premium
                real estate partner.

              </p>

            </div>

            {/* QUICK LINKS */}

            <nav aria-label="Footer">

              <h4 className="mb-4 text-sm uppercase tracking-widest text-champagne">

                Quick Links

              </h4>

              <ul className="space-y-3 text-sm font-light text-foreground/60">

                {footerLinks.map(({ href, label }) => (

                  <li key={href}>

                    <Link
                      href={href}
                      className="transition-colors hover:text-champagne"
                    >

                      {label}

                    </Link>

                  </li>

                ))}

              </ul>

            </nav>

            {/* CONTACT DETAILS */}

            <address className="space-y-3 text-sm font-light not-italic text-foreground/60">

              <h4 className="mb-4 text-sm uppercase tracking-widest text-champagne">

                Contact Us

              </h4>

              <a
                href="mailto:raonestate@gmail.com"
                className="block transition-colors hover:text-champagne"
              >

                raonestate@gmail.com

              </a>

              <a
                href="tel:+916305370324"
                className="block transition-colors hover:text-champagne"
              >

                +91 63053 70324

              </a>

              <a
                href="https://raonestate.in"
                className="block transition-colors hover:text-champagne"
              >

                www.raonestate.in

              </a>

            </address>

          </div>

          {/* COPYRIGHT */}

          <p className="mt-16 border-t border-border-main pt-8 text-sm font-light text-foreground/40">

            © {new Date().getFullYear()} RAON ESTATE.
            All rights reserved.

          </p>

        </div>

      </footer>

    </main>
  );
}
