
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
  rera_number?: string | null;

  builders?:
    | { name: string }
    | { name: string }[]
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

export default function PropertyCard({
  property,
}: {
  property: Property;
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
  // BUILDER NAME
  // ========================================

  const relatedBuilder = Array.isArray(property.builders)
    ? property.builders[0]?.name
    : property.builders?.name;

  const builderName =
    property.builder_name?.trim() ||
    relatedBuilder?.trim() ||
    "";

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
          aria-label={`View ${property.title}`}
          className="absolute inset-0 block"
        >
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={property.title}
              fill
              unoptimized
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105"
            />
          ) : (
            <div className="grid h-full place-items-center text-sm text-muted">
              Property Image Coming Soon
            </div>
          )}
        </Link>

        {/* IMAGE OVERLAY */}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-black/10"
        />

        {/* ========================================
            TOP PROPERTY BADGES
        ======================================== */}

        <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-start gap-1.5 sm:inset-x-4 sm:top-4">

          {/* PROPERTY TYPE */}

          <span className="max-w-full break-words rounded-full bg-brand-yellow px-2 py-1.5 text-[10px] sm:px-3 sm:py-2 font-bold uppercase tracking-wide text-brand-navy shadow-md">
            {typeLabel}
          </span>

          {/* BUILDER NAME */}

          {builderName && (
            <span className="max-w-full break-words rounded-full bg-brand-navy px-2 py-1.5 text-[10px] sm:px-3 sm:py-2 font-semibold uppercase tracking-wide text-white shadow-md">
              {builderName}
            </span>
          )}

          {/* RERA NUMBER */}

          {reraNumber && (
            <span className="max-w-full break-all rounded-full bg-brand-green-dark px-2 py-1.5 text-[10px] sm:px-3 sm:py-2 font-semibold tracking-wide text-white shadow-md">
              RERA: {reraNumber}
            </span>
          )}

        </div>

        {/* ========================================
            FLOATING PRICE
        ======================================== */}

        <div className="pointer-events-none absolute bottom-4 right-3 z-10 max-w-[calc(100%_-_1.5rem)] sm:right-4">

          <div className="rounded-full border border-white/80 bg-white px-4 py-2.5 text-right shadow-lg">

            <p className="[overflow-wrap:anywhere] text-sm font-bold tabular-nums text-brand-navy sm:text-base">
              {price}
            </p>

          </div>

        </div>

      </div>

      {/* ========================================
          PROPERTY INFORMATION
      ======================================== */}

      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5 lg:p-6">

        {/* PROPERTY TITLE */}

        <Link href={propertyHref}>

          <h3 className="[overflow-wrap:anywhere] font-serif text-xl sm:min-h-[52px] font-semibold leading-snug text-brand-navy transition-colors hover:text-brand-green-dark sm:text-2xl">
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

        {/* ========================================
            PROPERTY CONFIGURATION
        ======================================== */}

        {configuration && (
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="max-w-full [overflow-wrap:anywhere] rounded-md border border-border-main bg-background px-3 py-1.5 text-xs font-medium text-brand-navy">
              {configuration}
            </span>
          </div>
        )}

        {/* ========================================
            PROPERTY SPECIFICATIONS
        ======================================== */}

        <div className="mt-auto pt-4 sm:pt-6">

          <div className="grid grid-cols-3 divide-x divide-border-main border-y border-border-main py-3 text-center sm:py-5">

            {/* DIMENSIONS */}

            <div className="min-w-0 px-1.5">

              <p className="mb-2 text-[9px] font-medium uppercase tracking-wide text-muted sm:text-[10px]">
                Dimensions
              </p>

              <p className="[overflow-wrap:anywhere] text-xs font-semibold leading-relaxed text-brand-navy sm:text-sm">
                {area}
              </p>

            </div>

            {/* POSSESSION */}

            <div className="min-w-0 px-1.5">

              <p className="mb-2 text-[9px] font-medium uppercase tracking-wide text-muted sm:text-[10px]">
                Possession
              </p>

              <p className="[overflow-wrap:anywhere] text-xs font-semibold leading-relaxed text-brand-navy sm:text-sm">
                {possessionLabel}
              </p>

            </div>

            {/* PROPERTY TYPE */}

            <div className="min-w-0 px-1.5">

              <p className="mb-2 text-[9px] font-medium uppercase tracking-wide text-muted sm:text-[10px]">
                Type
              </p>

              <p className="[overflow-wrap:anywhere] text-xs font-semibold leading-relaxed text-brand-navy sm:text-sm">
                {typeLabel}
              </p>

            </div>

          </div>

          {/* ========================================
              ACTION BUTTONS
          ======================================== */}

          <div className="mt-4 grid grid-cols-1 gap-2 min-[375px]:grid-cols-2 sm:mt-6 sm:gap-3 [&>*]:min-w-0 [&>*]:w-full">

            {/* VIEW DETAILS */}

            <Link
              href={propertyHref}
              className="flex min-h-12 items-center justify-center rounded-full border border-brand-green-dark px-2 py-3 text-center text-xs font-semibold text-brand-green-dark transition-all duration-300 hover:bg-brand-green-dark hover:text-white sm:text-sm"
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
            />

          </div>

        </div>

      </div>

    </article>
  );
}
