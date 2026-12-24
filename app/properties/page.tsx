import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import CompactPropertyCard, {
  type Property,
} from "@/components/CompactPropertyCard";
import CompactBuilderFilter from "@/components/CompactBuilderFilter";
import CompactPropertyResults from "@/components/CompactPropertyResults";
import PropertyDiscoveryBar from "@/components/PropertyDiscoveryBar";
import { createClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";

import {
  buildPropertyHref,
  readFilters,
  matchesProperty,
  sortProperties,
  hasAdvancedFilters,
  EMPTY_FILTERS,
  type SearchParams,
} from "@/lib/propertyDiscoveryFilters";

// Search parameters keep the page dynamic; public queries are cached separately.

// ========================================
// CITY-SPECIFIC SEO (NO DATABASE QUERIES)
// ========================================

const SEO_SITE_URL = "https://www.raonestate.in";

function normalizeCity(value: unknown): string {
  const requested = typeof value === "string"
    ? value.trim().toLowerCase()
    : "";

  switch (requested) {
    case "hyderabad": return "Hyderabad";
    case "goa": return "Goa";
    case "bangalore":
    case "bengaluru": return "Bengaluru";
    default: return "";
  }
}

function hasNonemptyValue(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(hasNonemptyValue);
  return typeof value === "string" && value.trim().length > 0;
}

function isTrackingParam(key: string): boolean {
  return key.startsWith("utm_") || [
    "gclid", "gbraid", "wbraid", "fbclid", "msclkid",
  ].includes(key);
}

// Keep the main inventory indexable and leave city guides as their own pages.
function isIndexableInventory(params: SearchParams): boolean {
  return !hasNonemptyValue(params.city) &&
    !Object.entries(params).some(([key, value]) =>
      key !== "city" && !isTrackingParam(key) && hasNonemptyValue(value)
    );
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const params = await searchParams;
  const city = normalizeCity(params.city);
  const cityMetadata: Record<string, { title: string; description: string }> = {
    Hyderabad: {
      title: "Properties for Sale in Hyderabad",
      description:
        "Explore apartments, luxury villas, residential plots and commercial properties for sale in Hyderabad. Compare projects and book a site visit with RAON Estate.",
    },
    Goa: {
      title: "Properties for Sale in Goa",
      description:
        "Discover luxury villas, apartments, plots and commercial properties for sale in Goa. Explore available listings and arrange a site visit with RAON Estate.",
    },
    Bengaluru: {
      title: "Properties for Sale in Bangalore",
      description:
        "Explore apartments, villas, plots and commercial properties for sale in Bangalore (Bengaluru). Find available projects and enquire with RAON Estate.",
    },
  };

  const { title, description } = cityMetadata[city] ?? {
    title: "Properties for Sale in Hyderabad, Goa & Bangalore",
    description:
      "Explore apartments, luxury villas, residential plots and commercial properties for sale in Hyderabad, Goa and Bangalore with RAON Estate.",
  };

  const cleanUrl = new URL("/properties", SEO_SITE_URL);
  if (city) cleanUrl.searchParams.set("city", city);

  // Index the main inventory; dedicated city guides are indexed separately.
  // Avoid indexing arbitrary combinations of search, sort, builder,
  // budget, BHK, possession and other property filters.
  const indexable = isIndexableInventory(params);
  const image = city
    ? `${SEO_SITE_URL}/images/cities/${city === "Bengaluru" ? "bangalore" : city.toLowerCase()}.webp`
    : `${SEO_SITE_URL}/images/properties-background.png`;
  const fullTitle = `${title} | RAON Estate`;

  return {
    title: { absolute: fullTitle },
    description,
    ...(indexable
      ? { alternates: { canonical: cleanUrl.href } }
      : { robots: { index: false, follow: true } }),
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: "RAON Estate",
      title: fullTitle,
      description,
      ...(indexable ? { url: cleanUrl.href } : {}),
      images: [{ url: image, alt: "RAON ESTATE — Property imagery" }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [image],
    },
  };
}


type Builder = {
  id: string;
  name: string;
  logo_url: string | null;
};

type Group = {
  id: string;
  name: string;
  logo: string | null;
  projects: Property[];
};

function safeLogo(value: string | null | undefined) {
  if (!value) return null;

  try {
    const url = new URL(value);

    return url.protocol === "https:" &&
      !url.username &&
      !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function optimizeLogo(value: string) {
  try {
    const url = new URL(value);
    const base = process.env.NEXT_PUBLIC_SUPABASE_URL;

    return Boolean(
      base &&
        url.protocol === "https:" &&
        !url.username &&
        !url.password &&
        !url.port &&
        url.host === new URL(base).host &&
        url.pathname.startsWith(
          "/storage/v1/object/public/"
        ) &&
        !url.search
    );
  } catch {
    return false;
  }
}

// Isolated anonymous client: no request-specific auth or session data is cached.
const publicSupabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  }
);

const INVENTORY_REVALIDATE_SECONDS = 60;

const getPublicBuilders = unstable_cache(
  async (): Promise<Builder[]> => {
    const { data, error } = await publicSupabase
      .from("builders")
      .select("id,name,logo_url")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (error) throw new Error(error.message);

    return (data ?? []).map((builder) => ({
      id: String(builder.id),
      name: builder.name,
      logo_url: safeLogo(builder.logo_url),
    }));
  },
  ["raon-public-inventory-builders-v1"],
  {
    revalidate: INVENTORY_REVALIDATE_SECONDS,
    tags: ["raon-builders"],
  }
);

// Explicitly select only the public fields used by cards and search filters.
const PROPERTY_COLUMNS =
  "id,title,slug,location_city,location_area,price_label,bedrooms,bathrooms,area_sqft,images,configuration,min_area_sqft,max_area_sqft,status,category,property_type,possession_status,builder_id,rera_number";

function toPublicProperty(row: Record<string, unknown>): Property {
  const text = (value: unknown) => typeof value === "string" ? value : "";
  const optionalText = (value: unknown) =>
    typeof value === "string" ? value : null;
  const number = (value: unknown) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  };
  const area = (value: unknown) =>
    typeof value === "number" || typeof value === "string" ? value : null;

  return {
    id: String(row.id),
    title: text(row.title),
    slug: text(row.slug),
    location_city: text(row.location_city),
    location_area: text(row.location_area),
    price_label: text(row.price_label),
    bedrooms: number(row.bedrooms),
    bathrooms: number(row.bathrooms),
    area_sqft: number(row.area_sqft),
    images: Array.isArray(row.images)
      ? row.images.filter((image): image is string => typeof image === "string")
      : [],
    configuration: optionalText(row.configuration),
    min_area_sqft: area(row.min_area_sqft),
    max_area_sqft: area(row.max_area_sqft),
    status: optionalText(row.status),
    category: optionalText(row.category),
    property_type: optionalText(row.property_type),
    possession_status: optionalText(row.possession_status),
    builder_id: row.builder_id == null ? null : String(row.builder_id),
    rera_number: optionalText(row.rera_number),
  };
}

