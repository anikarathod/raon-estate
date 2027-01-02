import { cache, Suspense } from "react";
import { unstable_cache } from "next/cache";
import type { Metadata } from "next";
import { supabase } from "@/lib/supabase";
import { notFound } from "next/navigation";
import Link from "next/link";
import { areaPath, areaSlug, getLocationAreas, locationCityKey } from "@/lib/locationSeo";
import { builderRoutes, getPublicBuilders } from "@/lib/builderSeo";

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
import PropertyAnalytics, { TrackedPropertyWhatsApp } from "@/components/PropertyAnalytics";

// Public property content is revalidated; enquiry/unlock API routes are unchanged.
export const revalidate = 60;
export const dynamicParams = true;

// Pre-render recent sale listings at build time.
// New and older listings remain available through dynamicParams.
const MAX_PREBUILT_PROPERTIES = 50;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const { data, error } = await supabase
    .from("properties")
    .select("slug")
    .eq("listing_type", "buy")
    .not("slug", "is", null)
    .neq("slug", "")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(MAX_PREBUILT_PROPERTIES);

  if (error) {
    console.warn("Unable to pre-render property listings:", error.message);
    return [];
  }

  const slugs = new Set<string>();

  for (const row of data ?? []) {
    if (typeof row.slug === "string" && row.slug.trim()) {
      slugs.add(row.slug);
    }
  }

  return Array.from(slugs, (slug) => ({ slug }));
}

type PropertyDetailPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

const categoryLabels: Record<string, string> = {
  apartment: "Apartment",
  villa: "Luxury Villa",
  luxury_villa: "Luxury Villa",
  gated_villa: "Gated Villa",
  residential_apartment: "Apartment",
  residential_plot: "Residential Plot",
  commercial_property: "Commercial Property",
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

// Whitelist public fields. Gated documents are represented solely by summaries.
function publicSnapshot(item: Record<string, unknown>, builder: BuilderDetails | null) {
  return {
    property: {
      id: getText(item.id),
      slug: getText(item.slug),
      title: getText(item.title),
      location_city: getText(item.location_city),
      location_area: getText(item.location_area),
      property_type: getText(item.property_type),
      category: getText(item.category),
      price_label: getText(item.price_label),
      images: getStringArray(item.images),
      amenities: getStringArray(item.amenities),
      selling_points: getStringArray(item.selling_points),
      highlights: item.highlights,
      nearby_places: item.nearby_places,
      rera_number: getText(item.rera_number),
      address: getText(item.address),
      latitude: item.latitude,
      longitude: item.longitude,
      possession_status: item.possession_status,
      possession: item.possession,
      status: item.status,
      configuration: getText(item.configuration),
      bedrooms: item.bedrooms,
      bathrooms: item.bathrooms,
      min_area_sqft: item.min_area_sqft,
      max_area_sqft: item.max_area_sqft,
      area_sqft: item.area_sqft,
      description: getText(item.description),
      is_featured: item.is_featured === true,
    },
    builder,
    floorPlans: getFloorPlans(item.floor_plans),
    brochures: getBrochureSummaries(item.brochures, item.brochure_url),
  };
}

const getCachedPropertyAndBuilder = unstable_cache(async function (slug: string) {
  // The default embedded relation is a left join: properties without
  // an active/visible builder remain available as before.
  const joined = await supabase
    .from("properties")
    .select("*, related_builder:builders(id, name, logo_url, is_active)")
    .eq("slug", slug)
    .eq("listing_type", "buy")
    .maybeSingle();

  if (!joined.error) {
    if (!joined.data) return null;

    const { related_builder, ...property } = joined.data;
    return publicSnapshot(property, readActiveBuilder(related_builder));
  }

  // Fall back to the previously working standalone queries if the
  // relationship is unavailable, ambiguous, or cannot be queried.
  console.warn("Property relationship query failed; using fallback:", joined.error.message);

  const { data: property, error } = await supabase
    .from("properties")
    .select("*")
    .eq("slug", slug)
    .eq("listing_type", "buy")
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!property) return null;

  let builder: BuilderDetails | null = null;

  if (property.builder_id) {
    const { data: builderData, error: builderError } = await supabase
      .from("builders")
      .select("id, name, logo_url")
      .eq("id", property.builder_id)
      .eq("is_active", true)
      .maybeSingle();

    if (builderError) throw new Error(builderError.message);
    if (builderData) builder = builderData;
  }

  return publicSnapshot(property, builder);
}, ["raon-public-property-detail-v1"], {
  revalidate: 60,
  tags: ["raon-properties", "raon-builders"],
});

const loadPropertyAndBuilder = cache(async (slug: string) => {
  const result = await getCachedPropertyAndBuilder(slug);
  if (!result) notFound();
  return result;
});

