import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BedDouble, Building2, MapPin, Ruler, TrendingUp } from "lucide-react";
import PropertyCardEnquiry from "@/components/PropertyCardEnquiry";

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

  configuration?: string | null;
  min_area_sqft?: number | string | null;
  max_area_sqft?: number | string | null;
  status?: string | null;
  category?: string | null;
  property_type?: string | null;
  possession_status?: string | null;

  builder_id?: string | null;
  builder_name?: string | null;
  builder_logo_url?: string | null;
  rera_number?: string | null;

  builders?:
    | { name: string; logo_url?: string | null }
    | { name: string; logo_url?: string | null }[]
    | null;
};

const propertyTypeLabels: Record<string, string> = {
  apartment: "Apartment",
  residential_apartment: "Apartment",
  villa: "Villa",
  luxury_villa: "Luxury Villa",
  gated_villa: "Gated Villa",
  independent_house: "Independent House",
  plot: "Residential Plot",
  residential_plot: "Residential Plot",
  commercial: "Commercial Property",
  new_project: "New Project",
};

const possessionLabels: Record<string, string> = {
  ready_to_move: "Ready to Move",
  under_construction: "Under Construction",
  new_launch: "New Launch",
  pre_launch: "Pre-Launch",
  upcoming: "Upcoming",
};

const areaFormatter = new Intl.NumberFormat("en-IN");

function formatLabel(value: string) {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

// Match the image sources explicitly allowed by next.config.ts.
// Other sources retain their previous direct-loading behaviour.
function canOptimiseCover(value: string): boolean {
  if (value.startsWith("/") && !value.startsWith("//")) {
    return true;
  }

  try {
    const source = new URL(value);

    if (
      source.protocol !== "https:" ||
      source.username ||
      source.password ||
      source.port !== ""
    ) {
      return false;
    }

    if (
      source.hostname === "images.unsplash.com" &&
      source.pathname.startsWith("/photo-")
    ) {
      return true;
    }

    const configured = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!configured) return false;

    const supabase = new URL(configured);
    return (
      source.host === supabase.host &&
      source.pathname.startsWith("/storage/v1/object/public/") &&
      source.search === ""
    );
  } catch {
    return false;
  }
}