const getPublicInventory = unstable_cache(
  async (city: string): Promise<Property[]> => {
    const result: Property[] = [];
    const batch = 500;
    let columns = PROPERTY_COLUMNS;

    const fetchBatch = (offset: number) => {
      let query = publicSupabase
        .from("properties")
        .select(columns)
        .eq("listing_type", "buy");

      if (city === "Bengaluru") {
        query = query.in("location_city", ["Bengaluru", "Bangalore"]);
      } else if (city) {
        query = query.eq("location_city", city);
      }

      return query
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(offset, offset + batch - 1);
    };

    for (let offset = 0; ; offset += batch) {
      let response = await fetchBatch(offset);

      // Compatibility with older schemas: project only the public fields
      // even if the legacy database requires selecting all columns.
      if (
        offset === 0 &&
        response.error &&
        (response.error.code === "42703" ||
          response.error.code === "PGRST204")
      ) {
        console.warn("Public inventory column selection failed; using compatibility fallback.");
        columns = "*";
        response = await fetchBatch(offset);
      }

      if (response.error) throw new Error(response.error.message);

      const rows = response.data ?? [];
      for (const row of rows) {
        result.push(toPublicProperty(row as unknown as Record<string, unknown>));
      }

      if (rows.length < batch) break;
    }

    return result;
  },
  ["raon-public-inventory-properties-v1"],
  {
    revalidate: INVENTORY_REVALIDATE_SECONDS,
    tags: ["raon-properties"],
  }
);

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const filters = readFilters(params);

  const city = normalizeCity(params.city);

  const displayCity =
    city === "Bengaluru" ? "Bangalore" : city;

  const selectedName =
    typeof params.builder === "string"
      ? params.builder.trim()
      : "";

  // Fetch independent public data in parallel. Only normalized city
  // affects the inventory cache key; search, sorting and filters are
  // applied to the cached result on every request.
  const [builderResult, propertyResult] = await Promise.allSettled([
    getPublicBuilders(),
    getPublicInventory(city),
  ]);

  const loadError =
    builderResult.status === "rejected" ||
    propertyResult.status === "rejected";

  if (builderResult.status === "rejected") {
    console.error("Unable to load builders", builderResult.reason);
  }
  if (propertyResult.status === "rejected") {
    console.error("Unable to load properties", propertyResult.reason);
  }

  const builders =
    builderResult.status === "fulfilled" ? builderResult.value : [];

  const byId = new Map(builders.map((b) => [b.id, b]));
  const selectedBuilder = builders.find((b) => b.name === selectedName);
  const unavailable = Boolean(selectedName && !selectedBuilder);

  const inventory: Property[] =
    propertyResult.status === "fulfilled"
      ? propertyResult.value.map((property) => {
          const builder = property.builder_id
            ? byId.get(property.builder_id)
            : undefined;

          return {
            ...property,
            builder_name: builder?.name ?? null,
            builder_logo_url: safeLogo(builder?.logo_url),
          };
        })
      : [];

  // APPLY PROPERTY FILTERS

  const matched = inventory.filter((p) =>
    matchesProperty(p, filters)
  );

  const properties = sortProperties(
    selectedName
      ? matched.filter(
          (p) =>
            p.builder_id === selectedBuilder?.id
        )
      : matched,
    filters.sort
  );

  // SHOW ONLY MATCHING BUILDERS

  const visibleIds = new Set(
    properties.map((p) => p.builder_id)
  );

  const visibleBuilders = builders.filter((b) =>
    visibleIds.has(b.id)
  );

  const groups: Group[] = visibleBuilders.map(
    (b) => ({
      id: `builder-${b.id}`,
      name: b.name,
      logo: safeLogo(b.logo_url),
      projects: properties.filter(
        (p) => p.builder_id === b.id
      ),
    })
  );

  const independent = properties.filter(
    (p) => !p.builder_id || !byId.has(p.builder_id)
  );

  if (independent.length) {
    groups.push({
      id: "other-properties",
      name: "Other Properties",
      logo: null,
      projects: independent,
    });
  }

  // PAGE TITLE

  const title = selectedName
    ? `${selectedName} Projects${
        displayCity ? ` in ${displayCity}` : ""
      }`
    : displayCity
      ? `Properties for Sale in ${displayCity}`
      : "Find Your Perfect Property";

  const whatsapp = `https://wa.me/916305370324?text=${encodeURIComponent(
    `Hi Raon Estate, I am interested in buying a property${
      displayCity ? ` in ${displayCity}` : ""
    }${
      selectedName ? ` by ${selectedName}` : ""
    }. Please share available options.`
  )}`;

  // Describe only the unfiltered public inventory, not arbitrary filter URLs.
  const pageUrl = `${SEO_SITE_URL}/properties`;
  const showSchema = isIndexableInventory(params) && !loadError && !unavailable;
  const slugs = [...new Set(
    groups.flatMap(group => group.projects)
      .map(property => property.slug)
      .filter(slug => typeof slug === "string" && slug.trim().length > 0)
  )];
  const listItems = slugs.map((slug, index) => ({
    "@type": "ListItem",
    position: index + 1,
    url: `${pageUrl}/${encodeURIComponent(slug)}`,
  }));
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SEO_SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Properties", item: pageUrl },
        ],
      },
      {
        "@type": "CollectionPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: "Properties for Sale in Hyderabad, Goa & Bangalore",
        inLanguage: "en-IN",
        isPartOf: { "@id": `${SEO_SITE_URL}/#website` },
        publisher: { "@id": `${SEO_SITE_URL}/#organization` },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        ...(listItems.length ? { mainEntity: { "@id": `${pageUrl}#listings` } } : {}),
      },
      ...(listItems.length ? [{
        "@type": "ItemList",
        "@id": `${pageUrl}#listings`,
        numberOfItems: listItems.length,
        itemListElement: listItems,
      }] : []),
    ],
  };

  return (
    <main className="min-h-dvh min-w-0 bg-background font-sans text-foreground">
      {showSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
        />
      )}

      <div className="mx-auto max-w-7xl min-w-0 px-3 pb-12 pt-4 sm:px-8 sm:pt-6">

        {/* BREADCRUMB */}

        <nav
          aria-label="Breadcrumb"
          className="mb-2 flex flex-wrap gap-1.5 text-[11px] text-foreground/80"
        >
          <Link href="/">Home</Link>

          <span>/</span>

          <Link href="/properties">
            Properties
          </Link>

          {displayCity && (
            <>
              <span>/</span>
              <span>{displayCity}</span>
            </>
          )}
        </nav>

        {/* COMPACT PAGE HEADER */}

        <header className="flex items-center justify-between gap-2">

          <h1 className="min-w-0 font-serif text-[clamp(1.65rem,5.5vw,2.6rem)] font-semibold leading-tight [overflow-wrap:anywhere]">
            {title}
          </h1>

          <span className="shrink-0 rounded-full border border-[#087D23]/25 bg-[#EAF5EA] px-2.5 py-1 text-[11px] font-semibold text-[#075C1A]">
            For Sale
          </span>

        </header>

        {/* SEARCH AND PROPERTY FILTERS */}

        <PropertyDiscoveryBar
          key={JSON.stringify([
            city,
            selectedName,
            filters.q,
            filters.type,
            filters.budget,
            filters.bhk,
            filters.possession,
          ])}
          city={city}
          builder={selectedName}
          filters={filters}
        />

        {/* COMPACT BUILDERS */}

        {!loadError &&
          !unavailable &&
          visibleBuilders.length > 0 && (
            <CompactBuilderFilter
              city={displayCity}
              selectedName={selectedName}
              allHref={
                selectedName
                  ? buildPropertyHref(
                      city,
                      "",
                      filters
                    )
                  : "#available-properties"
              }
              builders={visibleBuilders.map(
                (b) => ({
                  id: b.id,
                  name: b.name,
                  logo: safeLogo(b.logo_url),
                  optimizeLogo: b.logo_url
                    ? optimizeLogo(b.logo_url)
                    : false,
                  href: `#builder-${b.id}`,
                })
              )}
            />
          )}

        {/* PROPERTY RESULTS */}

        <section
          aria-label="Available properties"
          className="mt-4 border-t border-border-main pt-4 sm:mt-5 sm:pt-5"
        >

          {!loadError && !unavailable ? (
            <CompactPropertyResults
              city={city}
              builder={selectedName}
              filters={filters}
              count={properties.length}
            >

              <div className="mt-3 space-y-6 sm:mt-4 sm:space-y-9">

                {groups.map((group, groupIndex) => (
                  <section
                    key={group.id}
                    id={group.id}
                    className="scroll-mt-32 min-w-0 sm:scroll-mt-36"
                  >

                    {/* BUILDER HEADER */}

                    <div className="mb-2 flex min-w-0 items-center justify-between gap-2 border-b border-border-main pb-2 sm:mb-3">

                      <div className="flex min-w-0 items-center gap-2 sm:gap-3">

                        {group.logo && (
                          <span className="relative block h-10 w-[64px] shrink-0 rounded-md border border-border-main bg-white sm:h-12 sm:w-20">

                            <Image
                              src={group.logo}
                              alt=""
                              fill
                              sizes="(min-width: 640px) 80px, 64px"
                              unoptimized={
                                !optimizeLogo(
                                  group.logo
                                )
                              }
                              className="object-contain p-1"
                            />

                          </span>
                        )}

                        <div className="min-w-0">

                          <h3 className="font-serif text-lg font-semibold leading-tight [overflow-wrap:anywhere] sm:text-xl">
                            {group.name}
                          </h3>

                          <p className="text-xs text-foreground/80">
                            {group.projects.length}{" "}
                            {group.projects.length === 1
                              ? "project"
                              : "projects"}
                          </p>

                        </div>

                      </div>

                      {!selectedName &&
                        group.id !==
                          "other-properties" && (
                          <Link
                            prefetch={false}
                            className="shrink-0 text-xs font-semibold text-brand-green-dark hover:underline"
                            href={buildPropertyHref(
                              city,
                              group.name,
                              filters
                            )}
                          >
                            View All →
                          </Link>
                        )}

                    </div>

                    {/* PROPERTY CARDS */}

                    <ul className="raon-property-grid grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">

                      {group.projects.map(
                        (property, propertyIndex) => (
                          <li
                            key={property.id}
                            className="min-w-0"
                          >
                            <CompactPropertyCard
                              property={property}
                              priorityImage={
                                groupIndex === 0 && propertyIndex === 0
                              }
                            />
                          </li>
                        )
                      )}

                    </ul>

                  </section>
                ))}

                {/* NO MATCHING PROPERTIES */}

                {!groups.length && (
                  <div className="rounded-xl border border-border-main bg-card p-6 text-center">

                    <h3 className="font-serif text-xl font-semibold">
                      {hasAdvancedFilters(filters)
                        ? "No matching properties"
                        : `More properties${
                            displayCity
                              ? ` in ${displayCity}`
                              : ""
                          } coming soon`}
                    </h3>

                    <p className="mt-2 text-sm text-foreground/80">
                      Tell us your requirements and
                      we will help you find available
                      options.
                    </p>

                    <div className="mt-4 flex flex-wrap justify-center gap-2">

                      {hasAdvancedFilters(
                        filters
                      ) && (
                        <Link
                          href={buildPropertyHref(
                            city,
                            selectedName,
                            EMPTY_FILTERS
                          )}
                          className="rounded-lg border border-border-main px-4 py-2 text-sm"
                        >
                          Clear Filters
                        </Link>
                      )}

                      <a
                        href={whatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-[#075C1A] px-4 py-2 text-sm font-semibold text-white"
                      >
                        Enquire on WhatsApp
                      </a>

                    </div>

                  </div>
                )}

              </div>

            </CompactPropertyResults>
          ) : (
            <div
              role="alert"
              className="rounded-xl border border-border-main bg-card p-5"
            >

              <h2 className="font-serif text-xl">
                {loadError
                  ? "Listings temporarily unavailable"
                  : "Builder not available"}
              </h2>

              <Link
                href={buildPropertyHref(
                  city,
                  "",
                  EMPTY_FILTERS
                )}
                className="mt-2 inline-block text-sm font-semibold text-brand-green-dark"
              >
                Explore all properties
              </Link>

            </div>
          )}

        </section>

        {/* CITY GUIDES: crawlable links to the dedicated landing pages */}
        <nav aria-label="Explore city property guides" className="mt-8 border-t border-border-main pt-5">
          <h2 className="font-serif text-xl font-semibold">Explore Real Estate by City</h2>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {[
              { name: "Hyderabad", href: "/hyderabad" },
              { name: "Goa", href: "/goa" },
              { name: "Bangalore", href: "/bangalore" },
            ].map((guide) => (
              <Link
                key={guide.href}
                href={guide.href}
                className="rounded-lg border border-border-main bg-card px-4 py-3 text-sm font-semibold text-brand-green-dark transition-colors hover:border-[#087D23]"
              >
                {guide.name} property guide →
              </Link>
            ))}
          </div>
        </nav>

        {/* PROPERTY ASSISTANCE */}

        <section aria-labelledby="property-help-title" className="relative isolate mt-8 overflow-hidden rounded-xl bg-[#102238] px-5 py-7 text-center text-white sm:mt-10 sm:px-8 sm:py-10">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            <Image
              src="/images/properties-background.png"
              alt=""
              fill
              sizes="(min-width: 1280px) 1200px, 100vw"
              className="object-cover object-center"
            />
            <div className="absolute inset-0" style={{ background: "linear-gradient(110deg, rgba(16,34,56,.81), rgba(16,34,56,.73) 50%, rgba(16,34,56,.81))" }} />
          </div>
          <h2 id="property-help-title" className="font-serif text-2xl leading-tight sm:text-3xl">Need Help Finding Your Property?</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-white/90">Our specialists can help you find a property that matches your requirements.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2.5">
            <Link href="/contact" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#E4C477] px-4 py-2.5 text-sm font-semibold text-[#102238] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Contact Our Team</Link>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/60 bg-black/10 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">WhatsApp Us</a>
          </div>
        </section>

      </div>

    </main>
  );
}
