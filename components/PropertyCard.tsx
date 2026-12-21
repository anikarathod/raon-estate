import Image from "next/image";
import Link from "next/link";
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

  // ========================================
  // PROPERTY ENQUIRY
  // ========================================

  return (
    <article className="group flex h-full w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border-main bg-card text-foreground shadow-sm transition-all duration-300 [@media(hover:hover)]:hover:border-brand-green-dark/30 [@media(hover:hover)]:hover:shadow-xl">

      {/* ========================================
          PROPERTY IMAGE
      ======================================== */}

      <div className="relative isolate aspect-[4/3] min-h-[190px] overflow-hidden bg-cream-dark">

        <Link
          href={propertyHref}
          prefetch={false}
          aria-label={`View ${property.title}`}
          className="absolute inset-0 block"
        >
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={property.title}
              fill
              unoptimized={!canOptimiseCover(imageUrl)}
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              quality={60}
              loading="lazy"
              className="object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105"
            />
          ) : (
            <div className="grid h-full place-items-center text-sm text-muted">
              Property Image Coming Soon
            </div>
          )}
        </Link>

      </div>

      {/* Integrated ribbon: no floating badge or price */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 bg-[#1D1945] px-4 py-3 text-xs font-semibold">
        <span className="flex items-center gap-2 text-[#E4C477]">
          {trending && (
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0">
              <path d="m3 17 6-6 4 4 8-8M15 7h6v6" />
            </svg>
          )}
          {trending ? "Trending Property" : typeLabel}
        </span>
        {builderName && <span className="min-w-0 break-words text-white">{builderName}</span>}
      </div>

      {/* ========================================
          PROPERTY INFORMATION
      ======================================== */}

      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5 lg:p-6">

        <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] font-semibold uppercase tracking-wide text-muted">
          <span>{typeLabel}</span>
          {possession && <span>· {possessionLabel}</span>}
        </div>
        {reraNumber && <p className="mb-2 break-all text-[10px] text-muted">RERA: {reraNumber}</p>}

        {/* PROPERTY TITLE */}

        <Link href={propertyHref} prefetch={false}>

          <h3 className="[overflow-wrap:anywhere] font-serif text-xl font-semibold leading-snug text-foreground transition-colors hover:text-brand-green-dark sm:text-2xl">
            {property.title}
          </h3>

        </Link>

        {/* ========================================
            LOCATION WITH MAP PIN
        ======================================== */}

        {location && (
          <div className="mt-2 flex items-start gap-2 text-sm text-muted">

            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="mt-0.5 shrink-0 text-brand-green-dark"
              aria-hidden="true"
            >
              <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>

            <span className="min-w-0 [overflow-wrap:anywhere]">
              {location}
            </span>

          </div>
        )}

        <div className="mt-auto pt-5">
          <div className="border-y border-border-main py-4">
            <p className="text-xs text-muted">Price</p>
            <p className="mt-1 break-words text-xl font-bold tabular-nums text-foreground">{price}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium text-foreground">
              {configuration && <span className="rounded-md border border-border-main bg-background px-2.5 py-1.5">{configuration}</span>}
              <span className="rounded-md border border-border-main bg-background px-2.5 py-1.5">{area === "On Request" ? "Size on Request" : area}</span>
            </div>
          </div>

          {/* ========================================
              ACTION BUTTONS
          ======================================== */}

          <div className="mt-4 grid grid-cols-1 gap-2 min-[375px]:grid-cols-2 sm:mt-6 sm:gap-3 [&>*]:min-w-0 [&>*]:w-full">

            {/* VIEW DETAILS */}

            <Link
              href={propertyHref}
              prefetch={false}
              className="flex min-h-12 items-center justify-center rounded-lg border border-[#1D1945] bg-[#1D1945] px-2 py-3 text-center text-xs font-semibold text-white transition-colors hover:bg-[#34305b] sm:text-sm"
            >
              View Details
            </Link>

            {/* ENQUIRE NOW */}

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