export default function PropertyCard({
  property,
  trending = false,
}: {
  property: Property;
  trending?: boolean;
}) {
  // ========================================
  // PROPERTY INFORMATION
  // ========================================

  const imageUrl = property.images
    ?.find((image) => image?.trim())
    ?.trim();

  const city =
    property.location_city?.trim() === "Bengaluru"
      ? "Bangalore"
      : property.location_city?.trim();

  const locality = property.location_area?.trim();

  const location = [locality, city]
    .filter(Boolean)
    .join(", ");

  const price =
    property.price_label?.trim() || "Price on Request";

  const type =
    property.property_type?.trim() ||
    property.category?.trim() ||
    "";

  const typeKey = type
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  const typeLabel =
    propertyTypeLabels[typeKey] ||
    formatLabel(type) ||
    "Property";

  // ========================================
  // BUILDER DETAILS
  // ========================================

  const relatedBuilder = Array.isArray(property.builders)
    ? property.builders[0]
    : property.builders;

  const builderName =
    property.builder_name?.trim() ||
    relatedBuilder?.name?.trim() ||
    "";

  const builderLogo =
    relatedBuilder?.logo_url?.trim() ||
    property.builder_logo_url?.trim() ||
    null;

  // ========================================
  // RERA NUMBER
  // ========================================

  const reraNumber =
    property.rera_number?.trim() || "";

  // ========================================
  // POSSESSION STATUS
  // ========================================

  const possession =
    property.possession_status?.trim() || "";

  const possessionKey = possession
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  const possessionLabel =
    possessionLabels[possessionKey] ||
    formatLabel(possession) ||
    "On Request";

  const minArea = Number(property.min_area_sqft);
  const maxArea = Number(property.max_area_sqft);
  const validArea = (value: number) => Number.isFinite(value) && value > 0;
  const area = validArea(minArea) && validArea(maxArea) && maxArea > minArea
    ? `${areaFormatter.format(minArea)}–${areaFormatter.format(maxArea)} Sq. Ft.`
    : validArea(minArea) || validArea(maxArea)
      ? `${areaFormatter.format(validArea(minArea) ? minArea : maxArea)} Sq. Ft.`
      : validArea(Number(property.area_sqft))
        ? `${areaFormatter.format(Number(property.area_sqft))} Sq. Ft.`
        : "On Request";

  const configuration = property.configuration?.trim() ||
    (Number(property.bedrooms) > 0 ? `${property.bedrooms} BHK` : "");

  const propertyHref =
    `/properties/${encodeURIComponent(property.slug)}`;

  const possessionTone =
    possessionKey === "ready_to_move"
      ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
      : possessionKey === "under_construction"
        ? "bg-amber-50 text-amber-900 ring-amber-200"
        : "bg-[#F1EEE6] text-[#66522D] ring-[#E0D7C5]";

  const isPlot = ["plot", "residential_plot"].includes(typeKey);
  const isCommercial = typeKey === "commercial";

  return (
    <article className="raon-property-card group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-border-main bg-card sm:rounded-2xl text-foreground shadow-sm transition-[border-color,box-shadow] duration-300 [@media(hover:hover)]:hover:shadow-xl [@media(hover:hover)]:hover:border-[#CBAA6C]">
      {/* COVER: existing optimized image loading and property link */}
      <div className="raon-card-cover relative isolate aspect-[16/9] overflow-hidden bg-cream-dark sm:aspect-[16/10]">
        <Link
          href={propertyHref}
          prefetch={false}
          aria-label={`View ${property.title}`}
          className="absolute inset-0 block focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#CBAA6C]"
        >
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={property.title}
              fill
              unoptimized={!canOptimiseCover(imageUrl)}
              sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
              quality={60}
              loading="lazy"
              className="object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-[1.035]"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-muted">
              <Building2 size={28} strokeWidth={1.4} aria-hidden="true" />
              Property Image Coming Soon
            </div>
          )}
        </Link>
      </div>

      {/* Integrated ribbon: category and builder, not floating over the image */}
      <div className="raon-card-ribbon flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-0.5 bg-[#102238] px-2.5 py-1.5 text-[10px] sm:gap-x-3 sm:gap-y-1 sm:px-4 sm:py-2.5 sm:text-[11px] font-semibold">
        <span className="flex min-w-0 items-center gap-1.5 text-[#E4C477]">
          {trending && <TrendingUp size={14} className="shrink-0" aria-hidden="true" />}
          <span className="[overflow-wrap:anywhere]">
            {trending ? `Trending · ${typeLabel}` : typeLabel}
          </span>
        </span>
        {builderName && (
          <span className="min-w-0 text-white/90 [overflow-wrap:anywhere]">
            {builderName}
          </span>
        )}
      </div>

      <div className="raon-card-body flex min-w-0 flex-1 flex-col gap-2 p-2.5 sm:gap-3 sm:p-5">
        {/* STATUS */}
        <div className="raon-card-status flex flex-wrap items-center justify-between gap-1.5 text-[10px] font-semibold sm:gap-2">
          {possession ? (
            <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 ring-1 sm:gap-1.5 sm:px-2 sm:py-1 ring-inset ${possessionTone}`}>
              <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
              {possessionLabel}
            </span>
          ) : (
            <span className="text-muted">Possession on Request</span>
          )}
          <span className="raon-card-sale uppercase tracking-wider text-muted">For Sale</span>
        </div>

        {/* TITLE AND LOCATION */}
        <div className="min-w-0">
          <Link
            href={propertyHref}
            prefetch={false}
            className="block rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#CBAA6C]"
          >
            <h3 className="raon-card-title font-serif text-base min-[375px]:text-lg font-semibold leading-tight text-foreground transition-colors [overflow-wrap:anywhere] hover:text-brand-green-dark sm:text-2xl">
              {property.title}
            </h3>
          </Link>
          {location && (
            <p className="raon-card-location mt-1 sm:mt-2 flex min-w-0 items-start gap-1.5 text-xs leading-relaxed text-muted sm:text-sm">
              <MapPin size={16} strokeWidth={1.7} className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A88949] sm:h-4 sm:w-4" aria-hidden="true" />
              <span className="[overflow-wrap:anywhere]">{location}</span>
            </p>
          )}
        </div>

        {/* Keep details and actions aligned across rows, even if titles differ. */}
        <div className="raon-card-bottom mt-auto flex flex-col gap-2 pt-1 sm:gap-3">
          <div className="raon-card-pricing rounded-lg border border-border-main bg-background px-2 py-2 sm:rounded-xl sm:px-4 sm:py-3">
            <p className="raon-card-price-label text-[10px] font-semibold uppercase tracking-wide text-muted">
              Price
            </p>
            <p className="raon-card-price mt-0.5 sm:mt-1 font-serif text-base min-[375px]:text-lg font-bold leading-tight text-foreground tabular-nums [overflow-wrap:anywhere] sm:text-2xl">
              {price}
            </p>

            {/* Only show configuration if provided; never invent data. */}
            <div className={`raon-card-specs mt-2 grid gap-1.5 border-t border-border-main pt-2 sm:mt-3 sm:gap-2 sm:pt-3 ${configuration ? "grid-cols-[repeat(auto-fit,minmax(min(100%,88px),1fr))] sm:grid-cols-2" : "grid-cols-1"}`}>
              {configuration && (
                <div className="flex min-w-0 items-start gap-1 sm:gap-2">
                  {isPlot || isCommercial ? (
                    <Building2 size={18} strokeWidth={1.6} className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A88949] sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
                  ) : (
                    <BedDouble size={18} strokeWidth={1.6} className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A88949] sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <p className="raon-card-spec-label text-[10px] leading-tight text-muted [overflow-wrap:anywhere]">Configuration</p>
                    <p className="mt-0.5 text-xs font-semibold leading-snug [overflow-wrap:anywhere]">
                      {configuration}
                    </p>
                  </div>
                </div>
              )}
              <div className="flex min-w-0 items-start gap-1 sm:gap-2">
                <Ruler size={18} strokeWidth={1.6} className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A88949] sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="raon-card-spec-label text-[10px] leading-tight text-muted [overflow-wrap:anywhere]">Size</p>
                  <p className="mt-0.5 text-xs font-semibold leading-snug [overflow-wrap:anywhere]">
                    {area}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {reraNumber && (
            <p className="raon-card-rera text-[10px] leading-relaxed text-muted [overflow-wrap:anywhere]">
              <span className="font-semibold">RERA:</span> {reraNumber}
            </p>
          )}

          {/* Existing enquiry component and its exact prop contract are preserved. */}
          <div className="raon-card-actions grid grid-cols-[repeat(auto-fit,minmax(min(100%,96px),1fr))] gap-1.5 sm:grid-cols-2 sm:gap-2 [&>*]:min-w-0 [&>*]:w-full">
            <Link
              href={propertyHref}
              prefetch={false}
              className="inline-flex min-h-11 items-center justify-center gap-1 rounded-lg border border-[#102238] bg-[#102238] px-1.5 py-2 sm:gap-1.5 sm:px-2.5 sm:py-2.5 text-center text-xs font-semibold text-white transition-colors hover:border-[#253B51] hover:bg-[#253B51] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CBAA6C] sm:text-sm"
            >
              View Details
              <ArrowUpRight size={14} className="hidden shrink-0 text-[#E4C477] sm:inline-block" aria-hidden="true" />
            </Link>
            <PropertyCardEnquiry
              propertyId={String(property.id)}
              propertyName={property.title}
              city={property.location_city || undefined}
              location={location || undefined}
              price={price}
              image={imageUrl}
              builderName={builderName || undefined}
              builderLogo={builderLogo}
            />
          </div>
        </div>
      </div>
    </article>
  );
}
