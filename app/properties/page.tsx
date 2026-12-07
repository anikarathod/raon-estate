
import Link from "next/link";

import Navbar from "@/components/Navbar";
import PropertyCard from "@/components/PropertyCard";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type PropertiesPageProps = {
  searchParams: Promise<{
    city?: string | string[];
    category?: string | string[];
    search?: string | string[];
    minPrice?: string | string[];
    maxPrice?: string | string[];
    possession?: string | string[];
    builder?: string | string[];
  }>;
};

const cities = ["Hyderabad", "Bengaluru", "Goa"] as const;

const categories = [
  { value: "apartment", label: "Apartment" },
  { value: "villa", label: "Luxury Villa" },
  { value: "independent_house", label: "Independent House" },
  { value: "plot", label: "Residential Plot" },
  { value: "commercial", label: "Commercial" },
  { value: "new_project", label: "New Project" },
];

const possessionOptions = [
  { value: "ready_to_move", label: "Ready to Move" },
  { value: "under_construction", label: "Under Construction" },
  { value: "new_launch", label: "New Launch" },
];

const minimumBudgets = [
  { value: 2500000, label: "₹25 Lakh" },
  { value: 5000000, label: "₹50 Lakh" },
  { value: 7500000, label: "₹75 Lakh" },
  { value: 10000000, label: "₹1 Cr" },
  { value: 20000000, label: "₹2 Cr" },
  { value: 30000000, label: "₹3 Cr" },
  { value: 50000000, label: "₹5 Cr" },
  { value: 50000001, label: "Above ₹5 Cr" },
  { value: 100000000, label: "₹10 Cr" },
];

const maximumBudgets = [
  { value: 5000000, label: "₹50 Lakh" },
  { value: 7500000, label: "₹75 Lakh" },
  { value: 9999999, label: "Under ₹1 Cr" },
  { value: 10000000, label: "₹1 Cr" },
  { value: 15000000, label: "₹1.5 Cr" },
  { value: 20000000, label: "₹2 Cr" },
  { value: 30000000, label: "₹3 Cr" },
  { value: 50000000, label: "₹5 Cr" },
  { value: 100000000, label: "₹10 Cr" },
  { value: 200000000, label: "₹20 Cr" },
];

const inputClass =
  "w-full min-w-0 rounded-lg border border-border-main " +
  "bg-background px-4 py-3.5 text-sm text-foreground " +
  "outline-none transition-all focus:border-champagne " +
  "focus:ring-1 focus:ring-champagne";

const labelClass =
  "mb-2 block text-xs font-medium uppercase tracking-wider text-foreground/60";

// ========================================
// HELPER FUNCTIONS
// ========================================

function getParam(value?: string | string[]) {
  return typeof value === "string" ? value.trim() : "";
}

function getPrice(value: string) {
  if (!value) return null;

  const number = Number(value);

  return Number.isFinite(number) && number >= 0
    ? number
    : null;
}

function displayCity(city: string) {
  return city === "Bengaluru" ? "Bangalore" : city;
}

// Convert price labels into numeric rupee values.

function parsePrice(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0
      ? value
      : null;
  }

  if (typeof value !== "string") return null;

  const text = value
    .toLowerCase()
    .replace(/,/g, "")
    .trim();

  // Do not treat per-square-foot rates as total prices.

  if (
    /per\s*(sq|sft)|\/\s*(sq|sft)|psf/.test(text)
  ) {
    return null;
  }

  const match = text.match(
    /(\d+(?:\.\d+)?)\s*(crores?|cr|lakhs?|lacs?|lac|l|million|thousand|k)?\b/
  );

  if (!match) return null;

  const amount = Number(match[1]);
  const unit = match[2] || "";

  if (unit === "cr" || unit.startsWith("crore")) {
    return amount * 10000000;
  }

  if (
    unit === "l" ||
    unit.startsWith("lakh") ||
    unit.startsWith("lac")
  ) {
    return amount * 100000;
  }

  if (unit === "million") {
    return amount * 1000000;
  }

  if (unit === "thousand" || unit === "k") {
    return amount * 1000;
  }

  return amount;
}

function normalizeStatus(value: unknown) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

// ========================================
// MAIN PROPERTIES PAGE
// ========================================

