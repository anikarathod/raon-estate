
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import BuilderMarquee from "@/components/BuilderMarquee";
import HeroSearch from "@/components/HeroSearch";
import HeroSlideshow from "@/components/HeroSlideshow";
import Navbar from "@/components/Navbar";
import PropertyCard from "@/components/PropertyCard";
import { supabase } from "@/lib/supabase";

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

const footerLinks = [
  { href: "/properties", label: "Properties" },
  {
    href: "/properties?category=new_project",
    label: "New projects",
  },
  { href: "/about", label: "About us" },
  { href: "/contact", label: "Contact" },
];

const defaultBuilders = [
  "Prestige Group",
  "Sobha Realty",
  "Lodha",
  "Godrej Properties",
  "Brigade Group",
  "DLF",
];

// Fetch recent properties
function getRecentProperties() {
  return supabase
    .from("properties")
    .select("*")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(3);
}

// Featured properties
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

// Explore locations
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
                  count === 1 ? "property" : "properties"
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
                {city}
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

// Builders
async function HomepageBuilders() {
  const { data, error } = await supabase
    .from("builders")
    .select("name")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error || !data || data.length === 0) {
    return <BuilderMarquee builders={defaultBuilders} />;
  }

  return (
    <BuilderMarquee
      builders={Array.from(
        new Set(
          data
            .map(({ name }) => name.trim())
            .filter(Boolean)
        )
      )}
    />
  );
}

// Homepage
export default function Home() {
  return (
    <main className="flex min-h-screen flex-col bg-background font-sans">

      <Navbar />

      {/* ========================================
          1. NEW HERO SECTION
      ======================================== */}

      <section className="relative isolate flex min-h-[85svh] items-center overflow-hidden bg-charcoal px-5 pb-28 pt-32 sm:px-8 sm:pt-40">

        {/* Automatic background slideshow */}
        <HeroSlideshow />

        {/* Hero content */}
        <div className="relative z-10 mx-auto w-full max-w-6xl text-center text-white">

          {/* Locations */}
          <p className="mb-5 text-xs font-medium uppercase tracking-[0.3em] text-champagne sm:text-sm">
            Goa • Hyderabad • Bengaluru
          </p>

          {/* Main heading */}
          <h1 className="mx-auto max-w-5xl font-serif text-4xl leading-tight drop-shadow-xl sm:text-6xl lg:text-7xl">
            Discover Your Dream Home.
            <span className="block">
              Invest in Your Future.
            </span>
          </h1>

          {/* Description */}
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
            Discover exceptional properties across
            India&apos;s most sought-after destinations
            with Raon Estate.
          </p>

          {/* Property search */}
          <div className="mx-auto mt-10 max-w-5xl">
            <HeroSearch />
          </div>

        </div>
      </section>

      {/* ========================================
          2. STATISTICS BAR
      ======================================== */}

      <section className="border-b border-border-main bg-card py-10">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 divide-x divide-border-main px-5 text-center sm:px-8 md:grid-cols-4">

          <div>
            <p className="mb-2 font-serif text-3xl text-champagne sm:text-4xl">
              ₹500Cr+
            </p>
            <p className="text-xs uppercase tracking-widest text-foreground/60">
              Properties Sold
            </p>
          </div>

          <div>
            <p className="mb-2 font-serif text-3xl text-champagne sm:text-4xl">
              15+
            </p>
            <p className="text-xs uppercase tracking-widest text-foreground/60">
              Years Experience
            </p>
          </div>

          <div>
            <p className="mb-2 font-serif text-3xl text-champagne sm:text-4xl">
              100%
            </p>
            <p className="text-xs uppercase tracking-widest text-foreground/60">
              Client Satisfaction
            </p>
          </div>

          <div>
            <p className="mb-2 font-serif text-3xl text-champagne sm:text-4xl">
              3
            </p>
            <p className="text-xs uppercase tracking-widest text-foreground/60">
              Prime Locations
            </p>
          </div>

        </div>
      </section>

      {/* ========================================
          3. ABOUT RAON ESTATE
      ======================================== */}

      <section className="bg-background px-5 py-24 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-12 lg:flex-row lg:gap-16">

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
          6. BUILDERS MARQUEE
      ======================================== */}

      <Suspense fallback={null}>
        <HomepageBuilders />
      </Suspense>

      {/* ========================================
          7. SELL YOUR PROPERTY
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
          8. FOOTER
      ======================================== */}

      <footer className="mt-auto border-t border-border-main bg-card px-5 py-16 text-foreground sm:px-8">

        <div className="mx-auto max-w-7xl">

          <div className="flex flex-wrap justify-between gap-x-12 gap-y-10">

            {/* Company details */}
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

            {/* Quick links */}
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

            {/* Contact details */}
            <address className="space-y-3 text-sm font-light not-italic text-foreground/60">

              <h4 className="mb-4 text-sm uppercase tracking-widest text-champagne">
                Contact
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

          <p className="mt-16 border-t border-border-main pt-8 text-sm font-light text-foreground/40">
            © {new Date().getFullYear()} RAON ESTATE.
            All rights reserved.
          </p>

        </div>
      </footer>

    </main>
  );
}
