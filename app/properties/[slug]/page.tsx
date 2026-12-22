import { Suspense } from "react";
import { supabase } from "@/lib/supabase";
import { notFound } from "next/navigation";
import Link from "next/link";

import LeadForm from "@/components/LeadForm";
import PropertyGallery from "@/components/PropertyGallery";
import PropertyAmenities from "@/components/PropertyAmenities";
import PropertyFloorPlans from "@/components/PropertyFloorPlans";
import PropertyBrochure from "@/components/PropertyBrochure";
import PropertyLocation from "@/components/PropertyLocation";
import PropertyHighlights from "@/components/PropertyHighlights";
import SiteVisitForm from "@/components/SiteVisitForm";
import SimilarProperties from "@/components/SimilarProperties";
import PropertyEnquiryPopup from "@/components/PropertyEnquiryPopup";
import PropertyEnquiryButton from "@/components/PropertyEnquiryButton";

export const dynamic = "force-dynamic";

type PropertyDetailPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

const categoryLabels: Record<string, string> = {
  apartment: "Apartment",
  villa: "Luxury Villa",
  independent_house: "Independent House",
  plot: "Residential Plot",
  commercial: "Commercial Property",
  new_project: "New Project",
};

const possessionLabels: Record<string, string> = {
  ready_to_move: "Ready to Move",
  under_construction: "Under Construction",
  new_launch: "New Launch",
  available: "Available",
  upcoming: "Upcoming",
  sold: "Sold",
};

// ========================================
// ARRAY HELPERS
// ========================================

function getStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter(
      (item): item is string =>
        typeof item === "string" &&
        item.trim().length > 0
    )
    .map((item) => item.trim());
}

function getText(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }

  if (typeof value === "number") {
    return String(value);
  }

  return "";
}

function validBrochurePath(path: string): boolean {
  return (
    path.length > 0 &&
    path.length <= 500 &&
    /^[a-zA-Z0-9_./-]+\.pdf$/i.test(path) &&
    !path.startsWith("/") &&
    !path.split("/").some(
      (part) =>
        part === "" ||
        part === "." ||
        part === ".."
    )
  );
}

function getBrochureSummaries(value: unknown, legacy: unknown) {
  const documents: { id: string; name: string }[] = [];
  const seenPaths = new Set<string>();
  const seenIds = new Set<string>();
  const clean = (item: unknown) => typeof item === "string" ? item.trim() : "";
  for (const entry of Array.isArray(value) ? value : []) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const item = entry as Record<string, unknown>;
    const path = clean(item.path);
    const id = clean(item.id);
    if (!validBrochurePath(path) || !id || seenPaths.has(path) || seenIds.has(id)) continue;
    seenPaths.add(path);
    seenIds.add(id);
    documents.push({ id, name: clean(item.name).slice(0, 150) || "Project Brochure" });
  }
  if (!documents.length && validBrochurePath(clean(legacy))) {
    documents.push({ id: "legacy", name: "Project Brochure" });
  }
  return documents;
}

function getCoordinate(value: unknown): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

function getFloorPlans(value: unknown) {
  if (!Array.isArray(value)) return [];

  return value
    .filter(
      (item) =>
        item &&
        typeof item === "object" &&
        !Array.isArray(item)
    )
    .map((item, index) => ({
      id: `floor-plan-${index}`,
      configuration:
        getText(item.configuration) ||
        getText(item.title) ||
        "Floor Plan",
      area: getText(item.area),
      price: getText(item.price),
      hasImage: Boolean(getText(item.image)),
      description: getText(item.description),
    }));
}

function getHighlights(value: unknown) {
  if (!Array.isArray(value)) return [];

  return value
    .filter(
      (item) =>
        item &&
        typeof item === "object" &&
        !Array.isArray(item)
    )
    .map((item) => ({
      label: getText(item.label),
      value: getText(item.value),
      icon: getText(item.icon),
    }))
    .filter((item) => item.label && item.value);
}