export default async function PropertiesPage({
  searchParams,
}: PropertiesPageProps) {
  const params = await searchParams;

  const city = getParam(params.city);
  const category = getParam(params.category);
  const search = getParam(params.search);
  const possession = getParam(params.possession);

  // Read selected builder from URL

  const builder = getParam(params.builder);

  const minPrice = getPrice(
    getParam(params.minPrice)
  );

  const maxPrice = getPrice(
    getParam(params.maxPrice)
  );

  const isNewProjects = category === "new_project";

  const invalidBudget =
    minPrice !== null &&
    maxPrice !== null &&
    minPrice > maxPrice;

  const hasFilters = Boolean(
    city ||
    category ||
    search ||
    possession ||
    builder ||
    minPrice !== null ||
    maxPrice !== null
  );

  // ========================================
  // FIND SELECTED BUILDER
  // ========================================

  let selectedBuilder: {
    id: string;
    name: string;
  } | null = null;

  let builderError = false;
  let builderNotFound = false;

  if (builder) {
    const {
      data: builderData,
      error: fetchBuilderError,
    } = await supabase
      .from("builders")
      .select("id, name")
      .eq("name", builder)
      .eq("is_active", true)
      .maybeSingle();

    if (fetchBuilderError) {
      console.error(
        "Error fetching builder:",
        fetchBuilderError.message
      );

      builderError = true;

    } else if (!builderData) {
      builderNotFound = true;

    } else {
      selectedBuilder = builderData;
    }
  }

  // ========================================
  // FETCH PROPERTIES FROM SUPABASE
  // ========================================

  let query = supabase
    .from("properties")
    .select("*")
    .eq("listing_type", "buy")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  // Filter by builder ID

  if (selectedBuilder) {
    query = query.eq(
      "builder_id",
      selectedBuilder.id
    );
  }

  // Filter by city

  if (city) {
    query = query.eq("location_city", city);
  }

  // Filter by property category

  if (category) {
    query = query.eq("category", category);
  }

  // Do not show unrelated properties when
  // the requested builder does not exist.

  const { data, error } =
    builderNotFound || builderError
      ? { data: [], error: null }
      : await query;

  if (error) {
    console.error(
      "Error fetching properties:",
      error.message
    );
  }

  // ========================================
  // APPLY ADDITIONAL FILTERS
  // ========================================

  const properties = invalidBudget
    ? []
    : (data ?? []).filter((property) => {

        // Search project name, locality or city

        if (search) {
          const keyword = search.toLowerCase();

          const searchableText = [
            property.title,
            property.location_area,
            property.location_city,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

          if (!searchableText.includes(keyword)) {
            return false;
          }
        }

        // Budget filtering

        if (
          minPrice !== null ||
          maxPrice !== null
        ) {
          const price =
            parsePrice(property.price) ??
            parsePrice(property.price_label);

          if (price === null) {
            return false;
          }

          if (
            minPrice !== null &&
            price < minPrice
          ) {
            return false;
          }

          if (
            maxPrice !== null &&
            price > maxPrice
          ) {
            return false;
          }
        }

        // Possession status filtering

        if (possession) {
          const propertyPossession = normalizeStatus(
            property.possession_status ??
            property.possession ??
            property.status
          );

          if (
            propertyPossession !==
            normalizeStatus(possession)
          ) {
            return false;
          }
        }

        return true;
      });

  // ========================================
  // DYNAMIC PAGE TITLE
  // ========================================

  const builderName =
    selectedBuilder?.name || builder;

  const title = builder
    ? city
      ? `${builderName} Projects in ${displayCity(city)}`
      : `${builderName} Projects`
    : isNewProjects
      ? city
        ? `New Projects in ${displayCity(city)}`
        : "New Projects"
      : city
        ? `Properties for Sale in ${displayCity(city)}`
        : "Explore Our Properties";

  // Preserve all filters when changing cities

  const preservedFilters = {
    ...(builder ? { builder } : {}),
    ...(category ? { category } : {}),
    ...(search ? { search } : {}),
    ...(possession ? { possession } : {}),

    ...(minPrice !== null
      ? { minPrice: String(minPrice) }
      : {}),

    ...(maxPrice !== null
      ? { maxPrice: String(maxPrice) }
      : {}),
  };

  // Reset search filters but retain selected builder

  const clearFiltersHref = builder
    ? `/properties?builder=${encodeURIComponent(builder)}`
    : "/properties";

  const projectMode = Boolean(builder || isNewProjects);

  const resultLabel = projectMode
    ? properties.length === 1
      ? "project"
      : "projects"
    : properties.length === 1
      ? "property"
      : "properties";

  const hasError = Boolean(error || builderError);

  // ========================================
  // PAGE DESIGN
  // ========================================

  return (
    <div className="min-h-screen bg-background font-sans text-foreground">

      {/* NAVBAR */}

      <div className="relative h-20">
        <Navbar />
      </div>

      <main className="mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 sm:pt-14">

        {/* BREADCRUMB */}

        <div className="mb-6 flex flex-wrap items-center gap-2 text-sm text-foreground/60">

          <Link
            href="/"
            className="transition-colors hover:text-champagne"
          >
            Home
          </Link>

          <span>/</span>

          <Link
            href="/properties"
            className="transition-colors hover:text-champagne"
          >
            Properties
          </Link>

          {builder && (
            <>
              <span>/</span>

              <Link
                href={`/properties?builder=${encodeURIComponent(builder)}`}
                className="text-champagne hover:underline"
              >
                {builderName}
              </Link>
            </>
          )}

          {city && (
            <>
              <span>/</span>

              <span className="text-foreground">
                {displayCity(city)}
              </span>
            </>
          )}

        </div>

        {/* ========================================
            PAGE HEADER
        ======================================== */}

        <header className="border-b border-border-main pb-8">

          <p className="mb-3 text-xs font-medium uppercase tracking-[0.25em] text-champagne">

            {builder
              ? "Explore Our Developers"
              : "Discover Your Next Address"}

          </p>

          <h1 className="font-serif text-4xl leading-tight sm:text-5xl">
            {title}
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-foreground/60 sm:text-lg">

            {builder
              ? `Discover available properties by ${builderName}. Explore projects, locations and opportunities with Raon Estate.`
              : "Explore exceptional properties for sale across Hyderabad, Bangalore and Goa. Find your perfect property with Raon Estate."}

          </p>

          {/* SELECTED BUILDER */}

          {builder && (

            <div className="mt-6 flex flex-wrap items-center gap-3">

              <div className="inline-flex items-center gap-3 rounded-lg border border-champagne/40 bg-card px-4 py-3">

                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-champagne"
                  aria-hidden="true"
                >
                  <rect
                    x="4"
                    y="3"
                    width="16"
                    height="18"
                    rx="1"
                  />
                  <path d="M9 21v-4h6v4" />
                  <path d="M9 7h.01M15 7h.01M9 12h.01M15 12h.01" />
                </svg>

                <div>

                  <p className="text-[10px] uppercase tracking-widest text-foreground/50">
                    Selected Builder
                  </p>

                  <p className="mt-1 text-sm font-semibold">
                    {builderName}
                  </p>

                </div>

                <Link
                  href={{
                    pathname: "/properties",
                    query: {
                      ...(city ? { city } : {}),
                      ...(category ? { category } : {}),
                      ...(search ? { search } : {}),
                      ...(possession ? { possession } : {}),
                      ...(minPrice !== null
                        ? { minPrice: String(minPrice) }
                        : {}),
                      ...(maxPrice !== null
                        ? { maxPrice: String(maxPrice) }
                        : {}),
                    },
                  }}
                  aria-label="Remove builder filter"
                  className="ml-3 flex h-7 w-7 items-center justify-center rounded-full border border-border-main text-lg hover:border-champagne hover:text-champagne"
                >
                  ×
                </Link>

              </div>

              <Link
                href="/"
                className="text-sm text-champagne underline underline-offset-4"
              >
                Explore Other Builders
              </Link>

            </div>

          )}

          {/* ========================================
              QUICK CITY FILTERS
          ======================================== */}

          <nav
            aria-label="Filter properties by location"
            className="mt-6 flex flex-wrap gap-2"
          >

            {["", ...cities].map((name) => {
              const selected = city === name;

              return (
                <Link
                  key={name || "all"}
                  href={{
                    pathname: "/properties",
                    query: {
                      ...preservedFilters,
                      ...(name ? { city: name } : {}),
                    },
                  }}
                  aria-current={
                    selected ? "page" : undefined
                  }
                  className={`inline-flex min-h-11 items-center rounded-full border px-5 text-sm transition-all ${
                    selected
                      ? "border-charcoal bg-charcoal text-warm-white"
                      : "border-border-main hover:border-champagne hover:bg-card"
                  }`}
                >
                  {name
                    ? displayCity(name)
                    : "All Locations"}
                </Link>
              );
            })}

          </nav>

        </header>

        {/* ========================================
            ADVANCED SEARCH FILTERS
        ======================================== */}

        <section className="mt-8 rounded-xl border border-border-main bg-card p-5 shadow-sm sm:p-6">

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

            <h2 className="font-serif text-2xl">

              {builder
                ? "Filter Builder Projects"
                : "Find Your Property"}

            </h2>

            {hasFilters && (

              <Link
                href={clearFiltersHref}
                className="text-sm text-foreground/60 underline underline-offset-4 transition-colors hover:text-champagne"
              >

                {builder
                  ? "Reset Search Filters"
                  : "Clear All Filters"}

              </Link>

            )}

          </div>

          <form
            action="/properties"
            method="GET"
            className="space-y-4"
          >

            {/* IMPORTANT:
                Retain the selected builder
                when applying other filters.
            */}

            {builder && (
              <input
                type="hidden"
                name="builder"
                value={builder}
              />
            )}

            {/* MAIN SEARCH ROW */}

            <div className="grid gap-3 md:grid-cols-[220px_1fr_auto]">

              {/* CITY */}

              <select
                name="city"
                aria-label="Select city"
                defaultValue={city}
                className={inputClass}
              >

                <option value="">
                  All Locations
                </option>

                {cities.map((name) => (
                  <option
                    key={name}
                    value={name}
                  >
                    {displayCity(name)}
                  </option>
                ))}

              </select>

              {/* SEARCH */}

              <input
                type="search"
                name="search"
                aria-label="Search locality or project"
                defaultValue={search}
                placeholder="Search locality or project name"
                className={inputClass}
              />

              {/* SEARCH BUTTON */}

              <button
                type="submit"
                className="flex items-center justify-center gap-2 rounded-lg bg-champagne px-8 py-3.5 text-sm font-semibold uppercase tracking-wider text-charcoal transition-all hover:bg-charcoal hover:text-white"
              >

                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-4-4" />
                </svg>

                Search

              </button>

            </div>

            {/* SECONDARY FILTERS */}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">

              {/* MINIMUM BUDGET */}

              <div>

                <label
                  htmlFor="minPrice"
                  className={labelClass}
                >
                  Minimum Budget
                </label>

                <select
                  id="minPrice"
                  name="minPrice"
                  defaultValue={
                    minPrice === null
                      ? ""
                      : String(minPrice)
                  }
                  className={inputClass}
                >

                  <option value="">
                    No Minimum
                  </option>

                  {minimumBudgets.map((budget) => (
                    <option
                      key={budget.value}
                      value={budget.value}
                    >
                      {budget.label}
                    </option>
                  ))}

                  {minPrice !== null &&
                    !minimumBudgets.some(
                      (budget) => budget.value === minPrice
                    ) && (
                      <option value={minPrice}>
                        ₹{minPrice.toLocaleString("en-IN")}
                      </option>
                    )}

                </select>

              </div>

              {/* MAXIMUM BUDGET */}

              <div>

                <label
                  htmlFor="maxPrice"
                  className={labelClass}
                >
                  Maximum Budget
                </label>

                <select
                  id="maxPrice"
                  name="maxPrice"
                  defaultValue={
                    maxPrice === null
                      ? ""
                      : String(maxPrice)
                  }
                  className={inputClass}
                >

                  <option value="">
                    No Maximum
                  </option>

                  {maximumBudgets.map((budget) => (
                    <option
                      key={budget.value}
                      value={budget.value}
                    >
                      {budget.label}
                    </option>
                  ))}

                  {maxPrice !== null &&
                    !maximumBudgets.some(
                      (budget) => budget.value === maxPrice
                    ) && (
                      <option value={maxPrice}>
                        ₹{maxPrice.toLocaleString("en-IN")}
                      </option>
                    )}

                </select>

              </div>

              {/* PROPERTY TYPE */}

              <div>

                <label
                  htmlFor="category"
                  className={labelClass}
                >
                  Property Type
                </label>

                <select
                  id="category"
                  name="category"
                  defaultValue={category}
                  className={inputClass}
                >

                  <option value="">
                    All Property Types
                  </option>

                  {categories.map((item) => (
                    <option
                      key={item.value}
                      value={item.value}
                    >
                      {item.label}
                    </option>
                  ))}

                </select>

              </div>

              {/* POSSESSION STATUS */}

              <div>

                <label
                  htmlFor="possession"
                  className={labelClass}
                >
                  Possession Status
                </label>

                <select
                  id="possession"
                  name="possession"
                  defaultValue={possession}
                  className={inputClass}
                >

                  <option value="">
                    All Possession Statuses
                  </option>

                  {possessionOptions.map((item) => (
                    <option
                      key={item.value}
                      value={item.value}
                    >
                      {item.label}
                    </option>
                  ))}

                </select>

              </div>

            </div>

            <div className="flex justify-end">

              <button
                type="submit"
                className="rounded-lg bg-charcoal px-7 py-3 text-sm font-medium text-warm-white transition-colors hover:bg-champagne hover:text-charcoal"
              >
                Apply Filters
              </button>

            </div>

          </form>

        </section>

        {/* INVALID BUDGET */}

        {invalidBudget && (

          <p
            role="alert"
            className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            Minimum budget cannot be greater than
            maximum budget. Please adjust your filters.
          </p>

        )}

        {/* ========================================
            PROPERTY RESULTS
        ======================================== */}

        {hasError ? (

          <div
            role="alert"
            className="mt-8 rounded-xl border border-border-main bg-card p-8"
          >

            <h2 className="font-serif text-2xl">
              Listings are temporarily unavailable
            </h2>

            <p className="mt-3 text-foreground/60">
              Refresh the page to try again or contact
              our team about available properties.
            </p>

            <Link
              href="/contact"
              className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-charcoal px-5 text-sm font-medium text-warm-white"
            >
              Contact Us
            </Link>

          </div>

        ) : properties.length === 0 ? (

          /* EMPTY RESULTS */

          <div className="mt-10 rounded-xl border border-border-main bg-card px-6 py-16 text-center">

            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-background">

              <svg
                width="30"
                height="30"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>

            </div>

            <h2 className="font-serif text-3xl">

              {builderNotFound
                ? "Builder Not Available"
                : builder
                  ? `No Matching Projects by ${builderName}`
                  : "No Matching Properties Found"}

            </h2>

            <p className="mx-auto mt-4 max-w-lg leading-relaxed text-foreground/60">

              {builderNotFound
                ? "This builder is currently unavailable. Explore our other developers and properties."
                : builder
                  ? `There are currently no projects by ${builderName} matching your selected filters. Contact our team for upcoming opportunities.`
                  : "We couldn't find properties matching your selected filters. Try adjusting your budget or location."}

            </p>

            <div className="mt-7 flex flex-wrap justify-center gap-3">

              {builder && !builderNotFound && (

                <Link
                  href={clearFiltersHref}
                  className="rounded-lg bg-champagne px-6 py-3 text-sm font-medium text-charcoal hover:bg-charcoal hover:text-white"
                >
                  View All {builderName} Projects
                </Link>

              )}

              <Link
                href="/properties"
                className="rounded-lg bg-charcoal px-6 py-3 text-sm font-medium text-warm-white transition-colors hover:bg-champagne hover:text-charcoal"
              >
                View All Properties
              </Link>

              <Link
                href="/contact"
                className="rounded-lg border border-border-main px-6 py-3 text-sm font-medium transition-colors hover:border-champagne"
              >
                Talk to an Advisor
              </Link>

            </div>

          </div>

        ) : (

          /* MATCHING PROPERTY CARDS */

          <section className="mt-10">

            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">

              <div>

                <h2 className="font-serif text-2xl sm:text-3xl">

                  {builder
                    ? `Projects by ${builderName}`
                    : isNewProjects
                      ? "Available Projects"
                      : "Available Properties"}

                </h2>

                <p className="mt-2 text-sm text-foreground/60">

                  Showing {properties.length}{" "}
                  {resultLabel}

                  {city
                    ? ` in ${displayCity(city)}`
                    : ""}

                </p>

              </div>

              <span className="rounded-full bg-card px-4 py-2 text-xs font-medium text-foreground/60">
                Newest Listings First
              </span>

            </div>

            {/* PROPERTY GRID */}

            <ul className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">

              {properties.map((property) => (

                <li
                  key={property.id}
                  className="min-w-0"
                >
                  <PropertyCard property={property} />
                </li>

              ))}

            </ul>

          </section>

        )}

        {/* ========================================
            CONTACT CTA
        ======================================== */}

        <section className="mt-20 rounded-xl bg-charcoal px-6 py-12 text-center text-warm-white sm:px-12">

          <p className="mb-3 text-xs uppercase tracking-[0.25em] text-champagne">
            Personalised Property Assistance
          </p>

          <h2 className="font-serif text-3xl sm:text-4xl">

            {builder
              ? `Interested in ${builderName} Projects?`
              : "Haven't Found Your Dream Property?"}

          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">
            Our real estate specialists can help you
            discover properties that match your
            requirements, lifestyle and budget.
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-3">

            <Link
              href="/contact"
              className="rounded-lg bg-champagne px-7 py-3.5 text-sm font-semibold text-charcoal transition-colors hover:bg-white"
            >
              Contact Our Team
            </Link>

            <a
              href={`https://wa.me/916305370324?text=${encodeURIComponent(
                builder
                  ? `Hi Raon Estate, I am interested in ${builderName} projects. Please share more details.`
                  : "Hi Raon Estate, I am interested in buying a property."
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-white/30 px-7 py-3.5 text-sm font-medium transition-colors hover:border-champagne hover:text-champagne"
            >
              WhatsApp Us
            </a>

          </div>

        </section>

      </main>

    </div>
  );
}
