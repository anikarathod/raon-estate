import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import BuilderMarquee from "@/components/BuilderMarquee";
import HeroSearch from "@/components/HeroSearch";
import Navbar from "@/components/Navbar";
import PropertyCard from "@/components/PropertyCard";
import { supabase } from "@/lib/supabase";

const heroImage =
  "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=2000&q=80";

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
  { href: "/properties?category=new_project", label: "New projects" },
  { href: "/about", label: "About us" },
  { href: "/contact", label: "Contact" },
];

function recentProperties() {
  return supabase
    .from("properties")
    .select("*")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(3);
}

async function FeaturedProperties() {
  const featured = await recentProperties().eq("is_featured", true);
  const result = featured.data?.length ? featured : await recentProperties();

  if (result.error) {
    console.error("Failed to load homepage properties:", result.error.message);

    return (
      <p className="py-12 text-center text-charcoal">
        Listings are temporarily unavailable.{" "}
        <Link href="/contact" className="underline underline-offset-4">
          Contact us for current availability
        </Link>
        .
      </p>
    );
  }

  const properties = result.data ?? [];

  if (properties.length === 0) {
    return (
      <p className="py-12 text-center text-charcoal">
        <Link href="/contact" className="underline underline-offset-4">
          Ask us about upcoming listings
        </Link>
        .
      </p>
    );
  }

  return (
    <ul className="flex flex-wrap justify-center gap-6">
      {properties.map((property) => (
        <li
          key={property.id}
          className="w-full max-w-md md:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)]"
        >
          <PropertyCard property={property} />
        </li>
      ))}
    </ul>
  );
}

async function ExploreLocations() {
  const results = await Promise.all(
    locations.map(async (location) => {
      const { count, error } = await supabase
        .from("properties")
        .select("id", { count: "exact", head: true })
        .eq("location_city", location.city);

      if (error) {
        console.error(
          `Failed to count listings for ${location.city}:`,
          error.message,
        );
      }

      return { ...location, count: error ? null : count };
    }),
  );

  return (
    <ul className="grid gap-5 md:grid-cols-3">
      {results.map(({ city, image, count }) => {
        const href =
          count === 0
            ? "/contact"
            : { pathname: "/properties", query: { city } };

        let label = "Browse properties";

        if (count === 0) {
          label = "Enquire about availability";
        } else if (count !== null) {
          label = `${count} ${count === 1 ? "property" : "properties"}`;
        }

        return (
          <li key={city}>
            <Link
              href={href}
              className="group relative isolate flex min-h-64 items-end overflow-hidden bg-charcoal p-6 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal lg:min-h-80"
            >
              <Image
                src={image}
                alt=""
                fill
                unoptimized
                sizes="(min-width: 768px) 33vw, 100vw"
                className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent"
              />
              <div className="relative text-warm-white">
                <h3 className="font-serif text-3xl">{city}</h3>
                <p className="mt-2 text-sm text-beige">{label}</p>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

async function HomepageBuilders() {
  await connection();

  const { data, error } = await supabase
    .from("builders")
    .select("name")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    console.error("Failed to load homepage builders:", error.message);
    return null;
  }

  const builders = Array.from(
    new Set((data ?? []).map(({ name }) => name.trim()).filter(Boolean)),
  );

  return builders.length > 0 ? <BuilderMarquee builders={builders} /> : null;
}

export default function Home() {
  return (
    <>
      <Navbar />

      <main className="font-sans">
        <section
          aria-labelledby="hero-title"
          className="relative isolate flex min-h-[72svh] items-center bg-charcoal px-5 pb-14 pt-28 sm:px-8 sm:pb-20 sm:pt-32"
        >
          <Image
            src={heroImage}
            alt=""
            fill
            unoptimized
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-black/30"
          />

          <div className="relative mx-auto w-full max-w-7xl text-warm-white">
            <h1
              id="hero-title"
              className="max-w-3xl font-serif text-4xl leading-tight sm:text-6xl lg:text-7xl"
            >
              Find your next home with Raon Estate
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-beige sm:text-lg">
              Explore villas, apartments, and residential plots in Goa,
              Hyderabad, and Bengaluru.
            </p>
            <div className="mt-8 max-w-3xl text-charcoal">
              <HeroSearch />
            </div>
          </div>
        </section>

        <section
          aria-labelledby="featured-title"
          className="bg-warm-white px-5 py-14 sm:px-8 sm:py-20"
        >
          <div className="mx-auto max-w-7xl">
            <div className="mb-7 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3 border-b border-charcoal/15 pb-5">
              <h2
                id="featured-title"
                className="font-serif text-3xl text-charcoal sm:text-4xl"
              >
                Selected properties
              </h2>
              <Link
                href="/properties"
                className="text-sm text-charcoal underline underline-offset-4"
              >
                View all properties
              </Link>
            </div>

            <Suspense
              fallback={
                <p role="status" className="py-12 text-center text-charcoal">
                  Loading properties…
                </p>
              }
            >
              <FeaturedProperties />
            </Suspense>
          </div>
        </section>

        <section
          aria-labelledby="locations-title"
          className="bg-beige px-5 py-14 sm:px-8 sm:py-20"
        >
          <div className="mx-auto max-w-7xl">
            <h2
              id="locations-title"
              className="mb-7 font-serif text-3xl text-charcoal sm:text-4xl"
            >
              Explore by location
            </h2>

            <Suspense
              fallback={
                <p role="status" className="py-12 text-center text-charcoal">
                  Loading locations…
                </p>
              }
            >
              <ExploreLocations />
            </Suspense>
          </div>
        </section>

        <Suspense fallback={null}>
          <HomepageBuilders />
        </Suspense>
      </main>

      <footer className="bg-charcoal px-5 py-12 text-warm-white sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap justify-between gap-x-12 gap-y-8">
            <Link href="/" className="font-serif text-2xl tracking-wide">
              RAON ESTATE
            </Link>

            <nav aria-label="Footer">
              <ul className="flex flex-wrap gap-x-5 gap-y-3 text-sm text-beige">
                {footerLinks.map(({ href, label }) => (
                  <li key={href}>
                    <Link href={href} className="hover:underline">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <address className="space-y-2 text-sm not-italic text-beige">
              <a
                href="mailto:contact@raonestate.com"
                className="block hover:underline"
              >
                contact@raonestate.com
              </a>
              <a href="tel:+919876543210" className="block hover:underline">
                +91 98765 43210
              </a>
            </address>
          </div>

          <p className="mt-10 border-t border-warm-white/20 pt-5 text-sm text-beige">
            © {new Date().getFullYear()} RAON ESTATE
          </p>
        </div>
      </footer>
    </>
  );
}