function getNearbyPlaces(value: unknown) {
  if (!Array.isArray(value)) return [];

  return value
    .filter(
      (item) =>
        item &&
        typeof item === "object" &&
        !Array.isArray(item)
    )
    .map((item) => ({
      name: getText(item.name),
      distance: getText(item.distance),
      category: getText(item.category),
    }))
    .filter((item) => item.name);
}

// ========================================
// PROPERTY SPECIFICATION ICONS
// ========================================

function SpecIcon({ type }: { type: string }) {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {type === "bed" && (
        <path d="M3 18v-7m18 7v-7M3 14h18M5 14V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7M8 14v-3h8v3" />
      )}

      {type === "bath" && (
        <path d="M3 12h18v3a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5v-3ZM5 12V5a2 2 0 0 1 4 0v1M8 20l-1 2m9-2 1 2" />
      )}

      {type === "area" && (
        <>
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="2"
          />

          <path d="m8 16 8-8M11 8h5v5" />
        </>
      )}
    </svg>
  );
}

type BuilderDetails = {
  id: string;
  name: string;
  logo_url: string | null;
};

function readActiveBuilder(value: unknown): BuilderDetails | null {
  const candidate: unknown = Array.isArray(value) ? value[0] : value;
  if (!candidate || typeof candidate !== "object") return null;
  const item = candidate as Record<string, unknown>;

  if (item.is_active !== true || typeof item.id !== "string" ||
      typeof item.name !== "string") {
    return null;
  }

  return {
    id: item.id,
    name: item.name,
    logo_url: typeof item.logo_url === "string" ? item.logo_url : null,
  };
}

async function loadPropertyAndBuilder(slug: string) {
  // The default embedded relation is a left join: properties without
  // an active/visible builder remain available as before.
  const joined = await supabase
    .from("properties")
    .select("*, related_builder:builders(id, name, logo_url, is_active)")
    .eq("slug", slug)
    .eq("listing_type", "buy")
    .maybeSingle();

  if (!joined.error) {
    if (!joined.data) notFound();

    const { related_builder, ...property } = joined.data;
    return { property, builder: readActiveBuilder(related_builder) };
  }

  // Fall back to the previously working standalone queries if the
  // relationship is unavailable, ambiguous, or cannot be queried.
  console.warn("Property relationship query failed; using fallback:", joined.error.message);

  const { data: property, error } = await supabase
    .from("properties")
    .select("*")
    .eq("slug", slug)
    .eq("listing_type", "buy")
    .single();

  if (error || !property) notFound();

  let builder: BuilderDetails | null = null;

  if (property.builder_id) {
    const { data: builderData, error: builderError } = await supabase
      .from("builders")
      .select("id, name, logo_url")
      .eq("id", property.builder_id)
      .eq("is_active", true)
      .maybeSingle();

    if (!builderError && builderData) builder = builderData;
  }

  return { property, builder };
}

