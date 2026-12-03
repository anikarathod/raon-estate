import Link from "next/link";
import { supabase } from "@/lib/supabase";
import PropertyCard from "@/components/PropertyCard";
import Navbar from "@/components/Navbar";

export default async function PropertiesPage({ searchParams }: { searchParams: { city?: string, category?: string } }) {
  // 1. Start building the query
  let query = supabase.from("properties").select("*").order("created_at", { ascending: false });

  // 2. Add filters if they exist in the URL
  if (searchParams.city) {
    query = query.eq("location_city", searchParams.city);
  }
  
  if (searchParams.category) {
    query = query.eq("category", searchParams.category);
  }

  // 3. Execute query
  const { data: properties, error } = await query;

  if (error) {
    console.error("Error fetching properties:", error);
  }

  return (
    <main className="min-h-screen bg-warm-white pb-24 font-sans">
      {/* Add the Navbar here so users can navigate on this page too */}
      <div className="bg-charcoal relative">
        <Navbar />
      </div>

      <div className="max-w-7xl mx-auto px-8 pt-16">
        
        <div className="mb-12 border-b border-gray-200 pb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
          <div>
            <h1 className="text-5xl font-serif text-charcoal mb-4">
              {searchParams.city ? `Properties in ${searchParams.city}` : "Our Portfolio"}
            </h1>
            <p className="text-gray-500 font-light text-lg">
              Browse our exclusive collection of premium properties across India.
            </p>
          </div>
          {(searchParams.city || searchParams.category) && (
            <Link href="/properties" className="text-sm uppercase tracking-widest text-champagne border-b border-champagne pb-1 hover:text-charcoal hover:border-charcoal transition-all">
              Clear Filters
            </Link>
          )}
        </div>

        {properties && properties.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {properties.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        ) : (
          <div className="text-center py-24 bg-beige border border-gray-200">
            <h3 className="text-2xl font-serif text-charcoal mb-2">No Properties Found</h3>
            <p className="text-gray-500 font-light mb-6">Try adjusting your search filters.</p>
            <Link href="/properties" className="bg-charcoal text-warm-white px-6 py-3 uppercase tracking-widest text-sm hover:bg-champagne transition-colors">
              View All Properties
            </Link>
          </div>
        )}

      </div>
    </main>
  );
}