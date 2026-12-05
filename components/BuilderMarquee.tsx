"use client";

export default function BuilderMarquee({ builders }: { builders: string[] }) {
  // Duplicate the array to create a seamless infinite scroll effect
  const duplicatedBuilders = [...builders, ...builders];

  return (
    <section className="py-16 bg-warm-white border-t border-gray-200 overflow-hidden">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 mb-10">
        <h2 className="font-serif text-3xl text-charcoal sm:text-4xl text-center">
          Explore builders
        </h2>
        <p className="text-gray-500 font-light text-center mt-2">
          We partner with India's most trusted developers.
        </p>
      </div>

      <div className="relative flex overflow-x-hidden group">
        <div className="animate-marquee whitespace-nowrap flex space-x-8 py-4">
          {duplicatedBuilders.map((builder, index) => (
            <div 
              key={index}
              className="flex-shrink-0 w-64 h-24 border border-gray-200 flex items-center justify-center bg-white shadow-sm"
            >
              <span className="font-serif text-lg text-charcoal">{builder}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}