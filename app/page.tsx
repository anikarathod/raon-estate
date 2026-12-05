import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import BuilderMarquee from "@/components/BuilderMarquee";
import HeroSearch from "@/components/HeroSearch";
import Navbar from "@/components/Navbar";
import PropertyCard from "@/components/PropertyCard";
import { supabase } from "@/lib/supabase";

const heroImage =
  "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=2000&q=80";

const locations = [
  { city: "Goa", image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80" },
  { city: "Hyderabad", image: "https://images.unsplash.com/photo-1572445271230-a78b5944a659?auto=format&fit=crop&w=800&q=80" },
  { city: "Bengaluru", image: "https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=800&q=80" },
];

const footerLinks = [
  { href: "/properties", label: "Properties" },
  { href: "/properties?category=new_project", label: "New projects" },
  { href: "/about", label: "About us" },
  { href: "/contact", label: "Contact" },
];

// Helper to get latest properties
function getRecentProperties() {
  return supabase
    .from("properties")
    .select("*")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(3);
}

// 1. Featured Properties Component
async function FeaturedProperties() {
  const featured = await getRecentProperties().eq("is_featured", true);
  const result = featured.data?.length ? featured : await getRecentProperties();

  if (result.error) {
    console.error("Failed to load homepage properties:", result.error.message);
    return (
      <p className="py-12 text-center text-charcoal">
        Listings are temporarily unavailable.{" "}
        <Link href="/contact" className="underline underline-offset-4 hover:text-champagne">
          Contact us for current availability
        </Link>.
      </p>
    );
  }

  const properties = result.data ?? [];

  if (properties.length === 0) {
    return (
      <p className="py-12 text-center text-charcoal">
        <Link href="/contact" className="underline underline-offset-4 hover:text-champagne">
          Ask us about upcoming listings
        </Link>.
      </p>
    );
  }

  // Clean CSS Grid Layout (1 col on mobile, 2 on tablet, 3 on desktop)
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {properties.map((property) => (
        <PropertyCard key={property.id} property={property} />
      ))}
    </div>
  );
}

// 2. Locations Component
async function ExploreLocations() {
  const results = await Promise.all(
    locations.map(async (location) => {
      const { count, error } = await supabase
        .from("properties")
        .select("id", { count: "exact", head: true })
        .eq("location_city", location.city);

      return { ...location, count: error ? null : count };
    })
  );

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {results.map(({ city, image, count }) => {
        const href = count === 0 ? "/contact" : `/properties?city=${city}`;
        let label = "Browse properties";

        if (count === 0) {
          label = "Enquire about availability";
        } else if (count !== null) {
          label = `${count} ${count === 1 ? "property" : "properties"}`;
        }

        return (
          <Link
            key={city}
            href={href}
            className="group relative isolate flex min-h-[320px] items-end overflow-hidden bg-charcoal p-8 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal lg:min-h-[400px]"
          >
            <Image
              src={image}
              alt=""
              fill
              unoptimized
              sizes="(min-width: 768px) 33vw, 100vw"
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
            {/* Premium gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
            <div className="relative text-warm-white">
              <h3 className="font-serif text-3xl mb-2">{city}</h3>
              <p className="text-sm tracking-widest uppercase text-champagne">{label}</p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

// 3. Builders Component (With Fallback)
async function HomepageBuilders() {
  const { data, error } = await supabase
    .from("builders")
    .select("name")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  // If there's an error (like the table not existing yet) or no data, use fallback
  if (error || !data || data.length === 0) {
    const fallbackBuilders = ["Prestige Group", "Sobha Realty", "Lodha", "Godrej Properties", "Brigade Group", "DLF"];
    return <BuilderMarquee builders={fallbackBuilders} />;
  }

  const builders = Array.from(
    new Set(data.map(({ name }) => name.trim()).filter(Boolean))
  );

  return <BuilderMarquee builders={builders} />;
}

// 4. Main Page
export default function Home() {
  return (
    <main className="min-h-screen flex flex-col font-sans bg-warm-white">
      <Navbar />

      {/* Hero Section */}
      <section className="relative isolate flex min-h-[85svh] items-center bg-charcoal px-5 pb-16 pt-32 sm:px-8 sm:pb-24 sm:pt-40">
        <Image
          src={heroImage}
          alt=""
          fill
          unoptimized
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-charcoal/90 via-charcoal/70 to-charcoal/30" />

        <div className="relative mx-auto w-full max-w-7xl text-warm-white">
          <h1 className="max-w-3xl font-serif text-5xl leading-tight sm:text-6xl lg:text-7xl drop-shadow-lg">
            Find your next home with Raon Estate
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-beige/90 drop-shadow-md">
            Explore villas, apartments, and residential plots in Goa, Hyderabad, and Bengaluru.
          </p>
          
          {/* Search Bar Wrapper with shadow */}
          <div className="mt-10 max-w-4xl shadow-2xl">
            <HeroSearch />
          </div>
        </div>
      </section>

      {/* Selected Properties */}
      <section className="bg-warm-white px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3 border-b border-charcoal/15 pb-5">
            <h2 className="font-serif text-3xl text-charcoal sm:text-4xl">
              Selected properties
            </h2>
            <Link 
              href="/properties" 
              className="text-sm uppercase tracking-widest border-b border-charcoal pb-1 hover:text-champagne hover:border-champagne transition-all"
            >
              View all properties
            </Link>
          </div>

          <Suspense fallback={<p className="py-12 text-center text-charcoal">Loading properties…</p>}>
            <FeaturedProperties />
          </Suspense>
        </div>
      </section>

      {/* Explore by Location */}
      <section className="bg-beige px-5 py-20 sm:px-8 border-y border-gray-200">
        <div className="mx-auto max-w-7xl">
          <h2 className="mb-10 font-serif text-3xl text-charcoal sm:text-4xl">
            Explore by location
          </h2>
          <Suspense fallback={<p className="py-12 text-center text-charcoal">Loading locations…</p>}>
            <ExploreLocations />
          </Suspense>
        </div>
      </section>

      {/* Builders Marquee */}
      <Suspense fallback={null}>
        <HomepageBuilders />
      </Suspense>

      {/* Footer */}
      <footer className="bg-charcoal px-5 py-16 text-warm-white sm:px-8 mt-auto">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap justify-between gap-x-12 gap-y-10">
            
            <div>
              <Link href="/" className="font-serif text-2xl tracking-widest font-bold">
                RAON <span className="font-light">ESTATE</span>
              </Link>
              <p className="mt-4 text-sm text-gray-400 max-w-xs font-light">
                Discover exceptional properties in Goa, Hyderabad, and Bengaluru. Your premium real estate partner.
              </p>
            </div>

            <nav aria-label="Footer">
              <h4 className="text-sm uppercase tracking-widest text-champagne mb-4">Quick Links</h4>
              <ul className="space-y-3 text-sm text-gray-400 font-light">
                {footerLinks.map(({ href, label }) => (
                  <li key={href}>
                    <Link href={href} className="hover:text-champagne transition-colors">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <address className="space-y-3 text-sm not-italic text-gray-400 font-light">
              <h4 className="text-sm uppercase tracking-widest text-champagne mb-4">Contact</h4>
              <a href="mailto:contact@raonestate.com" className="block hover:text-champagne transition-colors">
                contact@raonestate.com
              </a>
              <a href="tel:+919876543210" className="block hover:text-champagne transition-colors">
                +91 98765 43210
              </a>
            </address>

          </div>

          <p className="mt-16 border-t border-gray-800 pt-8 text-sm text-gray-500 font-light">
            © {new Date().getFullYear()} RAON ESTATE. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}