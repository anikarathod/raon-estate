import Link from "next/link";

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-warm-white pt-32 pb-24">
      
      {/* Header Section */}
      <section className="px-8 max-w-7xl mx-auto text-center mb-24">
        <p className="text-champagne text-sm tracking-widest uppercase mb-4">Our Story</p>
        <h1 className="text-5xl md:text-7xl font-serif text-charcoal mb-8 leading-tight">
          Redefining Luxury Real Estate
        </h1>
        <p className="text-xl text-gray-500 font-light max-w-3xl mx-auto leading-relaxed">
          RAON ESTATE is a premier real estate advisory firm specializing in the acquisition and sale of exceptional properties across Goa, Hyderabad, and Bengaluru.
        </p>
      </section>

      {/* Image & Text Split */}
      <section className="px-8 max-w-7xl mx-auto mb-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="h-[600px]">
            <img 
              src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80" 
              alt="Luxury Interior" 
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h2 className="text-4xl font-serif text-charcoal mb-6">A Legacy of Excellence</h2>
            <p className="text-gray-600 font-light leading-relaxed mb-6">
              We believe that finding a home is more than a transaction; it is a curation of lifestyle, architecture, and investment. Our team brings decades of combined experience in the high-end real estate market.
            </p>
            <p className="text-gray-600 font-light leading-relaxed mb-6">
              Whether you are looking for a serene villa in Assagao, a sky-high penthouse in Jubilee Hills, or a modern estate in Whitefield, we provide discreet, highly personalized service to help you find your place and build your future.
            </p>
            <div className="grid grid-cols-2 gap-8 mt-12 pt-8 border-t border-gray-200">
              <div>
                <p className="text-4xl font-serif text-charcoal mb-2">₹500Cr+</p>
                <p className="text-sm text-champagne uppercase tracking-widest">Properties Sold</p>
              </div>
              <div>
                <p className="text-4xl font-serif text-charcoal mb-2">100%</p>
                <p className="text-sm text-champagne uppercase tracking-widest">Client Satisfaction</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-charcoal text-warm-white py-24 px-8 text-center">
        <h2 className="text-4xl font-serif mb-6">Let us find your next masterpiece.</h2>
        <p className="text-gray-400 font-light mb-10 max-w-xl mx-auto">Our specialists are ready to guide you through the most exclusive real estate opportunities.</p>
        <Link href="/properties" className="inline-block border border-warm-white px-10 py-4 uppercase tracking-widest text-sm hover:bg-warm-white hover:text-charcoal transition-all duration-300">
          View Portfolio
        </Link>
      </section>

    </main>
  );
}