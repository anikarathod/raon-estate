import { supabase } from "@/lib/supabase";
import { notFound } from "next/navigation";
import Link from "next/link";
import LeadForm from "@/components/LeadForm";
import Navbar from "@/components/Navbar";

export default async function PropertyDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  // 1. Await the params (Next.js 15/16 requirement)
  const { slug } = await params;

  // 2. Fetch the specific property based on the URL slug
  const { data: property, error } = await supabase
    .from("properties")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error || !property) {
    notFound(); // Shows the 404 page if property doesn't exist
  }

  // TypeScript fix: Tell TS that property is definitely not null here
  const validProperty = property as any;

  const imageUrl = validProperty.images?.[0] || "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80";

  return (
    <main className="min-h-screen bg-warm-white pb-24 font-sans">
      
      {/* Navbar wrapper */}
      <div className="bg-charcoal relative">
        <Navbar />
      </div>

      {/* Hero Image */}
      <div className="relative h-[60vh] w-full">
        <img 
          src={imageUrl} 
          alt={validProperty.title}
          className="object-cover w-full h-full"
        />
        <div className="absolute inset-0 bg-charcoal/30"></div>
        
        {/* Back Button */}
        <Link href="/properties" className="absolute top-8 left-8 bg-warm-white text-charcoal px-6 py-2 uppercase tracking-widest text-xs font-medium hover:bg-champagne transition-colors z-20">
          ← Back to Portfolio
        </Link>
      </div>

      <div className="max-w-7xl mx-auto px-8 -mt-16 relative z-10">
        <div className="flex flex-col lg:flex-row gap-12">
          
          {/* Left Column: Details */}
          <div className="flex-1 bg-warm-white p-8 md:p-12 shadow-xl border border-gray-100">
            <p className="text-champagne text-sm tracking-widest uppercase mb-2">
              {validProperty.location_area}, {validProperty.location_city}
            </p>
            <h1 className="text-4xl md:text-5xl font-serif text-charcoal mb-4">{validProperty.title}</h1>
            <p className="text-3xl font-light text-gray-600 mb-8">{validProperty.price_label}</p>

            {/* Specs Grid */}
            <div className="grid grid-cols-3 gap-4 border-y border-gray-200 py-6 mb-8 text-center">
              <div>
                <p className="text-2xl font-serif text-charcoal">{validProperty.bedrooms}</p>
                <p className="text-xs uppercase tracking-widest text-gray-500">Bedrooms</p>
              </div>
              <div className="border-x border-gray-200">
                <p className="text-2xl font-serif text-charcoal">{validProperty.bathrooms}</p>
                <p className="text-xs uppercase tracking-widest text-gray-500">Bathrooms</p>
              </div>
              <div>
                <p className="text-2xl font-serif text-charcoal">{validProperty.area_sqft}</p>
                <p className="text-xs uppercase tracking-widest text-gray-500">Sq. Ft.</p>
              </div>
            </div>

            {/* Description */}
            <h2 className="text-2xl font-serif text-charcoal mb-4">About this property</h2>
            <p className="text-gray-600 font-light leading-relaxed whitespace-pre-wrap">
              {validProperty.description || "No description provided."}
            </p>
          </div>

          {/* Right Column: Lead Capture Form */}
          <div className="w-full lg:w-[400px]">
            <div className="bg-charcoal text-warm-white p-8 sticky top-8">
              <h3 className="text-2xl font-serif mb-2">Interested in this property?</h3>
              <p className="text-gray-400 text-sm mb-6 font-light">Contact our luxury specialists for a private viewing.</p>
              
              <LeadForm propertyId={validProperty.id} />
            </div>
          </div>

        </div>
      </div>
    </main>
  );
}