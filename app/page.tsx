import Link from "next/link";
import { Suspense } from "react";
import { supabase } from "@/lib/supabase";
import PropertyCard from "@/components/PropertyCard";
import HeroSearch from "@/components/HeroSearch";
import Navbar from "@/components/Navbar";

const locations = [
  // Fixed the Hyderabad image to an actual cityscape!
  { city: "Goa", image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" },
  { city: "Hyderabad", image: "https://images.unsplash.com/photo-1572445271230-a78b5944a659?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" },
  { city: "Bengaluru", image: "https://images.unsplash.com/photo-1596176530529-78163a4f7af2?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" }
];

// 1. Featured Properties Component
async function FeaturedProperties() {
  const { data: featuredProperties } = await supabase
    .from("properties")
    .select("*")
    .eq("is_featured", true)
    .limit(3);

  const { data: fallbackProperties } = await supabase
    .from("properties")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(3);

  const displayProperties = (featuredProperties && featuredProperties.length > 0) 
    ? featuredProperties 
    : fallbackProperties;

  if (!displayProperties || displayProperties.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        No properties available yet. Add one in the admin dashboard!
      </div>
    );
  }

  // Added flex and justify-center so 1 or 2 properties center nicely
  return (
    <div className="flex flex-wrap justify-center gap-8">
      {displayProperties.map((property) => (
        <div key={property.id} className="w-full md:w-[calc(50%-1rem)] lg:w-[calc(33.333%-1.5rem)]">
          <PropertyCard property={property} />
        </div>
      ))}
    </div>
  );
}

// 2. Locations Component
async function ExploreLocations() {
  const { count: goaCount } = await supabase.from("properties").select("*", { count: 'exact', head: true }).eq("location_city", "Goa");
  const { count: hydCount } = await supabase.from("properties").select("*", { count: 'exact', head: true }).eq("location_city", "Hyderabad");
  const { count: blrCount } = await supabase.from("properties").select("*", { count: 'exact', head: true }).eq("location_city", "Bengaluru");

  const cityCounts: Record<string, number> = {
    "Goa": goaCount || 0,
    "Hyderabad": hydCount || 0,
    "Bengaluru": blrCount || 0
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
      {locations.map((loc) => (
        <Link key={loc.city} href={`/properties?city=${loc.city}`} className="group relative h-[500px] overflow-hidden block">
          <img 
            src={loc.image} 
            alt={loc.city}
            className="object-cover w-full h-full transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal/80 via-transparent to-transparent"></div>
          <div className="absolute bottom-8 left-8">
            <h3 className="text-3xl font-serif text-warm-white mb-2">{loc.city}</h3>
            <p className="text-champagne text-sm tracking-widest uppercase">
              {cityCounts[loc.city]} {cityCounts[loc.city] === 1 ? 'Property' : 'Properties'}
            </p>
          </div>
        </Link>
      ))}
    </div>
  );
}

// 3. Main Page Component
export default function Home() {
  return (
    <main className="min-h-screen flex flex-col font-sans">
      <Navbar />

      {/* Hero Section */}
      <section className="relative h-screen flex items-center justify-center">
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80')" }}
        >
          <div className="absolute inset-0 bg-charcoal/60"></div>
        </div>

        <div className="relative z-10 text-center px-4 max-w-4xl mt-12">
          <h1 className="text-5xl md:text-7xl font-serif text-warm-white mb-6 tracking-wide drop-shadow-lg">
            Discover Exceptional Properties
          </h1>
          <p className="text-lg md:text-xl text-beige/90 mb-12 tracking-widest font-light drop-shadow-md">
            Find Your Place. Build Your Future.
          </p>
          
          {/* Added a shadow to the search wrapper to make it pop */}
          <div className="shadow-2xl">
            <HeroSearch />
          </div>
        </div>
      </section>

      {/* Featured Properties */}
      <section className="py-24 px-8 bg-warm-white">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-end mb-12 border-b border-gray-100 pb-4">
            <div>
              <h2 className="text-4xl font-serif text-charcoal mb-2">Featured Properties</h2>
              <p className="text-gray-500 font-light">Curated selection of our finest real estate.</p>
            </div>
            <Link href="/properties" className="text-sm uppercase tracking-widest border-b border-charcoal pb-1 hover:text-champagne hover:border-champagne transition-all">
              View All
            </Link>
          </div>

          <Suspense fallback={<div className="h-64 flex items-center justify-center text-gray-400">Loading properties...</div>}>
            <FeaturedProperties />
          </Suspense>
        </div>
      </section>

      {/* Explore by Location */}
      <section className="py-24 px-8 bg-beige">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-serif text-charcoal mb-4">Explore by Location</h2>
            <p className="text-gray-500 font-light max-w-2xl mx-auto">
              Discover premium properties in India's most sought-after destinations.
            </p>
          </div>
          
          <Suspense fallback={<div className="h-64 flex items-center justify-center text-gray-400">Loading locations...</div>}>
            <ExploreLocations />
          </Suspense>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-charcoal text-warm-white py-16 px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12">
          <div className="col-span-1 md:col-span-2">
            <div className="text-2xl font-serif tracking-widest font-bold mb-6">
              RAON <span className="font-light">ESTATE</span>
            </div>
            <p className="text-gray-400 font-light max-w-sm mb-8">
              Discover exceptional properties in Goa, Hyderabad, and Bengaluru. Your premium real estate partner.
            </p>
          </div>
          
          <div>
            <h4 className="text-sm uppercase tracking-widest text-champagne mb-6">Quick Links</h4>
            <ul className="space-y-4 text-gray-400 font-light">
              <li><Link href="/properties" className="hover:text-white transition-colors">All Properties</Link></li>
              <li><Link href="/properties?category=new_project" className="hover:text-white transition-colors">New Projects</Link></li>
              <li><Link href="/about" className="hover:text-white transition-colors">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-white transition-colors">Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm uppercase tracking-widest text-champagne mb-6">Contact</h4>
            <ul className="space-y-4 text-gray-400 font-light">
              <li>contact@raonestate.com</li>
              <li>+91 98765 43210</li>
              <li className="pt-4">
                <Link href="/admin" className="text-xs text-gray-600 hover:text-champagne transition-colors uppercase tracking-wider">
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-16 pt-8 border-t border-gray-800 text-center text-sm text-gray-600 font-light">
          © {new Date().getFullYear()} RAON ESTATE. All rights reserved.
        </div>
      </footer>
    </main>
  );
}