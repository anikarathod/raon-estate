import Image from "next/image";
import Link from "next/link";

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
  status?: string | null;
  category?: string | null;
  property_type?: string | null;
};

const propertyTypeLabels: Record<string, string> = {
  apartment: "Residential apartment",
  residential_apartment: "Residential apartment",
  luxury_villa: "Luxury villa",
  independent_house: "Independent house",
  residential_plot: "Residential plot",
  new_project: "New project",
};

const areaFormatter = new Intl.NumberFormat("en-IN");

export default function PropertyCard({ property }: { property: Property }) {
  const imageUrl = property.images?.find((image) => image?.trim())?.trim();
  const city = property.location_city?.trim();
  const locality = property.location_area?.trim();
  const price = property.price_label?.trim() || "Price on request";

  const status = property.status?.trim().replace(/[_-]+/g, " ");
  const type = property.property_type?.trim() || property.category?.trim() || "";
  const typeKey = type.toLowerCase().replace(/[\s-]+/g, "_");
  const typeLabel = propertyTypeLabels[typeKey] || type.replace(/[_-]+/g, " ");

  const specs = [
    property.bedrooms > 0 ? `${property.bedrooms} BHK` : null,
    property.bathrooms > 0
      ? `${property.bathrooms} ${property.bathrooms === 1 ? "bath" : "baths"}`
      : null,
    property.area_sqft > 0
      ? `${areaFormatter.format(property.area_sqft)} sq.ft`
      : null,
  ].filter(Boolean);

  return (
    <Link
      href={`/properties/${encodeURIComponent(property.slug)}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border-main bg-card text-card-foreground shadow-sm transition-shadow hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-champagne"
    >
      <div className="relative isolate aspect-square overflow-hidden bg-background">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt=""
            fill
            unoptimized
            className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full place-items-center text-sm text-foreground/50">
            Photo coming soon
          </div>
        )}

        {status && (
          <span className="absolute left-4 top-4 max-w-[calc(100%-2rem)] rounded-md bg-champagne px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-background shadow-md">
            {status}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        {(typeLabel || city) && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            {typeLabel && (
              <span className="text-xs font-semibold uppercase tracking-wider text-champagne">
                {typeLabel}
              </span>
            )}

            {city && (
              <span className="ml-auto rounded-full bg-background border border-border-main px-3 py-1 text-xs font-medium text-foreground/80">
                {city}
              </span>
            )}
          </div>
        )}

        <h3 className="text-xl font-serif leading-snug sm:text-2xl">
          {property.title}
        </h3>

        {locality && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-foreground/60">
            {locality}
          </p>
        )}

        <p className="mt-4 text-xl font-semibold tabular-nums sm:text-2xl text-foreground">
          {price}
        </p>

        {specs.length > 0 && (
          <div className="mt-auto pt-5">
            <ul
              aria-label="Property specifications"
              className="flex flex-wrap gap-x-5 gap-y-2 border-t border-border-main pt-4 text-sm text-foreground/60"
            >
              {specs.map((spec) => (
                <li key={spec}>{spec}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Link>
  );
}