// ========================================
// DYNAMIC SEO — SHARED PROPERTY DATA
// ========================================

const SEO_SITE_URL = "https://www.raonestate.in";

function seoText(value: unknown): string {
  return getText(value).replace(/\s+/g, " ").trim();
}

// Keep the visible property category and SEO description consistent.
function getCategoryLabel(value: unknown): string {
  const key = getText(value).toLowerCase().replace(/[\s-]+/g, "_");
  return categoryLabels[key] || (key
    ? key.replace(/_/g, " ").replace(/\b\w/g, char => char.toUpperCase())
    : "Property");
}

function getCityGuideHref(value: string): string | null {
  switch (value.trim().toLowerCase()) {
    case "hyderabad": return "/hyderabad";
    case "goa": return "/goa";
    case "bangalore":
    case "bengaluru": return "/bangalore";
    default: return null;
  }
}

function shortenSeoText(value: string, limit: number): string {
  if (value.length <= limit) return value;
  const clipped = value.slice(0, limit - 1);
  const lastSpace = clipped.lastIndexOf(" ");
  return (lastSpace > limit * 0.65 ? clipped.slice(0, lastSpace) : clipped).trimEnd() + "…";
}

function getSeoImage(value: unknown): string | undefined {
  for (const image of getStringArray(value)) {
    try {
      // Accept public HTTPS URLs or same-site absolute paths.
      if (!image.startsWith("https://") && !(image.startsWith("/") && !image.startsWith("//"))) continue;
      const url = new URL(image, SEO_SITE_URL);
      if (url.protocol === "https:" && !url.username && !url.password) {
        if (image.startsWith("/") && url.origin !== SEO_SITE_URL) continue;
        return url.href;
      }
    } catch {
      // Skip malformed image URLs.
    }
  }
  return undefined;
}

// Match whole words (including punctuated names) to avoid location duplication.
function seoContains(value: string, term: string): boolean {
  const normalize = (input: string) => input
    .toLowerCase()
    .replace(/\bbengaluru\b/g, "bangalore")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  const normalizedTerm = normalize(term);
  return Boolean(normalizedTerm) &&
    ` ${normalize(value)} `.includes(` ${normalizedTerm} `);
}

function buildPropertySeo(
  property: ReturnType<typeof publicSnapshot>["property"],
  builder: BuilderDetails | null,
  hasFloorPlans: boolean,
  hasBrochure: boolean
) {
  const name = seoText(property.title) || "Property";
  const rawCity = seoText(property.location_city);
  const city = rawCity.toLowerCase() === "bengaluru" ? "Bangalore" : rawCity;
  const locality = seoText(property.location_area);
  const places = [locality, city].filter(
    (part, index, all) => part &&
      all.findIndex(other => seoContains(other, part) && seoContains(part, other)) === index
  );
  const missingLocation = places.filter(
    part => !seoContains(name, part) &&
      !places.some(other => other !== part && seoContains(other, part))
  ).join(", ");
  const locationTitle = missingLocation ? `${name} – ${missingLocation}` : name;

  const category = getCategoryLabel(property.property_type || property.category);
  const configuration = seoText(property.configuration) ||
    (Number(property.bedrooms) > 0 ? `${property.bedrooms} BHK` : "");
  const price = seoText(property.price_label);
  const developer = seoText(builder?.name).replace(/\s+(?:private\s+)?limited$/i, "");
  const unavailable = [property.status, property.possession_status, property.possession]
    .some(value => /^(sold|sold_out|unavailable|not_available|withdrawn|inactive)$/i.test(
      seoText(value).replace(/[\s-]+/g, "_")
    ));

  // Add buyer-intent modifiers only when supported by actual listing data.
  // Keep the project and location intact if a property has a longer name.
  const titleSuffix = " | RAON Estate";
  // Use recognised developer names only when the active builder record supports them.
  // Avoid repeating an existing brand in the project title.
  const shortDeveloper = developer.match(/^(Godrej|Prestige|Brigade|Candeur|Rajapushpa|Sattva|Lumbini|Fairmount)\b/i)?.[0] || developer;
  const brandedLocationTitle = shortDeveloper && !seoContains(name, shortDeveloper) &&
    `${shortDeveloper} ${locationTitle}${titleSuffix}`.length <= 80
    ? `${shortDeveloper} ${locationTitle}`
    : locationTitle;
  let title = brandedLocationTitle;
  const modifiers = [
    price && /\d/.test(price) ? "Price" : "",
    hasFloorPlans ? "Floor Plans" : "",
  ].filter(part => part && !seoContains(title, part));
  if (!unavailable) {
    const buyerIntent = [configuration,
      /^(Property|Residential|Commercial)$/i.test(category) ||
      seoContains(configuration, category) ? "" : category
    ].filter(part => part && !seoContains(title, part)).join(" ");
    const fallbackModifier = buyerIntent ||
      (!seoContains(title, "for sale") ? "For Sale" : "");
    const titleModifiers = modifiers.length
      ? [modifiers.join(" & "), ...modifiers]
      : [fallbackModifier];
    for (const modifier of titleModifiers) {
      if (modifier && `${title} | ${modifier}${titleSuffix}`.length <= 80) {
        title = `${title} | ${modifier}`;
        break;
      }
    }
  }

  // Fit complete fact phrases into the description, rather than clipping a
  // displayed price or configuration in half. No private document URL is used.
  const opening = brandedLocationTitle + ".";
  const propertyType = [configuration,
    category === "Property" || seoContains(configuration, category) ? "" : category
  ].filter(Boolean).join(" ");
  const details = [
    unavailable ? "Check current availability." : "",
    propertyType ? `${propertyType}${unavailable ? "" : " for sale"}.` : "",
    price ? `${/^price\b/i.test(price) ? "" : "Price: "}${price.replace(/\.+$/, "")}.` : "",
    developer && !seoContains(brandedLocationTitle, shortDeveloper) ? `By ${developer}.` : "",
    hasFloorPlans && hasBrochure ? "Request floor plans and brochure." :
      hasFloorPlans ? "Explore floor plan details." : hasBrochure ? "Request the project brochure." : "",
    unavailable ? "Contact RAON Estate." : "Request a site visit.",
  ].filter(Boolean);

  let description = shortenSeoText(opening, 160);
  for (const detail of details) {
    if (description.length + 1 + detail.length <= 160) {
      description += " " + detail;
    }
  }

  return { name, fullTitle: title + titleSuffix, description };
}

