import { Suspense } from "react";
import PropertiesLoading from "./loading";
import Image from "next/image";
import Link from "next/link";
import { Globe, MapPin } from "lucide-react";
import PropertyCard, {
  type Property,
} from "@/components/PropertyCard";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{
    builder?: string | string[];
    city?: string | string[];
  }>;
};

type Builder = {
  id: string;
  name: string;
  logo_url: string | null;
};

type BuilderGroup = {
  id: string;
  name: string;
  logo_url: string | null;
  projects: Property[];
};

const cityOptions = [
  { value: "", label: "All Cities" },
  { value: "Hyderabad", label: "Hyderabad" },
  { value: "Goa", label: "Goa" },
  { value: "Bengaluru", label: "Bangalore" },
] as const;

// ========================================
// SAFE BUILDER LOGO
// ========================================

function safeLogo(value: string | null) {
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

function canOptimizeLogo(src: string) {
  try {
    const url = new URL(src);
    const configured = process.env.NEXT_PUBLIC_SUPABASE_URL;
    return Boolean(
      configured &&
      url.protocol === "https:" &&
      url.host === new URL(configured).host &&
      url.pathname.startsWith("/storage/v1/object/public/") &&
      !url.search
    );
  } catch {
    return false;
  }
}

// ========================================
// BUILDER LOGO COMPONENT
// ========================================

function BuilderLogo({
  name,
  logo,
  large = false,
}: {
  name: string;
  logo: string | null;
  large?: boolean;
}) {
  const src = safeLogo(logo);

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border-main bg-white ${
        large
          ? "h-16 w-24 sm:h-24 sm:w-36"
          : "h-14 w-full sm:h-16"
      }`}
    >
      {src ? (
        <Image
          src={src}
          alt={`${name} logo`}
          fill
          unoptimized={!canOptimizeLogo(src)}
          loading="lazy"
          quality={75}
          draggable={false}
          sizes={large ? "144px" : "150px"}
          className="object-contain p-2"
        />
      ) : (
        <span className="font-serif text-2xl font-bold text-brand-navy">
          {name.charAt(0).toUpperCase()}
        </span>
      )}
    </div>
  );
}

// ========================================
// PROPERTIES PAGE
// ========================================

export default async function PropertiesPage({
  searchParams,
}: Props) {
  const params = await searchParams;

  return (
    <Suspense
      key={JSON.stringify([params.city ?? "", params.builder ?? ""])}
      fallback={<PropertiesLoading />}
    >
      <PropertiesContent params={params} />
    </Suspense>
  );
}

async function PropertiesContent({
  params,
}: { params: Awaited<Props["searchParams"]> }) {

  const selectedName =
    typeof params.builder === "string"
      ? params.builder.trim()
      : "";

  // Keep the city even when a builder is selected.
  const requestedCity =
    typeof params.city === "string" ? params.city.trim() : "";
  const city =
    /^(bangalore|bengaluru)$/i.test(requestedCity)
      ? "Bengaluru"
      : /^hyderabad$/i.test(requestedCity)
        ? "Hyderabad"
        : /^goa$/i.test(requestedCity)
          ? "Goa"
          : requestedCity;

  const displayCity = city === "Bengaluru" ? "Bangalore" : city;
  const cityValues = city === "Bengaluru"
    ? ["Bengaluru", "Bangalore"]
    : city ? [city] : [];

  function propertiesHref(builderName?: string) {
    const query = new URLSearchParams();
    if (city) query.set("city", city);
    if (builderName) query.set("builder", builderName);
    const search = query.toString();
    return search ? `/properties?${search}` : "/properties";
  }

  // Fetch independent data concurrently whenever possible.
  // A builder-only request needs the builder ID before querying properties.
  async function fetchBuilders() {
    return supabase
      .from("builders")
      .select("id, name, logo_url")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });
  }

  async function fetchProperties(builderId?: string) {
    const batchSize = 500;
    const createQuery = () =>
      supabase.from("properties").select("*").eq("listing_type", "buy");
    type PropertyRow = NonNullable<Awaited<ReturnType<typeof createQuery>>["data"]>[number];
    const rows: PropertyRow[] = [];
    for (let offset = 0; ; offset += batchSize) {
      let query = createQuery();

      if (builderId) query = query.eq("builder_id", builderId);
      if (cityValues.length) {
        query = query.in("location_city", cityValues);
      }

      const { data, error } = await query
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(offset, offset + batchSize - 1);

      if (error) return { rows, error };

      const batch = data ?? [];
      rows.push(...batch);
      if (batch.length < batchSize) break;
    }

    return { rows, error: null };
  }

  const canFetchInParallel = !selectedName || Boolean(city);

  const [builderResult, initialPropertyResult] = await Promise.all([
    fetchBuilders(),
    canFetchInParallel ? fetchProperties() : Promise.resolve(null),
  ]);

  const builders: Builder[] = builderResult.data ?? [];
  const buildersById = new Map(
    builders.map((builder) => [builder.id, builder])
  );
  const selectedBuilder = builders.find(
    (builder) => builder.name === selectedName
  );
  const unavailable = Boolean(selectedName && !selectedBuilder);

  const propertyResult =
    initialPropertyResult ??
    (!builderResult.error && selectedBuilder
      ? await fetchProperties(selectedBuilder.id)
      : null);

  const loadError = Boolean(builderResult.error || propertyResult?.error);

  if (builderResult.error) {
    console.error("Unable to load builders:", builderResult.error.message);
  }
  if (propertyResult?.error) {
    console.error("Unable to load properties:", propertyResult.error.message);
  }

  const cityProperties: Property[] = (propertyResult?.rows ?? []).map(
    (property) => {
      const builder = property.builder_id
        ? buildersById.get(property.builder_id)
        : undefined;
      return {
        ...property,
        id: String(property.id),
        location_city: property.location_city ?? "",
        location_area: property.location_area ?? "",
        price_label: property.price_label ?? "",
        bedrooms: property.bedrooms ?? 0,
        bathrooms: property.bathrooms ?? 0,
        area_sqft: property.area_sqft ?? 0,
        images: property.images ?? [],
        builder_name: builder?.name ?? null,
        builder_logo_url: safeLogo(builder?.logo_url ?? null),
      };
    }
  );

  // Build the grouping index once rather than repeatedly scanning all rows.
  const cityBuilderIds = new Set(
    cityProperties.map((property) => property.builder_id)
  );
  const locationBuilders = city
    ? builders.filter((builder) => cityBuilderIds.has(builder.id))
    : builders;

  const properties = selectedBuilder
    ? cityProperties.filter((property) => property.builder_id === selectedBuilder.id)
    : cityProperties;

  const visibleBuilders = selectedName
    ? locationBuilders.filter((builder) => builder.id === selectedBuilder?.id)
    : locationBuilders;

  const projectsByBuilder = new Map<string, Property[]>();
  const otherProjects: Property[] = [];

  for (const property of properties) {
    const builderId = property.builder_id;
    if (builderId && buildersById.has(builderId)) {
      const projects = projectsByBuilder.get(builderId) ?? [];
      projects.push(property);
      projectsByBuilder.set(builderId, projects);
    } else {
      otherProjects.push(property);
    }
  }

  const groups: BuilderGroup[] = visibleBuilders.map((builder) => ({
    id: `builder-${builder.id}`,
    name: builder.name,
    logo_url: builder.logo_url,
    projects: projectsByBuilder.get(builder.id) ?? [],
  }));

  if (!selectedName && otherProjects.length) {
    groups.push({
      id: "other-properties",
      name: "Other Properties",
      logo_url: null,
      projects: otherProjects,
    });
  }

  const builderCities = [...new Set(
    properties
      .map((property) => property.location_city.trim())
      .filter(Boolean)
      .map((location) => location === "Bengaluru" ? "Bangalore" : location)
  )].sort();

  const locationLabel = displayCity || (selectedName && !loadError && !unavailable
    ? new Intl.ListFormat("en-IN", { style: "long", type: "conjunction" }).format(builderCities)
    : "");

  const description = selectedName
    ? `Explore premium properties by ${selectedName}${locationLabel ? ` in ${locationLabel}` : ""}.`
    : displayCity
      ? `Explore premium properties from our trusted developers in ${displayCity}.`
      : "Explore premium properties from our trusted developers across Hyderabad, Bangalore and Goa.";

  const title = selectedName
    ? `${selectedName} Projects${displayCity ? ` in ${displayCity}` : ""}`
    : city
      ? `Properties for Sale in ${displayCity}`
      : "Explore Our Properties";

  return (
    <main className="min-h-dvh min-w-0 bg-background font-sans text-foreground">

      <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-8 sm:pt-12">

        {/* BREADCRUMB */}

        <nav
          aria-label="Breadcrumb"
          className="mb-5 flex flex-wrap gap-2 text-xs text-foreground/60 sm:text-sm"
        >
          <Link
            href="/"
            className="hover:text-brand-green-dark"
          >
            Home
          </Link>

          <span>/</span>

          <Link
            href="/properties"
            className="hover:text-brand-green-dark"
          >
            Properties
          </Link>

          {city && (
            <>
              <span>/</span>
              {selectedName ? (
                <Link href={propertiesHref()} className="hover:text-brand-green-dark">
                  {displayCity}
                </Link>
              ) : (
                <span aria-current="page">{displayCity}</span>
              )}
            </>
          )}

          {selectedName && (
            <>
              <span>/</span>

              <span
                aria-current="page"
                className="[overflow-wrap:anywhere]"
              >
                {selectedName}
              </span>
            </>
          )}
        </nav>

        {/* PAGE HEADER */}

        <header className="border-b border-border-main pb-6">

          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-brand-green-dark">
            Discover Your Next Address
          </p>

          <div className="flex flex-wrap items-center gap-4 sm:gap-6">

            {selectedBuilder && (
              <BuilderLogo
                name={selectedBuilder.name}
                logo={selectedBuilder.logo_url}
                large
              />
            )}

            <h1 className="min-w-0 font-serif text-3xl leading-tight [overflow-wrap:anywhere] sm:text-5xl">
              {title}
            </h1>

          </div>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-foreground/60 sm:text-base">
            {description}
          </p>

        </header>

        {/* CITY FILTER — selecting a location clears the previous builder. */}
        <nav
          aria-labelledby="city-filter-heading"
          className="mt-6 rounded-2xl border border-border-main bg-card p-4 sm:p-6"
        >
          <h2
            id="city-filter-heading"
            className="mb-4 font-serif text-xl font-semibold text-foreground sm:text-2xl"
          >
            Explore by City
          </h2>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
            {cityOptions.map(({ value, label }) => {
              const active = city === value;
              const Icon = value ? MapPin : Globe;
              const href = value
                ? `/properties?city=${encodeURIComponent(value)}`
                : "/properties";

              return (
                <Link
                  key={value}
                  href={href}
                  aria-current={active ? "true" : undefined}
                  className={`flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl border px-2 py-3 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087D23] sm:px-4 ${
                    active
                      ? "border-[#075C1A] bg-[#075C1A] text-white"
                      : "border-border-main bg-background text-foreground hover:border-[#075C1A] hover:bg-[#EAF5EA] hover:text-[#075C1A]"
                  }`}
                >
                  <Icon size={18} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
                  <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        {/* ========================================
            EXPLORE BUILDERS
        ======================================== */}

        {(locationBuilders.length > 0 || city) && (
          <nav
            aria-label="Explore builders"
            className="mt-6 rounded-2xl border border-border-main bg-card p-4 sm:p-6"
          >

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

              <h2 className="font-serif text-xl font-semibold text-brand-navy sm:text-2xl">
                {displayCity ? `Explore Builders in ${displayCity}` : "Explore Builders"}
              </h2>

              <Link
                href={city ? "/properties" : "/builders"}
                className="inline-flex min-h-11 items-center text-xs font-semibold text-brand-green-dark sm:text-sm"
              >
                {city ? "Explore All Locations →" : "View All Builders →"}
              </Link>

            </div>

            {selectedName && (
              <Link
                href={propertiesHref()}
                className="mb-4 inline-flex min-h-11 items-center rounded-lg bg-brand-navy px-4 py-2 text-sm font-semibold text-white"
              >
                {city ? `All Projects in ${displayCity}` : "All Builders & Projects"}
              </Link>
            )}

            {!locationBuilders.length && !loadError && (
              <p className="text-sm text-foreground/60">
                No builders with listed projects in {displayCity} yet.
              </p>
            )}

            <div className="grid grid-cols-2 gap-3 min-[480px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">

              {locationBuilders.map((builder) => {
                const selected =
                  selectedBuilder?.id === builder.id;

                const className = `
                  group flex min-w-0 flex-col
                  items-center gap-3 rounded-xl
                  border bg-white p-3 text-center
                  shadow-sm transition-all
                  duration-300
                  hover:border-brand-green-dark
                  hover:shadow-md
                  ${
                    selected
                      ? "border-brand-green-dark ring-1 ring-brand-green-dark"
                      : "border-border-main"
                  }
                `;

                const content = (
                  <>
                    <BuilderLogo
                      name={builder.name}
                      logo={builder.logo_url}
                    />

                    <span className="flex min-h-8 w-full items-center justify-center text-xs font-semibold leading-snug text-brand-navy [overflow-wrap:anywhere] group-hover:text-brand-green-dark">

                      {builder.name}

                    </span>

                    {selected && (
                      <span className="text-[10px] font-semibold text-brand-green-dark">
                        Selected
                      </span>
                    )}
                  </>
                );

                return (
                  <Link
                    key={builder.id}
                    href={propertiesHref(builder.name)}
                    prefetch={false}
                    aria-current={selected ? "page" : undefined}
                    className={className}
                  >
                    {content}
                  </Link>
                );
              })}

            </div>

          </nav>
        )}

        {/* ========================================
            AVAILABLE PROPERTIES
        ======================================== */}

        <section
          className="mt-8 sm:mt-12"
          aria-labelledby="available-properties"
        >

          <h2
            id="available-properties"
            className="font-serif text-2xl font-semibold text-brand-navy sm:text-4xl"
          >
            {displayCity ? `Available Properties in ${displayCity}` : "Available Properties"}
          </h2>

          {!loadError && !unavailable && (
            <p className="mt-2 text-sm text-foreground/60">
              {properties.length}{" "}
              {properties.length === 1
                ? "property"
                : "properties"}{" "}
              {locationLabel
                ? `in ${locationLabel}`
                : selectedName ? "listed" : "across our locations"}
            </p>
          )}

          {/* ERROR STATE */}

          {loadError || unavailable ? (
            <div
              role="alert"
              className="mt-6 rounded-xl border border-border-main bg-card p-6"
            >

              <h3 className="font-serif text-xl">
                {loadError
                  ? "Listings are temporarily unavailable"
                  : "Builder not available"}
              </h3>

              <Link
                href={propertiesHref()}
                className="mt-4 inline-flex min-h-11 items-center font-semibold text-brand-green-dark"
              >
                {city ? `Explore all properties in ${displayCity}` : "Explore all properties"}
              </Link>

            </div>
          ) : (

            /* BUILDER PROJECT GROUPS */

            <div className="mt-6 space-y-10 sm:space-y-14">

              {groups.map((group) => (
                <section
                  key={group.id}
                  id={group.id}
                  className="min-w-0 scroll-mt-32 border-t border-border-main pt-6 sm:pt-8"
                >

                  {/* BUILDER HEADER */}

                  <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border-main bg-white p-4 shadow-sm sm:p-5">

                    <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-6">

                      {group.id !==
                        "other-properties" && (
                        <BuilderLogo
                          name={group.name}
                          logo={group.logo_url}
                          large
                        />
                      )}

                      <div className="min-w-0">

                        <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-brand-green-dark sm:text-xs">
                          {group.id ===
                          "other-properties"
                            ? "Discover More"
                            : "Explore Developer"}
                        </p>

                        <h3 className="font-serif text-xl font-semibold leading-tight text-brand-navy [overflow-wrap:anywhere] sm:text-3xl">

                          {group.name}

                        </h3>

                        <p className="mt-2 text-xs text-foreground/60 sm:text-sm">

                          {group.projects.length}{" "}

                          {group.projects.length === 1
                            ? "project"
                            : "projects"}

                        </p>

                      </div>

                    </div>

                    {group.id !==
                      "other-properties" &&
                      !selectedName && (
                        <Link
                          href={propertiesHref(group.name)}
                          prefetch={false}
                          className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-brand-green-dark px-4 py-2 text-xs font-semibold text-brand-green-dark transition-colors hover:bg-brand-green-dark hover:text-white sm:w-auto sm:text-sm"
                        >
                          View All Projects →
                        </Link>
                      )}

                  </div>

                  {/* PROPERTY CARDS */}

                  {group.projects.length ? (
                    <ul className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">

                      {group.projects.map(
                        (property) => (
                          <li
                            key={property.id}
                            className="min-w-0"
                          >
                            <PropertyCard
                              property={property}
                            />
                          </li>
                        )
                      )}

                    </ul>
                  ) : (
                    <p className="rounded-xl border border-border-main bg-card p-5 text-sm text-foreground/60">

                      No projects currently listed

                      {displayCity
                        ? ` in ${displayCity}`
                        : ""}

                      . Contact our team for upcoming
                      opportunities.

                    </p>
                  )}

                </section>
              ))}

              {!groups.length && (
                <p className="rounded-xl border border-border-main bg-card p-6 text-foreground/60">
                  {selectedName
                    ? `No projects currently listed by ${selectedName}${displayCity ? ` in ${displayCity}` : ""}.`
                    : displayCity
                      ? `More properties in ${displayCity} coming soon.`
                      : "More properties coming soon."}
                </p>
              )}

            </div>
          )}

        </section>

        {/* ========================================
            CONTACT SECTION
        ======================================== */}

        <section className="mt-12 rounded-2xl bg-brand-navy px-5 py-10 text-center text-white sm:mt-20 sm:px-12 sm:py-14">

          <p className="mb-3 text-xs uppercase tracking-[0.2em] text-brand-yellow">
            Personalised Property Assistance
          </p>

          <h2 className="font-serif text-2xl sm:text-4xl">
            Find Your Dream Property
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-white/75">
            Our real estate specialists can help
            you discover properties that match
            your requirements, lifestyle and
            budget.
          </p>

          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">

            <Link
              href="/contact"
              className="inline-flex min-h-12 items-center justify-center rounded-lg bg-brand-yellow px-6 py-3 text-sm font-semibold text-brand-navy"
            >
              Contact Our Team
            </Link>

            <a
              href={`https://wa.me/916305370324?text=${encodeURIComponent(
                selectedName
                  ? `Hi Raon Estate, I am interested in ${selectedName} projects${displayCity ? ` in ${displayCity}` : ""}.`
                  : `Hi Raon Estate, I am interested in buying a property${displayCity ? ` in ${displayCity}` : ""}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center rounded-lg border border-white/40 px-6 py-3 text-sm font-semibold transition-colors hover:border-brand-yellow hover:text-brand-yellow"
            >
              WhatsApp Us
            </a>

          </div>

        </section>

      </div>

    </main>
  );
}