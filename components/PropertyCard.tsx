import Link from "next/link";

// Define the shape of our property data
export type Property = {
  id: string;
  title: string;
  slug: string;
  location_city: string;
  location_area: string;
  price_label: string;
  bedrooms: number;
  bathrooms: number;
  area_sqft: number;
  images: string[];
};

export default function PropertyCard({ property }: { property: Property }) {
  // Fallback image if none exists
  const imageUrl = property.images?.[0] || "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80";

  return (
    <Link href={`/properties/${property.slug}`} className="group cursor-pointer block">
      <div className="relative h-[400px] overflow-hidden mb-4 bg-gray-200">
        <img 
          src={imageUrl} 
          alt={property.title}
          className="object-cover w-full h-full transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute top-4 right-4 bg-charcoal text-warm-white px-4 py-2 text-sm tracking-wider font-medium">
          {property.price_label || "Price on Request"}
        </div>
      </div>
      <div>
        <p className="text-champagne text-sm tracking-widest uppercase mb-1">
          {property.location_area}, {property.location_city}
        </p>
        <h3 className="text-2xl font-serif text-charcoal mb-3">{property.title}</h3>
        <div className="flex space-x-6 text-sm text-gray-500 font-light border-t border-gray-200 pt-3">
          <span>{property.bedrooms} Beds</span>
          <span>{property.bathrooms} Baths</span>
          <span>{property.area_sqft} sq.ft</span>
        </div>
      </div>
    </Link>
  );
}