export async function generateMetadata({
  params,
}: PropertyDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { property, builder, floorPlans, brochures } = await loadPropertyAndBuilder(slug);
  const { name, fullTitle, description } = buildPropertySeo(
    property, builder, floorPlans.length > 0, brochures.length > 0
  );

  const canonical = `${SEO_SITE_URL}/properties/${encodeURIComponent(seoText(property.slug) || slug)}`;
  const image = getSeoImage(property.images);

  return {
    title: { absolute: fullTitle },
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: "RAON Estate",
      title: fullTitle,
      description,
      url: canonical,
      ...(image ? { images: [{ url: image, alt: name }] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: fullTitle,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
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
  const { property, builder, floorPlans, brochures } = await loadPropertyAndBuilder(slug);

  // ========================================
  // PREPARE PROPERTY DATA
  // ========================================

  const propertyId = String(property.id);

  const propertyName =
    getText(property.title) || "Property";

  const databaseCity = getText(property.location_city);

  const city =
    databaseCity.toLowerCase() === "bengaluru"
      ? "Bangalore"
      : databaseCity;

  const locality = getText(property.location_area);

  const location = [locality, city]
    .filter(Boolean)
    .join(", ");

  const category = getCategoryLabel(property.property_type || property.category);

  const price =
    getText(property.price_label) || "Price on Request";

  const images = getStringArray(property.images);

  const amenities = getStringArray(property.amenities);

  const sellingPoints = getStringArray(
    property.selling_points
  );


  const highlights = getHighlights(property.highlights);

  const nearbyPlaces = getNearbyPlaces(
    property.nearby_places
  );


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

  let builderHref = builder
    ? `/properties?builder=${encodeURIComponent(builder.name)}`
    : "/properties";

  if (builder) {
    try {
      const builders = await getPublicBuilders();
      const matchedBuilder = builderRoutes(builders).find(
        (item) => item.id === builder.id
      );
      if (matchedBuilder) {
        builderHref = matchedBuilder.href;
      }
    } catch (error) {
      console.warn("Unable to resolve builder SEO route:", error);
    }
  }

  const cityGuideHref = getCityGuideHref(databaseCity);
  const cityHref = cityGuideHref ?? (databaseCity
    ? `/properties?city=${encodeURIComponent(databaseCity)}`
    : "/properties");

  // Link only to localities recognised by the same public directory used
  // by the locality routes. Missing areas must not generate broken links.
  const localityCity = locationCityKey(databaseCity);
  const localitySlug = areaSlug(locality);
  let localityLink: { name: string; href: string } | null = null;
  if (localityCity && localitySlug) {
    try {
      const areas = await getLocationAreas(localityCity);
      const matchedArea = areas.find(area => area.slug === localitySlug);
      if (matchedArea && matchedArea.count > 0) {
        localityLink = {
          name: matchedArea.name,
          href: areaPath(localityCity, matchedArea.slug),
        };
      }
    } catch (error) {
      // A directory lookup failure should not prevent the property opening.
      console.warn("Unable to resolve property locality breadcrumb:", error);
    }
  }

  const whatsappMessage = encodeURIComponent(
    `Hi Raon Estate, I am interested in ${propertyName} in ${location}. Please share pricing, availability and site visit details.`
  );

  const whatsappHref =
    `https://wa.me/916305370324?text=${whatsappMessage}`;

  // PROPERTY SPECIFICATIONS
  const configuration = getText(property.configuration) ||
    (Number(property.bedrooms) > 0 ? `${property.bedrooms} BHK` : "");
  const minSize = Number(property.min_area_sqft);
  const maxSize = Number(property.max_area_sqft);
  const singleSize = Number(property.area_sqft);
  const isValidSize = (value: number) => Number.isFinite(value) && value > 0;
  const formatSize = (value: number) => value.toLocaleString("en-IN");
  const sizeLabel = isValidSize(minSize) && isValidSize(maxSize) && maxSize > minSize
    ? `${formatSize(minSize)}–${formatSize(maxSize)} SFT`
    : isValidSize(minSize) || isValidSize(maxSize)
      ? `${formatSize(isValidSize(minSize) ? minSize : maxSize)} SFT`
      : isValidSize(singleSize) ? `${formatSize(singleSize)} SFT` : "";
  const description = getText(property.description) ||
    "Contact our team for more information about this property, including pricing, availability and project specifications.";
  const shouldCollapseDescription = description.length > 230;
  const preview = shouldCollapseDescription
    ? description.slice(0, 230).replace(/\s+\S*$/, "") + "…"
    : description;

  const mobileSpecs = [
    {label: "Configuration", value: configuration, icon: "bed"},
    {label: "Unit Size", value: sizeLabel, icon: "area"},
    {label: "Possession", value: possession, icon: ""},
    {label: "Bathrooms", value: Number(property.bathrooms) > 0 ? String(property.bathrooms) : "", icon: "bath"},
  ].filter(item => item.value);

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
  // PROPERTY STRUCTURED DATA (JSON-LD)
  // ========================================

  const canonical = `${SEO_SITE_URL}/properties/${encodeURIComponent(seoText(property.slug) || slug)}`;
  const breadcrumbId = `${canonical}#breadcrumb`;
  const listingId = `${canonical}#listing`;
  const propertySchemaId = `${canonical}#property`;
  const propertyImage = getSeoImage(images);
  const breadcrumbPages = [
    { name: "Home", item: `${SEO_SITE_URL}/` },
    { name: "Properties", item: `${SEO_SITE_URL}/properties` },
    ...(city && cityGuideHref
      ? [{ name: city, item: `${SEO_SITE_URL}${cityGuideHref}` }]
      : []),
    ...(localityLink
      ? [{ name: localityLink.name, item: `${SEO_SITE_URL}${localityLink.href}` }]
      : []),
    { name: propertyName, item: canonical },
  ];
  const propertyAttributes = [
    { name: "Property type", value: category },
    { name: "Locality", value: locality },
    { name: "Configuration", value: configuration },
    { name: "Unit size", value: sizeLabel },
    { name: "Property status", value: possession },
    { name: "Displayed price", value: getText(property.price_label) },
    { name: "Developer", value: builder?.name || "" },
  ].filter((attribute) => attribute.value);

  const propertySchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": breadcrumbId,
        itemListElement: breadcrumbPages.map((page, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: page.name,
          item: page.item,
        })),
      },
      {
        "@type": "RealEstateListing",
        "@id": listingId,
        url: canonical,
        name: propertyName,
        description,
        inLanguage: "en-IN",
        isPartOf: { "@id": `${SEO_SITE_URL}/#website` },
        publisher: { "@id": `${SEO_SITE_URL}/#organization` },
        breadcrumb: { "@id": breadcrumbId },
        mainEntity: { "@id": propertySchemaId },
        ...(propertyImage ? { image: propertyImage } : {}),
      },
      {
        "@type": "Place",
        "@id": propertySchemaId,
        name: propertyName,
        description,
        ...(propertyImage ? { image: propertyImage } : {}),
        ...(city || locality ? {
          address: {
            "@type": "PostalAddress",
            ...(city.toLowerCase() === "goa"
              ? { addressRegion: city, ...(locality ? { addressLocality: locality } : {}) }
              : { addressLocality: city || locality }),
            addressCountry: "IN",
          },
        } : {}),
        ...(reraNumber ? {
          identifier: {
            "@type": "PropertyValue",
            propertyID: "RERA",
            value: reraNumber,
          },
        } : {}),
        additionalProperty: propertyAttributes.map((attribute) => ({
          "@type": "PropertyValue",
          name: attribute.name,
          value: attribute.value,
        })),
      },
    ],
  };

  // ========================================
  // PAGE DESIGN
  // ========================================

  return (
    <main className="raon-detail-page min-h-dvh min-w-0 bg-background pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] font-sans text-[#1D1945] sm:pb-[calc(7rem+env(safe-area-inset-bottom,0px))] xl:pb-16">
      <PropertyAnalytics key={propertyId} propertyId={propertyId} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(propertySchema).replace(/</g, "\\u003c"),
        }}
      />

      {/* Page-local mobile adjustments for section roots; desktop is unchanged. */}
      <style>{`
        @media (max-width: 639px) {
          .raon-detail-page .raon-detail-module > section {
            padding: 14px;
            border-radius: 12px;
            min-width: 0;
          }
          .raon-detail-page :is(#overview, #highlights, #amenities, #floor-plans, #location, #brochure, #site-visit) {
            scroll-margin-top: calc(88px + env(safe-area-inset-top, 0px));
          }
          .raon-detail-page .raon-detail-module > section > h2 {
            font-size: 1.375rem;
            line-height: 1.3;
          }
          .raon-detail-page .raon-detail-module > section > p {
            line-height: 1.55;
          }
        }
      `}</style>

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
        delay={12000}
      />

      <div className="mx-auto w-full min-w-0 max-w-7xl px-3 pt-3 sm:px-8 sm:pt-10">

        {/* BREADCRUMB */}

        <nav
          aria-label="Breadcrumb"
          className="mb-3 flex flex-wrap items-center gap-1.5 text-[11px] text-[#687085] sm:mb-7 sm:gap-2 sm:text-sm"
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

          {localityLink && (
            <>
              <span aria-hidden="true">/</span>
              <Link
                href={localityLink.href}
                prefetch={false}
                className="transition-colors hover:text-[#087D23]"
              >
                {localityLink.name}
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

        <header className="mb-4 min-w-0 sm:mb-8">

          <div className="mb-3 flex flex-wrap items-center gap-1.5 sm:mb-5 sm:gap-2">

            <span className="rounded-full border border-border-main bg-white px-2.5 py-1 text-[11px] font-medium sm:px-4 sm:py-1.5 sm:text-xs text-[#1D1945]">
              {category}
            </span>

            {property.is_featured && (
              <span className="rounded-full bg-[#F2D927] px-2.5 py-1 text-[11px] font-semibold sm:px-4 sm:py-1.5 sm:text-xs text-[#1D1945]">
                Featured Property
              </span>
            )}

            {possession && (
              <span className="rounded-full border border-border-main bg-white px-2.5 py-1 text-[11px] font-medium sm:px-4 sm:py-1.5 sm:text-xs capitalize text-[#687085]">
                {possession}
              </span>
            )}
          </div>

          <div className="flex min-w-0 flex-col justify-between gap-2 sm:gap-4 md:flex-row md:items-end md:gap-6">

            <div className="min-w-0">

              {location && (
                <div className="mb-1.5 flex min-w-0 items-start gap-1.5 text-xs font-medium text-[#087D23] [overflow-wrap:anywhere] [&>svg]:shrink-0 sm:mb-3 sm:items-center sm:gap-2 sm:text-sm">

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

              <h1 className="break-words [overflow-wrap:anywhere] font-serif text-[clamp(1.5rem,6.2vw,2rem)] font-semibold leading-tight text-[#1D1945] sm:text-4xl lg:text-5xl">
                {propertyName}
              </h1>

              {builder && (
                <p className="mt-1.5 break-words [overflow-wrap:anywhere] text-xs text-[#687085] sm:mt-4 sm:text-sm">
                  Developed by{" "}

                  <Link
                    href={builderHref}
                    className="font-semibold text-[#087D23] underline-offset-4 hover:underline"
                  >
                    {builder.name}
                  </Link>
                </p>
              )}

              <div className="mt-3 hidden h-1 w-24 overflow-hidden rounded-full sm:mt-5 sm:flex">
                <span className="w-1/4 bg-[#FF0808]" />
                <span className="w-2/4 bg-[#12B51C]" />
                <span className="w-1/4 bg-[#F2D927]" />
              </div>

            </div>

            {/* PROPERTY PRICE */}

            <div className="min-w-0 xl:hidden max-sm:mt-1 max-sm:rounded-xl max-sm:border max-sm:border-border-main max-sm:bg-white max-sm:px-3 max-sm:py-2.5 md:max-w-[40%] md:shrink-0 md:text-right">

              <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-[#687085] sm:mb-2 sm:text-xs sm:tracking-widest">
                Property Price
              </p>

              <p className="break-words [overflow-wrap:anywhere] font-serif text-[clamp(1.4rem,6vw,1.75rem)] font-semibold leading-tight text-[#087D23] sm:text-4xl sm:leading-normal">
                {price}
              </p>

              <p className="mt-1 text-[11px] text-[#687085] sm:mt-2 sm:text-xs">
                Contact us for complete pricing details
              </p>

            </div>

          </div>

        </header>

        {/* Above-fold gallery and desktop contact card. */}
        <div className="grid min-w-0 items-stretch gap-4 xl:grid-cols-[minmax(0,1fr)_360px] xl:gap-8">
          <div className="min-w-0 w-full">
            <PropertyGallery key={propertyId} images={images} title={propertyName} compact />
          </div>
          <aside aria-label="Property enquiry" className="hidden min-w-0 flex-col justify-center rounded-2xl border border-border-main bg-white p-6 shadow-sm xl:flex">
            <p className="text-sm font-medium text-[#687085]">Property Price</p>
            <p className="mt-2 break-words [overflow-wrap:anywhere] font-serif text-3xl font-semibold leading-tight text-[#087D23]">{price}</p>
            <p className="mt-2 text-xs text-[#687085]">Confirm current pricing and availability with our team.</p>
            {mobileSpecs.length > 0 && <dl className="mt-5 divide-y divide-border-main border-y border-border-main">
              {mobileSpecs.map(item => <div key={item.label} className="flex items-start justify-between gap-3 py-3"><dt className="text-xs text-[#687085]">{item.label}</dt><dd className="min-w-0 break-words text-right text-sm font-semibold capitalize">{item.value}</dd></div>)}
            </dl>}
            <div className="mt-6 space-y-3">
              <PropertyEnquiryButton label="Request Project Details" className="w-full" />
              <a href="#site-visit" className="flex min-h-12 w-full items-center justify-center rounded-lg border border-[#087D23] px-4 py-3 text-center text-sm font-semibold text-[#087D23] hover:bg-[#E3F6E7]">Book a Site Visit</a>
              <TrackedPropertyWhatsApp propertyId={propertyId} href={whatsappHref} target="_blank" rel="noopener noreferrer" className="flex min-h-12 w-full items-center justify-center rounded-lg bg-[#087D23] px-4 py-3 text-sm font-semibold text-white hover:bg-[#06651C]">Enquire on WhatsApp</TrackedPropertyWhatsApp>
            </div>
          </aside>
        </div>

        {/* Key facts stay visible immediately below the gallery on smaller screens. */}
        {mobileSpecs.length > 0 && (
          <div className="mt-3 grid min-w-0 grid-cols-2 gap-2 sm:mt-4 sm:grid-cols-4 xl:hidden" role="group" aria-label="Key property facts">
            {mobileSpecs.map(item => (
              <div key={item.label} className="min-w-0 rounded-xl border border-border-main bg-white px-3 py-2.5 sm:p-4">
                <p className="text-[11px] font-medium text-[#687085] sm:text-xs">{item.label}</p>
                <p className="mt-1 break-words [overflow-wrap:anywhere] text-[13px] font-semibold leading-snug capitalize text-[#1D1945] sm:text-sm">{item.value}</p>
              </div>
            ))}
          </div>
        )}

        {/* QUICK SECTION NAVIGATION */}

        <nav
          aria-label="Property sections"
          className="mt-3 min-w-0 max-w-full overflow-x-auto overscroll-x-contain rounded-xl border border-border-main bg-white shadow-sm scrollbar-hide sm:mt-7"
        >
          <div className="flex min-w-max items-center gap-1 p-1 sm:p-2">

            {sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="flex min-h-11 items-center whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-medium sm:px-4 sm:py-3 sm:text-sm text-[#1D1945] transition-colors hover:bg-[#E3F6E7] hover:text-[#087D23] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#087D23]"
              >
                {section.label}
              </a>
            ))}

          </div>
        </nav>

        {/* MAIN CONTENT GRID */}

        <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-4 sm:mt-8 sm:gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">

          {/* LEFT COLUMN */}

          <div className="min-w-0 space-y-4 sm:space-y-8 [&_section[id]]:scroll-mt-28 sm:[&_section[id]]:scroll-mt-36 xl:[&_section[id]]:scroll-mt-48">

            {/* PROPERTY OVERVIEW */}

            <section
              id="overview"
              className="rounded-xl border border-border-main bg-white p-3.5 shadow-sm sm:rounded-2xl sm:p-8"
            >

              <h2 className="break-words [overflow-wrap:anywhere] font-serif text-xl font-semibold sm:text-3xl">
                {propertyName} Overview
              </h2>

              <div className="mb-3 mt-2 h-0.5 w-10 rounded-full bg-[#12B51C] sm:mb-7 sm:mt-4 sm:h-1 sm:w-12" />

              {/* SPECIFICATIONS */}

              {specs.length > 0 && (
                <div className="mb-8 hidden grid-cols-3 gap-3 sm:grid">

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
                    label: "Configuration",
                    value: configuration,
                  },
                  {
                    label: "Unit Size",
                    value: sizeLabel,
                  },
                  {
                    label: "Listed Price",
                    value: getText(property.price_label),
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
                      className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2 py-2 sm:gap-5 sm:py-4"
                    >

                      <span className="text-sm text-[#687085]">
                        {item.label}
                      </span>

                      {(item.label === "City" && cityGuideHref) ||
                        (item.label === "Locality" && localityLink) ? (
                        <Link
                          href={item.label === "City" ? cityGuideHref! : localityLink!.href}
                          className="min-w-0 break-words [overflow-wrap:anywhere] text-right text-sm font-semibold text-[#087D23] hover:underline"
                        >
                          {item.value}
                        </Link>
                      ) : (
                        <span className="min-w-0 break-words [overflow-wrap:anywhere] text-right text-sm font-medium text-[#1D1945]">
                          {item.value}
                        </span>
                      )}

                    </div>
                  ))}

                {builder && (
                  <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2 py-2 sm:gap-5 sm:py-4">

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
                  <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2 py-2 sm:gap-5 sm:py-4">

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

            <section className="rounded-xl border border-border-main bg-white p-3.5 shadow-sm sm:rounded-2xl sm:p-8">
              <h2 className="break-words [overflow-wrap:anywhere] font-serif text-xl font-semibold sm:text-3xl">
                About {propertyName}
              </h2>
              <div className="mb-3 mt-2 h-0.5 w-10 rounded-full bg-[#12B51C] sm:mb-6 sm:mt-4 sm:h-1 sm:w-12" />
              {shouldCollapseDescription ? (
                <>
                  <details className="group sm:hidden">
                    <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                      <span className="block whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-6 text-[#687085] group-open:hidden">{preview}</span>
                      <span className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-[#087D23] group-open:hidden">Read More ↓</span>
                      <span className="hidden min-h-11 items-center text-sm font-semibold text-[#087D23] group-open:inline-flex">Read Less ↑</span>
                    </summary>
                    <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-6 text-[#687085]">{description}</p>
                  </details>
                  <p className="hidden whitespace-pre-wrap break-words [overflow-wrap:anywhere] leading-7 text-[#687085] sm:block sm:text-base">{description}</p>
                </>
              ) : (
                <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-6 text-[#687085] sm:text-base sm:leading-7">{description}</p>
              )}
            </section>

            {/* PROJECT HIGHLIGHTS */}

            {hasHighlights && (
              <div className="raon-detail-module min-w-0">
              <PropertyHighlights
                highlights={highlights}
                sellingPoints={sellingPoints}
                reraNumber={reraNumber}
              />
              </div>
            )}

            {/* AMENITIES */}

            {amenities.length > 0 && (
              <div className="raon-detail-module min-w-0">
              <PropertyAmenities amenities={amenities} />
              </div>
            )}

            {/* FLOOR PLANS */}

            {floorPlans.length > 0 && (
              <div className="raon-detail-module min-w-0">
              <PropertyFloorPlans
                key={propertyId}
                propertyId={propertyId}
                propertyName={propertyName}
                floorPlans={floorPlans}
              />
              </div>
            )}

            {/* LOCATION AND NEARBY LANDMARKS */}

            {hasLocation && (
              <div className="raon-detail-module min-w-0">
              <PropertyLocation
                propertyName={propertyName}
                city={city}
                area={locality}
                address={address || null}
                latitude={latitude}
                longitude={longitude}
                nearbyPlaces={nearbyPlaces}
              />
              </div>
            )}

            {/* PROJECT BROCHURE */}

            <div className="raon-detail-module min-w-0">
              <PropertyBrochure
              key={propertyId}
              propertyId={propertyId}
              propertyName={propertyName}
              hasBrochure={brochures.length > 0}
              brochures={brochures}
            />
              </div>

            {/* SITE VISIT FORM */}

            <div className="raon-detail-module min-w-0">
              <SiteVisitForm
              propertyId={propertyId}
              propertyName={propertyName}
              city={city}
            />
              </div>

            {/* MORE BUILDER PROJECTS */}

            {builder && (
              <section className="rounded-xl border border-border-main bg-white p-3.5 shadow-sm sm:rounded-2xl sm:p-8">

                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#087D23]">
                  Explore The Developer
                </p>

                <h2 className="break-words [overflow-wrap:anywhere] font-serif text-xl font-semibold sm:text-3xl">
                  More Projects by {builder.name}
                </h2>

                <p className="mt-2 text-sm leading-6 text-[#687085] sm:mt-4 sm:leading-7">
                  Discover other available properties and
                  projects from this developer across our
                  locations.
                </p>

                <Link
                  href={builderHref}
                  className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-[#1D1945] px-4 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-[#34305C] sm:mt-6 sm:w-auto sm:px-6 sm:py-3.5"
                >
                  View {builder.name} Projects →
                </Link>

              </section>
            )}

          </div>

          {/* ========================================
              RIGHT SIDEBAR
          ======================================== */}

          <aside className="min-w-0">

            <div className="space-y-3 sm:space-y-5 xl:sticky xl:top-28">

              {/* EXISTING ENQUIRY FORM */}

              <section className="rounded-xl bg-[#1D1945] p-3.5 text-white shadow-sm sm:rounded-2xl sm:p-6">

                <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-[#F2D927]">
                  Request a Callback
                </p>

                <h3 className="font-serif text-2xl">
                  Let&apos;s Connect
                </h3>

                <p className="mb-3 mt-2 text-sm leading-6 text-white/75 sm:mb-5 sm:mt-3">
                  Leave your details and our team will get
                  in touch with you.
                </p>

                <LeadForm propertyId={propertyId} />

              </section>

              {/* DIRECT CONTACT */}

              <section className="rounded-xl border border-border-main bg-white p-3.5 shadow-sm sm:rounded-2xl sm:p-5">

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

                  <TrackedPropertyWhatsApp propertyId={propertyId}
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center rounded-lg bg-[#087D23] px-4 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#06651C]"
                  >
                    WhatsApp Enquiry
                  </TrackedPropertyWhatsApp>

                  <a
                    href={`mailto:info@raonestate.in?subject=${encodeURIComponent(
                      `Property Enquiry - ${propertyName}`
                    )}`}
                    className="block w-full break-all rounded-lg border border-border-main px-4 py-3 text-center text-sm text-[#1D1945] transition-colors hover:border-[#087D23] hover:text-[#087D23]"
                  >
                    info@raonestate.in
                  </a>

                </div>

              </section>

            </div>

          </aside>

        </div>

        {/* SIMILAR PROPERTIES */}

        {databaseCity && (
          <div className="mt-5 min-w-0 sm:mt-16">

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

        <section className="relative mt-5 overflow-hidden rounded-xl bg-[#1D1945] px-4 py-6 text-center text-white sm:mt-16 sm:rounded-2xl sm:px-12 sm:py-16">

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

            <h2 className="font-serif text-2xl font-semibold sm:text-4xl">
              Your Dream Property Awaits
            </h2>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/75 sm:text-base">
              Enquire about {propertyName}{location ? ` in ${location}` : ""}.
              Ask about current pricing, available configurations{floorPlans.length ? ", floor plans" : ""}{brochures.length ? ", project brochures" : ""} and site visits.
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

        <div className="mt-5 flex flex-col items-stretch gap-2 sm:mt-10 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">

          <Link
            href="/properties"
            className="inline-flex min-w-0 items-center justify-center gap-2 rounded-lg border border-border-main bg-white px-4 py-3 text-center text-sm font-medium transition-colors hover:border-[#087D23] hover:text-[#087D23] sm:px-6"
          >
            ← Back to All Properties
          </Link>

          {builder && (
            <Link
              href={builderHref}
              className="inline-flex min-w-0 items-center justify-center gap-2 rounded-lg border border-[#087D23] px-4 py-3 text-center text-sm font-medium text-[#087D23] [overflow-wrap:anywhere] transition-colors hover:bg-[#E3F6E7] sm:px-6"
            >
              View {builder.name} Projects
            </Link>
          )}

        </div>

      </div>

      {/* MOBILE FIXED CONTACT BAR */}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border-main bg-white pl-[max(8px,env(safe-area-inset-left,0px))] pr-[max(8px,env(safe-area-inset-right,0px))] pt-2 pb-[calc(8px+env(safe-area-inset-bottom,0px))] sm:pt-2 sm:pb-[max(8px,env(safe-area-inset-bottom,0px))] shadow-lg xl:hidden">

        <div className="mx-auto grid min-w-0 max-w-lg grid-cols-3 gap-1.5 [&>*]:min-w-0 [&>*]:min-h-11 [&>*]:w-full">

          <a
            href="#site-visit"
            className="flex items-center justify-center rounded-lg border border-[#1D1945] px-2 py-2.5 text-xs font-semibold text-[#1D1945] sm:py-3.5 sm:text-sm"
          >
            Site Visit
          </a>

          <TrackedPropertyWhatsApp propertyId={propertyId}
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center rounded-lg bg-[#087D23] px-2 py-2.5 text-xs font-semibold text-white sm:py-3.5 sm:text-sm"
          >
            WhatsApp
          </TrackedPropertyWhatsApp>

          <PropertyEnquiryButton
            label="Enquire"
            className="w-full"
          />

        </div>

      </div>

    </main>
  );
}
