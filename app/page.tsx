import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import BuilderMarquee from "@/components/BuilderMarquee";
import HeroSearch from "@/components/HeroSearch";
import Navbar from "@/components/Navbar";
import PropertyCard from "@/components/PropertyCard";
import { supabase } from "@/lib/supabase";

const heroImage = "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=2000&q=80";

const locations = [
  { city: "Goa", image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80" },
  // FIXED: Changed Hyderabad to a real cityscape
  { city: "Hyderabad", image: "https://images.unsplash.com/photo-1572445271230-a78b5944a659?auto=format&fit=crop&w=800&q=80" },
  { city: "Bengaluru", image: "https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=800&q=80" },
];

const footerLinks = [
  { href: "/properties", label: "Properties" },
  { href: "/properties?category=new_project", label: "New projects" },
  { href: "/about", label: "About us" },
  { href: "/contact", label: "Contact" },
];

// Fallback builders in case the database is empty
const defaultBuilders = ["Prestige Group", "Sobha Realty", "Lodha", "Godrej Properties", "Brigade Group", "DLF"];

function getRecentProperties() {
  return supabase.from("properties").select("*").order("created_at", { ascending: false }).order("id", { ascending: false }).limit(3);
}

async function FeaturedProperties() {
  const featured = await getRecentProperties().eq("is_featured", true);
  const result = featured.data?.length ? featured : await getRecentProperties();

  if (result.error) {
    return <p className="py-12 text-center text-foreground">Listings are temporarily unavailable.</p>;
  }

  const properties = result.data ?? [];

  if (properties.length === 0) {
    return <p className="py-12 text-center text-foreground">Ask us about upcoming listings.</p>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {properties.map((property) => (
        <PropertyCard key={property.id} property={property} />
      ))}
    </div>
  );
}

async function ExploreLocations() {
  const results = await Promise.all(
    locations.map(async (location) => {
      const { count, error } = await supabase.from("properties").select("id", { count: "exact", head: true }).eq("location_city", location.city);
      return { ...location, count: error ? null : count };
    })
  );

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {results.map(({ city, image, count }) => {
        const href = count === 0 ? "/contact" : `/properties?city=${city}`;
        let label = count === 0 ? "Enquire about availability" : `${count} ${count === 1 ? "property" : "properties"}`;

        return (
          <Link key={city} href={href} className="group relative isolate flex min-h-[320px] items-end overflow-hidden bg-card p-8 lg:min-h-[400px]">
            <Image src={image} alt={city} fill unoptimized sizes="(min-width: 768px) 33vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
            <div className="relative text-white">
              <h3 className="font-serif text-3xl mb-2">{city}</h3>
              <p className="text-sm tracking-widest uppercase text-champagne">{label}</p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

async function HomepageBuilders() {
  const { data, error } = await supabase.from("builders").select("name").eq("is_active", true).order("sort_order", { ascending: true }).order("name", { ascending: true });
  
  // Use real builders from DB or fallback
  if (error || !data || data.length === 0) {
    return <BuilderMarquee builders={defaultBuilders} />;
  }
  
  return <BuilderMarquee builders={Array.from(new Set(data.map(({ name }) => name.trim()).filter(Boolean)))} />;
}

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col font-sans bg-background">
      <Navbar />

      {/* Hero Section */}
      <section className="relative isolate flex min-h-[85svh] items-center bg-background px-5 pb-16 pt-32 sm:px-8 sm:pb-24 sm:pt-40">
        <Image src={heroImage} alt="Hero" fill unoptimized priority sizes="100vw" className="object-cover object-center" />
        
        {/* The overlay: We use charcoal/80 here so the text is always visible in both light and dark modes */}
        <div className="absolute inset-0 bg-gradient-to-r from-charcoal/90 via-charcoal/70 to-charcoal/30 dark:from-background/95 dark:via-background/80 dark:to-background/30" />

        <div className="relative mx-auto w-full max-w-7xl text-warm-white dark:text-foreground">
          <h1 className="max-w-3xl font-serif text-5xl leading-tight sm:text-6xl lg:text-7xl drop-shadow-lg">
            Find your next home with Raon Estate
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-gray-200 dark:text-foreground/80 drop-shadow-md">
            Explore villas, apartments, and residential plots in Goa, Hyderabad, and Bengaluru.
          </p>
          <div className="mt-10 max-w-4xl shadow-2xl">
            <HeroSearch />
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="bg-card border-b border-border-main py-10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-2 md:grid-cols-4 gap-8 text-center divide-x divide-border-main">
          <div>
            <p className="font-serif text-3xl sm:text-4xl text-champagne mb-2">₹500Cr+</p>
            <p className="text-xs uppercase tracking-widest text-foreground/60">Properties Sold</p>
          </div>
          <div>
            <p className="font-serif text-3xl sm:text-4xl text-champagne mb-2">15+</p>
            <p className="text-xs uppercase tracking-widest text-foreground/60">Years Experience</p>
          </div>
          <div>
            <p className="font-serif text-3xl sm:text-4xl text-champagne mb-2">100%</p>
            <p className="text-xs uppercase tracking-widest text-foreground/60">Client Satisfaction</p>
          </div>
          <div>
            <p className="font-serif text-3xl sm:text-4xl text-champagne mb-2">3</p>
            <p className="text-xs uppercase tracking-widest text-foreground/60">Prime Locations</p>
          </div>
        </div>
      </section>

      {/* FIXED: Split About Section */}
      <section className="bg-background px-5 py-24 sm:px-8">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
          {/* Added proper sizing to this container so the image doesn't break */}
          <div className="w-full lg:w-1/2 h-[400px] lg:h-[600px] relative overflow-hidden">
            <Image 
              src="https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=80" 
              alt="Luxury Interior" 
              fill 
              className="object-cover"
            />
          </div>
          <div className="w-full lg:w-1/2">
            <h2 className="font-serif text-4xl sm:text-5xl text-foreground mb-6 leading-tight">
              A Legacy of Excellence in Real Estate
            </h2>
            <p className="text-foreground/70 leading-relaxed mb-6">
              RAON ESTATE is a premier real estate advisory firm specializing in the acquisition and sale of exceptional properties. We believe that finding a home is more than a transaction; it is a curation of lifestyle, architecture, and investment.
            </p>
            <Link 
              href="/about" 
              className="inline-block border-b border-champagne text-champagne pb-1 uppercase tracking-widest text-sm hover:text-foreground hover:border-foreground transition-all"
            >
              Discover Our Story
            </Link>
          </div>
        </div>
      </section>

      {/* Selected Properties */}
      <section className="bg-background px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3 border-b border-border-main pb-5">
            <h2 className="font-serif text-3xl text-foreground sm:text-4xl">Selected properties</h2>
            <Link href="/properties" className="text-sm uppercase tracking-widest border-b border-foreground text-foreground pb-1 hover:text-champagne hover:border-champagne transition-all">
              View all properties
            </Link>
          </div>
          <Suspense fallback={<p className="py-12 text-center text-foreground">Loading properties…</p>}>
            <FeaturedProperties />
          </Suspense>
        </div>
      </section>

      {/* Explore by Location */}
      <section className="bg-card px-5 py-20 sm:px-8 border-y border-border-main">
        <div className="mx-auto max-w-7xl">
          <h2 className="mb-10 font-serif text-3xl text-foreground sm:text-4xl">Explore by location</h2>
          <Suspense fallback={<p className="py-12 text-center text-foreground">Loading locations…</p>}>
            <ExploreLocations />
          </Suspense>
        </div>
      </section>

      <Suspense fallback={null}>
        <HomepageBuilders />
      </Suspense>

      {/* Luxury CTA Band */}
      <section className="bg-charcoal text-warm-white py-24 px-5 sm:px-8 text-center relative overflow-hidden dark:bg-card dark:border-y dark:border-border-main">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=2000&q=80')] bg-cover bg-center opacity-20" />
        <div className="relative z-10 max-w-3xl mx-auto">
          <h2 className="font-serif text-4xl sm:text-5xl mb-6">Looking to sell your premium property?</h2>
          <p className="text-gray-300 mb-10 text-lg dark:text-foreground/70">Connect with our luxury specialists to get the best value for your home.</p>
          <Link 
            href="/contact" 
            className="inline-block bg-champagne text-charcoal px-10 py-4 uppercase tracking-widest text-sm font-medium hover:bg-white transition-colors"
          >
            Contact Us
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-card px-5 py-16 text-foreground sm:px-8 mt-auto border-t border-border-main">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap justify-between gap-x-12 gap-y-10">
            <div>
              <Link href="/" className="font-serif text-2xl tracking-widest font-bold">
                RAON <span className="font-light text-champagne">ESTATE</span>
              </Link>
              <p className="mt-4 text-sm text-foreground/60 max-w-xs font-light leading-relaxed">
                Discover exceptional properties in Goa, Hyderabad, and Bengaluru. Your premium real estate partner.
              </p>
            </div>
            <nav aria-label="Footer">
              <h4 className="text-sm uppercase tracking-widest text-champagne mb-4">Quick Links</h4>
              <ul className="space-y-3 text-sm text-foreground/60 font-light">
                {footerLinks.map(({ href, label }) => (
                  <li key={href}><Link href={href} className="hover:text-champagne transition-colors">{label}</Link></li>
                ))}
              </ul>
            </nav>
            <address className="space-y-3 text-sm not-italic text-foreground/60 font-light">
              <h4 className="text-sm uppercase tracking-widest text-champagne mb-4">Contact</h4>
              <a href="mailto:contact@raonestate.com" className="block hover:text-champagne transition-colors">contact@raonestate.com</a>
              <a href="tel:+919876543210" className="block hover:text-champagne transition-colors">+91 98765 43210</a>
            </address>
          </div>
          <p className="mt-16 border-t border-border-main pt-8 text-sm text-foreground/40 font-light">
            © {new Date().getFullYear()} RAON ESTATE. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}