function SimilarPropertiesLoading() {
  return (
    <section aria-busy="true" className="min-w-0">
      <p role="status" className="mb-4 text-sm text-[#687085]">
        Loading similar properties…
      </p>
      <div
        aria-hidden="true"
        className="grid grid-cols-1 gap-4 motion-safe:animate-pulse sm:grid-cols-2 xl:grid-cols-3"
      >
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="overflow-hidden rounded-2xl border border-border-main bg-white">
            <div className="aspect-[4/3] bg-foreground/10" />
            <div className="space-y-3 p-5">
              <div className="h-5 w-3/4 rounded bg-foreground/10" />
              <div className="h-4 w-1/2 rounded bg-foreground/10" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ========================================
// MAIN PROPERTY PAGE
// ========================================

export default async function PropertyDetailPage({
  params,
}: PropertyDetailPageProps) {
  const { slug } = await params;

  // Fetch the property and its developer together when the database
  // exposes the foreign-key relationship. Preserve the original query as
  // a fallback for databases without an unambiguous relationship.
  const { property, builder } = await loadPropertyAndBuilder(slug);

  // ========================================
  // PREPARE PROPERTY DATA
  // ========================================

  const propertyId = String(property.id);

  const propertyName =
    getText(property.title) || "Property";

  const databaseCity = getText(property.location_city);

  const city =
    databaseCity === "Bengaluru"
      ? "Bangalore"
      : databaseCity;

  const locality = getText(property.location_area);

  const location = [locality, city]
    .filter(Boolean)
    .join(", ");

  const category =
    categoryLabels[property.category] || "Property";

  const price =
    getText(property.price_label) || "Price on Request";

  const images = getStringArray(property.images);

  const amenities = getStringArray(property.amenities);

  const sellingPoints = getStringArray(
    property.selling_points
  );

  const floorPlans = getFloorPlans(property.floor_plans);

  const highlights = getHighlights(property.highlights);

  const nearbyPlaces = getNearbyPlaces(
    property.nearby_places
  );

  const brochures = getBrochureSummaries(property.brochures, property.brochure_url);

  const reraNumber = getText(property.rera_number);

  const address = getText(property.address);

  const latitude = getCoordinate(property.latitude);

  const longitude = getCoordinate(property.longitude);

  const rawStatus = getText(
    property.possession_status ??
      property.possession ??
      property.status
  )
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  const possession =
    possessionLabels[rawStatus] ||
    rawStatus.replace(/_/g, " ");

  const builderHref = builder
    ? `/properties?builder=${encodeURIComponent(builder.name)}`
    : "/properties";

  const cityHref = databaseCity
    ? `/properties?city=${encodeURIComponent(databaseCity)}`
    : "/properties";

  const whatsappMessage = encodeURIComponent(
    `Hi Raon Estate, I am interested in ${propertyName} in ${location}. Please share pricing, availability and site visit details.`
  );

  const whatsappHref =
    `https://wa.me/916305370324?text=${whatsappMessage}`;

  // PROPERTY SPECIFICATIONS

  const specs = [
    {
      label: "Bedrooms",
      value: property.bedrooms,
      icon: "bed",
    },
    {
      label: "Bathrooms",
      value: property.bathrooms,
      icon: "bath",
    },
    {
      label: "Sq. Ft.",
      value: property.area_sqft,
      icon: "area",
    },
  ].filter(
    (spec) =>
      spec.value !== null &&
      spec.value !== undefined &&
      Number(spec.value) > 0
  );

  const hasHighlights =
    highlights.length > 0 ||
    sellingPoints.length > 0 ||
    Boolean(reraNumber);

  const hasLocation = nearbyPlaces.length > 0;

  // ========================================
  // SECTION NAVIGATION
  // ========================================

  const sections = [
    { label: "Overview", id: "overview", show: true },
    {
      label: "Highlights",
      id: "highlights",
      show: hasHighlights,
    },
    {
      label: "Amenities",
      id: "amenities",
      show: amenities.length > 0,
    },
    {
      label: "Floor Plans",
      id: "floor-plans",
      show: floorPlans.length > 0,
    },
    {
      label: "Nearby Landmarks",
      id: "location",
      show: hasLocation,
    },
    {
      label: brochures.length > 1 ? "Brochures" : "Brochure",
      id: "brochure",
      show: true,
    },
    {
      label: "Site Visit",
      id: "site-visit",
      show: true,
    },
  ].filter((section) => section.show);

  // ========================================
  // PAGE DESIGN
  // ========================================

  return (
    <main className="min-h-dvh min-w-0 bg-background pb-[calc(7rem+env(safe-area-inset-bottom,0px))] font-sans text-[#1D1945] xl:pb-16">

      {/* AUTOMATIC ENQUIRY POPUP */}

      <PropertyEnquiryPopup
        propertyId={propertyId}
        propertyName={propertyName}
        city={city}
        location={location}
        price={price}
        image={images[0]}
        builderName={builder?.name}
        builderLogo={builder?.logo_url?.trim() || null}
        delay={2000}
      />

      <div className="mx-auto w-full min-w-0 max-w-7xl px-4 pt-4 sm:px-8 sm:pt-10">

        {/* BREADCRUMB */}

        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex flex-wrap sm:mb-7 items-center gap-2 text-xs text-[#687085] sm:text-sm"
        >
          <Link
            href="/"
            className="transition-colors hover:text-[#087D23]"
          >
            Home
          </Link>

          <span>/</span>

          <Link
            href="/properties"
            className="transition-colors hover:text-[#087D23]"
          >
            Properties
          </Link>

          {city && (
            <>
              <span>/</span>

              <Link
                href={cityHref}
                className="hover:text-[#087D23]"
              >
                {city}
              </Link>
            </>
          )}

          <span>/</span>

          <span
            aria-current="page"
            className="min-w-0 break-words [overflow-wrap:anywhere] font-medium text-[#1D1945]"
          >
            {propertyName}
          </span>
        </nav>

        {/* PROPERTY HEADER */}

        <header className="mb-5 sm:mb-8">

          <div className="mb-5 flex flex-wrap items-center gap-2">

            <span className="rounded-full border border-border-main bg-white px-4 py-1.5 text-xs font-medium text-[#1D1945]">
              {category}
            </span>

            {property.is_featured && (
              <span className="rounded-full bg-[#F2D927] px-4 py-1.5 text-xs font-semibold text-[#1D1945]">
                Featured Property
              </span>
            )}

            {possession && (
              <span className="rounded-full border border-border-main bg-white px-4 py-1.5 text-xs font-medium capitalize text-[#687085]">
                {possession}
              </span>
            )}
          </div>

          <div className="flex min-w-0 flex-col justify-between gap-4 md:gap-6 md:flex-row md:items-end">

            <div className="min-w-0">

              {location && (
                <div className="mb-3 flex items-center gap-2 text-sm font-medium text-[#087D23]">

                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
                    <circle cx="12" cy="10" r="2.5" />
                  </svg>

                  {location}
                </div>
              )}

              <h1 className="break-words [overflow-wrap:anywhere] font-serif text-[clamp(1.65rem,6vw,1.875rem)] font-semibold leading-tight text-[#1D1945] sm:text-4xl lg:text-5xl">
                {propertyName}
              </h1>

              {builder && (
                <p className="mt-4 text-sm text-[#687085]">
                  Developed by{" "}

                  <Link
                    href={builderHref}
                    className="font-semibold text-[#087D23] underline-offset-4 hover:underline"
                  >
                    {builder.name}
                  </Link>
                </p>
              )}

              <div className="mt-5 flex h-1 w-24 overflow-hidden rounded-full">
                <span className="w-1/4 bg-[#FF0808]" />
                <span className="w-2/4 bg-[#12B51C]" />
                <span className="w-1/4 bg-[#F2D927]" />
              </div>

            </div>

            {/* PROPERTY PRICE */}

            <div className="min-w-0 md:max-w-[40%] md:shrink-0 md:text-right">

              <p className="mb-2 text-xs font-medium uppercase tracking-widest text-[#687085]">
                Property Price
              </p>

              <p className="break-words [overflow-wrap:anywhere] font-serif text-2xl font-semibold text-[#087D23] sm:text-4xl">
                {price}
              </p>

              <p className="mt-2 text-xs text-[#687085]">
                Contact us for complete pricing details
              </p>

            </div>

          </div>

        </header>

        {/* PROPERTY GALLERY */}

        <PropertyGallery
          key={propertyId}
          images={images}
          title={propertyName}
        />

        {/* QUICK SECTION NAVIGATION */}

        <nav
          aria-label="Property sections"
          className="mt-4 max-w-full touch-pan-x overflow-x-auto overscroll-x-contain sm:mt-7 rounded-xl border border-border-main bg-white shadow-sm scrollbar-hide"
        >
          <div className="flex min-w-max items-center gap-1 p-2">

            {sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="flex min-h-11 items-center whitespace-nowrap rounded-lg px-3 py-3 sm:px-4 text-sm font-medium text-[#1D1945] transition-colors hover:bg-[#E3F6E7] hover:text-[#087D23]"
              >
                {section.label}
              </a>
            ))}

          </div>
        </nav>

        {/* MAIN CONTENT GRID */}

        <div className="mt-5 grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-5 sm:mt-8 sm:gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">

          {/* LEFT COLUMN */}

          <div className="min-w-0 space-y-5 sm:space-y-8 [&_section[id]]:scroll-mt-32">

            {/* PROPERTY OVERVIEW */}

            <section
              id="overview"
              className="rounded-2xl border border-border-main bg-white p-4 shadow-sm sm:p-8"
            >

              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#087D23]">
                Discover Your Next Address
              </p>

              <h2 className="font-serif text-2xl font-semibold sm:text-3xl">
                Property Overview
              </h2>

              <div className="mb-7 mt-4 h-1 w-12 rounded-full bg-[#12B51C]" />

              {/* SPECIFICATIONS */}

              {specs.length > 0 && (
                <div className="mb-6 grid grid-cols-2 gap-2 sm:mb-8 sm:grid-cols-3 sm:gap-3">

                  {specs.map((spec) => (
                    <div
                      key={spec.label}
                      className="rounded-xl border border-border-main bg-background px-2 py-4 text-center sm:px-3 sm:py-6 transition-colors hover:border-[#12B51C]"
                    >

                      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#E3F6E7] text-[#087D23]">

                        <SpecIcon type={spec.icon} />

                      </div>

                      <p className="font-serif text-2xl font-semibold">
                        {Number(spec.value).toLocaleString("en-IN")}
                      </p>

                      <p className="mt-2 text-xs uppercase tracking-wider text-[#687085]">
                        {spec.label}
                      </p>

                    </div>
                  ))}

                </div>
              )}

              {/* PROPERTY DETAILS TABLE */}

              <div className="divide-y divide-border-main">

                {[
                  {
                    label: "Property Type",
                    value: category,
                  },
                  {
                    label: "City",
                    value: city,
                  },
                  {
                    label: "Locality",
                    value: locality,
                  },
                  {
                    label: "Property Status",
                    value: possession,
                  },
                ]
                  .filter((item) => item.value)
                  .map((item) => (
                    <div
                      key={item.label}
                      className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 py-3 sm:gap-5 sm:py-4"
                    >

                      <span className="text-sm text-[#687085]">
                        {item.label}
                      </span>

                      <span className="min-w-0 break-words [overflow-wrap:anywhere] text-right text-sm font-medium capitalize text-[#1D1945]">
                        {item.value}
                      </span>

                    </div>
                  ))}

                {builder && (
                  <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 py-3 sm:gap-5 sm:py-4">

                    <span className="text-sm text-[#687085]">
                      Builder / Developer
                    </span>

                    <Link
                      href={builderHref}
                      className="min-w-0 break-words [overflow-wrap:anywhere] text-right text-sm font-semibold text-[#087D23] hover:underline"
                    >
                      {builder.name}
                    </Link>

                  </div>
                )}

                {reraNumber && (
                  <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 py-3 sm:gap-5 sm:py-4">

                    <span className="text-sm text-[#687085]">
                      RERA Number
                    </span>

                    <span className="break-all text-right text-sm font-semibold text-[#087D23]">
                      {reraNumber}
                    </span>

                  </div>
                )}

              </div>

            </section>

            {/* ABOUT PROPERTY */}

            <section className="rounded-2xl border border-border-main bg-white p-4 shadow-sm sm:p-8">

              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#087D23]">
                Exceptional Living
              </p>

              <h2 className="font-serif text-2xl font-semibold sm:text-3xl">
                About {propertyName}
              </h2>

              <div className="mb-6 mt-4 h-1 w-12 rounded-full bg-[#12B51C]" />

              <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-7 text-[#687085] sm:text-base">
                {getText(property.description) ||
                  "Contact our team for more information about this property, including pricing, availability and project specifications."}
              </p>

            </section>

            {/* PROJECT HIGHLIGHTS */}

            {hasHighlights && (
              <PropertyHighlights
                highlights={highlights}
                sellingPoints={sellingPoints}
                reraNumber={reraNumber}
              />
            )}

            {/* AMENITIES */}

            {amenities.length > 0 && (
              <PropertyAmenities amenities={amenities} />
            )}

            {/* FLOOR PLANS */}

            {floorPlans.length > 0 && (
              <PropertyFloorPlans
                key={propertyId}
                propertyId={propertyId}
                propertyName={propertyName}
                floorPlans={floorPlans}
              />
            )}

            {/* LOCATION AND NEARBY LANDMARKS */}

            {hasLocation && (
              <PropertyLocation
                propertyName={propertyName}
                city={city}
                area={locality}
                address={address || null}
                latitude={latitude}
                longitude={longitude}
                nearbyPlaces={nearbyPlaces}
              />
            )}

            {/* PROJECT BROCHURE */}

            <PropertyBrochure
              key={propertyId}
              propertyId={propertyId}
              propertyName={propertyName}
              hasBrochure={brochures.length > 0}
              brochures={brochures}
            />

            {/* SITE VISIT FORM */}

            <SiteVisitForm
              propertyId={propertyId}
              propertyName={propertyName}
              city={city}
            />

            {/* MORE BUILDER PROJECTS */}

            {builder && (
              <section className="rounded-2xl border border-border-main bg-white p-6 shadow-sm sm:p-8">

                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#087D23]">
                  Explore The Developer
                </p>

                <h2 className="font-serif text-2xl font-semibold sm:text-3xl">
                  More Projects by {builder.name}
                </h2>

                <p className="mt-4 text-sm leading-7 text-[#687085]">
                  Discover other available properties and
                  projects from this developer across our
                  locations.
                </p>

                <Link
                  href={builderHref}
                  className="mt-6 inline-flex rounded-lg bg-[#1D1945] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#34305C]"
                >
                  View All Projects →
                </Link>

              </section>
            )}

          </div>

          {/* ========================================
              RIGHT SIDEBAR
          ======================================== */}

          <aside className="min-w-0">

            <div className="space-y-5 xl:sticky xl:top-28">

              {/* QUICK ENQUIRY CARD */}

              <section className="overflow-hidden rounded-2xl border border-border-main bg-white shadow-sm">

                <div className="bg-[#1D1945] p-4 text-white sm:p-6">

                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#F2D927]">
                    Exclusive Property Assistance
                  </p>

                  <h2 className="font-serif text-2xl font-semibold leading-tight">
                    Interested in This Property?
                  </h2>

                  <p className="mt-3 text-sm leading-6 text-white/75">
                    Get complete project details, updated
                    pricing and personalised assistance.
                  </p>

                </div>

                <div className="flex h-1">
                  <span className="w-1/4 bg-[#FF0808]" />
                  <span className="w-2/4 bg-[#12B51C]" />
                  <span className="w-1/4 bg-[#F2D927]" />
                </div>

                <div className="space-y-4 p-5">

                  <div>

                    <p className="text-sm text-[#687085]">
                      Property Price
                    </p>

                    <p className="mt-1 font-serif text-2xl font-semibold text-[#087D23]">
                      {price}
                    </p>

                  </div>

                  <PropertyEnquiryButton
                    label="Get Complete Details"
                    className="w-full"
                  />

                  <a
                    href="#site-visit"
                    className="flex w-full items-center justify-center rounded-lg border border-[#087D23] px-4 py-3.5 text-sm font-semibold text-[#087D23] transition-colors hover:bg-[#E3F6E7]"
                  >
                    Schedule a Site Visit
                  </a>

                  <p className="text-center text-xs leading-5 text-[#687085]">
                    Personalised assistance from our real
                    estate specialists.
                  </p>

                </div>

              </section>

              {/* EXISTING ENQUIRY FORM */}

              <section className="rounded-2xl bg-[#1D1945] p-4 text-white sm:p-6 shadow-sm">

                <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-[#F2D927]">
                  Request a Callback
                </p>

                <h3 className="font-serif text-2xl">
                  Let&apos;s Connect
                </h3>

                <p className="mb-5 mt-3 text-sm leading-6 text-white/75">
                  Leave your details and our team will get
                  in touch with you.
                </p>

                <LeadForm propertyId={property.id} />

              </section>

              {/* DIRECT CONTACT */}

              <section className="rounded-2xl border border-border-main bg-white p-5 shadow-sm">

                <h3 className="mb-4 font-serif text-xl font-semibold">
                  Speak to Our Team
                </h3>

                <div className="space-y-3">

                  <a
                    href="tel:+916305370324"
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1D1945] px-4 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#34305C]"
                  >

                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.6 3a2 2 0 0 1-.6 2.1l-1.3 1.3a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.6l3 .6a2 2 0 0 1 1.8 2.1Z" />
                    </svg>

                    +91 63053 70324

                  </a>

                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center rounded-lg bg-[#087D23] px-4 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#06651C]"
                  >
                    WhatsApp Enquiry
                  </a>

                  <a
                    href={`mailto:raonestate@gmail.com?subject=${encodeURIComponent(
                      `Property Enquiry - ${propertyName}`
                    )}`}
                    className="block w-full break-all rounded-lg border border-border-main px-4 py-3 text-center text-sm text-[#1D1945] transition-colors hover:border-[#087D23] hover:text-[#087D23]"
                  >
                    raonestate@gmail.com
                  </a>

                </div>

              </section>

            </div>

          </aside>

        </div>

        {/* SIMILAR PROPERTIES */}

        {databaseCity && (
          <div className="mt-9 min-w-0 sm:mt-16">

            <Suspense fallback={<SimilarPropertiesLoading />}>
              <SimilarProperties
                propertyId={propertyId}
                city={databaseCity}
                category={property.category}
                limit={3}
              />
            </Suspense>

          </div>
        )}

        {/* FINAL CALL TO ACTION */}

        <section className="relative mt-9 overflow-hidden sm:mt-16 rounded-2xl bg-[#1D1945] px-4 py-9 text-center sm:py-12 text-white sm:px-12 sm:py-16">

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full border-[35px] border-[#12B51C]/15"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 -left-24 h-72 w-72 rounded-full border-[35px] border-[#F2D927]/10"
          />

          <div className="relative">

            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-[#F2D927]">
              RAON ESTATE
            </p>

            <h2 className="font-serif text-3xl font-semibold sm:text-4xl">
              Your Dream Property Awaits
            </h2>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/75 sm:text-base">
              Let our real estate specialists help you find
              the right property and guide you through your
              home-buying journey.
            </p>

            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">

              <PropertyEnquiryButton
                label="Enquire Now"
              />

              <a
                href="#site-visit"
                className="rounded-lg border border-white/40 px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:border-[#F2D927] hover:text-[#F2D927]"
              >
                Book a Site Visit
              </a>

            </div>

            <p className="mt-8 text-xs uppercase tracking-[0.2em] text-white/70">
              A Dream Home With Us For You
            </p>

          </div>

        </section>

        {/* BACK TO PROPERTIES */}

        <div className="mt-10 flex flex-wrap items-center gap-3">

          <Link
            href="/properties"
            className="inline-flex items-center gap-2 rounded-lg border border-border-main bg-white px-6 py-3 text-sm font-medium transition-colors hover:border-[#087D23] hover:text-[#087D23]"
          >
            ← Back to All Properties
          </Link>

          {builder && (
            <Link
              href={builderHref}
              className="inline-flex items-center gap-2 rounded-lg border border-[#087D23] px-6 py-3 text-sm font-medium text-[#087D23] transition-colors hover:bg-[#E3F6E7]"
            >
              View {builder.name} Projects
            </Link>
          )}

        </div>

      </div>

      {/* MOBILE FIXED CONTACT BAR */}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border-main bg-white px-2 pt-2 pb-[max(8px,env(safe-area-inset-bottom,0px))] shadow-lg xl:hidden">

        <div className="mx-auto grid max-w-lg grid-cols-3 gap-1.5 [&>*]:min-w-0 [&>*]:min-h-11">

          <a
            href="tel:+916305370324"
            className="flex items-center justify-center rounded-lg border border-[#1D1945] px-2 py-3.5 text-xs font-semibold text-[#1D1945] sm:text-sm"
          >
            Call Now
          </a>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center rounded-lg bg-[#087D23] px-2 py-3.5 text-xs font-semibold text-white sm:text-sm"
          >
            WhatsApp
          </a>

          <PropertyEnquiryButton
            label="Enquire"
            className="w-full"
          />

        </div>

      </div>

    </main>
  );
}