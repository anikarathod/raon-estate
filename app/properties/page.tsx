
import Link from "next/link";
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
  "w-full min-w-0 rounded-lg border border-border-main bg-background px-4 py-3.5 text-sm text-foreground outline-none transition-all focus:border-champagne focus:ring-1 focus:ring-champagne";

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

  // Ignore per-square-foot prices

  if (/per\s*(sq|sft)|\/\s*(sq|sft)|psf/.test(text)) {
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
// SEARCH ICON
// ========================================

function SearchIcon({
  size = 18,
}: {
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </svg>
  );
}

// ========================================
// FILTER ICON
// ========================================

function FilterIcon({
  size = 20,
}: {
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 6h16" />
      <path d="M4 12h16" />
      <path d="M4 18h16" />
      <circle cx="8" cy="6" r="2" fill="currentColor" />
      <circle cx="16" cy="12" r="2" fill="currentColor" />
      <circle cx="10" cy="18" r="2" fill="currentColor" />
    </svg>
  );
}

// ========================================
// BUDGET FILTER COMPONENT
// ========================================

function BudgetFilter({
  name,
  label,
  emptyLabel,
  value,
  options,
}: {
  name: string;
  label: string;
  emptyLabel: string;
  value: number | null;
  options: {
    value: number;
    label: string;
  }[];
}) {
  return (
    <div>
      <label htmlFor={name} className={labelClass}>
        {label}
      </label>

      <select
        id={name}
        name={name}
        defaultValue={value === null ? "" : String(value)}
        className={inputClass}
      >
        <option value="">
          {emptyLabel}
        </option>

        {options.map((budget) => (
          <option
            key={budget.value}
            value={budget.value}
          >
            {budget.label}
          </option>
        ))}

        {value !== null &&
          !options.some(
            (budget) => budget.value === value
          ) && (
            <option value={value}>
              ₹{value.toLocaleString("en-IN")}
            </option>
          )}
      </select>
    </div>
  );
}

// ========================================
// MAIN PROPERTIES PAGE
// ========================================

export default async function PropertiesPage({
  searchParams,
}: PropertiesPageProps) {
  const params = await searchParams;

  const builder = getParam(params.builder);
  // Builder pages always show projects across all cities.
  const city = builder ? "" : getParam(params.city);
  const category = getParam(params.category);
  const search = getParam(params.search);
  const possession = getParam(params.possession);

  const minPrice = getPrice(
    getParam(params.minPrice)
  );

  const maxPrice = getPrice(
    getParam(params.maxPrice)
  );

  const isNewProjects =
    category === "new_project";

  const invalidBudget =
    minPrice !== null &&
    maxPrice !== null &&
    minPrice > maxPrice;

  const activeFilterCount = [
    Boolean(city),
    Boolean(category),
    Boolean(search),
    Boolean(possession),
    minPrice !== null,
    maxPrice !== null,
  ].filter(Boolean).length;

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
    .order("created_at", {
      ascending: false,
    })
    .order("id", {
      ascending: false,
    });

  if (selectedBuilder) {
    query = query.eq(
      "builder_id",
      selectedBuilder.id
    );
  }

  if (city) {
    query = query.eq(
      "location_city",
      city
    );
  }

  if (category) {
    query = query.eq(
      "category",
      category
    );
  }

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

  // Fetch active builder names for the property cards.
  const builderIds = [...new Set<string>(
    (data ?? []).map((property) => property.builder_id)
      .filter((id): id is string => typeof id === "string" && id.length > 0)
  )];
  const builderNames = new Map<string, string>();

  if (builderIds.length > 0) {
    const { data: cardBuilders, error: cardBuilderError } = await supabase
      .from("builders")
      .select("id, name")
      .eq("is_active", true)
      .in("id", builderIds);

    if (cardBuilderError) {
      console.error("Error fetching card builders:", cardBuilderError.message);
    } else {
      for (const item of cardBuilders ?? []) {
        builderNames.set(item.id, item.name);
      }
    }
  }

  // ========================================
  // APPLY ADDITIONAL FILTERS
  // ========================================

  const properties = invalidBudget
    ? []
    : (data ?? []).filter((property) => {

        // Search by project name or locality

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

        // Possession filtering

        if (possession) {
          const propertyPossession =
            normalizeStatus(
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

  const clearFiltersHref = builder
    ? `/properties?builder=${encodeURIComponent(builder)}`
    : "/properties";

  const projectMode = Boolean(
    builder || isNewProjects
  );

  const resultLabel = projectMode
    ? properties.length === 1
      ? "project"
      : "projects"
    : properties.length === 1
      ? "property"
      : "properties";

  const hasError = Boolean(
    error || builderError
  );

  // ========================================
  // PAGE DESIGN
  // ========================================

  return (
    <div className="min-h-screen bg-background font-sans text-foreground">

      {/* Global Navbar is already in app/layout.tsx */}

      <main className={`mx-auto max-w-7xl px-5 pb-20 sm:px-8 ${builder ? "pt-6 sm:pt-8" : "pt-10 sm:pt-14"}`}>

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

        {/* PAGE HEADER */}

        <header className={`border-b border-border-main ${builder ? "pb-5" : "pb-8"}`}>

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
                  className="ml-3 flex h-7 w-7 items-center justify-center rounded-full border border-border-main text-lg transition-colors hover:border-champagne hover:text-champagne"
                >
                  ×
                </Link>

              </div>

              <Link
                href="/builders"
                className="text-sm text-champagne underline underline-offset-4"
              >
                Explore Other Builders
              </Link>

            </div>

          )}

          {/* QUICK CITY FILTERS */}

          {!builder && (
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
          )}

        </header>

        {/* ========================================
            COLLAPSIBLE PROPERTY FILTERS
        ======================================== */}

        <details
          key={JSON.stringify(params)}
          className="group mt-6"
        >

          {/* FILTER BUTTON */}

          <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-4 rounded-xl border border-border-main bg-card px-4 py-4 shadow-sm sm:px-6 [&::-webkit-details-marker]:hidden">

            <div className="flex items-center gap-3">

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border-main bg-background text-champagne">

                <FilterIcon size={21} />

              </div>

              <div>

                <h2 className="font-serif text-lg sm:text-xl">
                  Refine Your Search
                </h2>

                <p className="mt-1 hidden text-xs text-foreground/50 sm:block">
                  Find properties that match your preferences
                </p>

              </div>

            </div>

            <span className="inline-flex items-center justify-center gap-2 rounded-lg bg-charcoal px-5 py-3 text-sm font-medium text-warm-white transition-colors hover:bg-champagne hover:text-charcoal">

              <span className="group-open:hidden">
                Filters
              </span>

              <span className="hidden group-open:inline">
                Hide Filters
              </span>

              {activeFilterCount > 0 && (

                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-champagne px-1 text-xs font-semibold text-charcoal">

                  {activeFilterCount}

                </span>

              )}

              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="transition-transform duration-300 group-open:rotate-180"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>

            </span>

          </summary>

          {/* EXPANDED FILTER PANEL */}

          <div className="mt-3 rounded-xl border border-border-main bg-card p-5 shadow-sm sm:p-6">

            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">

              <div>

                <h3 className="font-serif text-xl sm:text-2xl">

                  {builder
                    ? "Filter Builder Projects"
                    : "Find Your Ideal Property"}

                </h3>

                <p className="mt-1 text-sm text-foreground/50">
                  {builder
                    ? "Select your preferred budget and property type."
                    : "Select your preferred location, budget and property type."}
                </p>

              </div>

              {activeFilterCount > 0 && (

                <Link
                  href={clearFiltersHref}
                  className="inline-flex items-center gap-2 text-sm text-foreground/60 transition-colors hover:text-champagne"
                >

                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 12a9 9 0 1 0 9-9 9.7 9.7 0 0 0-6.7 2.7L3 8" />
                    <path d="M3 3v5h5" />
                  </svg>

                  Reset Filters

                </Link>

              )}

            </div>

            {/* FILTER FORM */}

            <form
              action="/properties"
              method="GET"
              className="space-y-5"
            >

              {builder && (

                <input
                  type="hidden"
                  name="builder"
                  value={builder}
                />

              )}

              {/* LOCATION AND SEARCH */}

              <div className={`grid grid-cols-1 gap-4 ${builder ? "" : "md:grid-cols-[1fr_2fr]"}`}>

                {!builder && (
                  <div>

                    <label
                      htmlFor="filter-city"
                      className={labelClass}
                    >
                      Location
                    </label>

                    <select
                      id="filter-city"
                      name="city"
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

                  </div>
                )}

                <div>

                  <label
                    htmlFor="filter-search"
                    className={labelClass}
                  >
                    Search Property
                  </label>

                  <div className="relative">

                    <div className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-champagne">

                      <SearchIcon size={18} />

                    </div>

                    <input
                      id="filter-search"
                      type="search"
                      name="search"
                      defaultValue={search}
                      placeholder="Search locality or project name"
                      className={`${inputClass} pl-12`}
                    />

                  </div>

                </div>

              </div>

              {/* ADVANCED FILTER OPTIONS */}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

                <BudgetFilter
                  name="minPrice"
                  label="Minimum Budget"
                  emptyLabel="No Minimum"
                  value={minPrice}
                  options={minimumBudgets}
                />

                <BudgetFilter
                  name="maxPrice"
                  label="Maximum Budget"
                  emptyLabel="No Maximum"
                  value={maxPrice}
                  options={maximumBudgets}
                />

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

              {/* APPLY FILTERS */}

              <div className="flex flex-col items-center justify-between gap-4 border-t border-border-main pt-5 sm:flex-row">

                <p className="text-xs text-foreground/50">

                  {builder
                    ? `Searching projects by ${builderName}`
                    : "Discover properties across Goa, Hyderabad and Bangalore."}

                </p>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-3 rounded-lg bg-champagne px-8 py-3.5 text-sm font-semibold text-charcoal transition-all duration-300 hover:bg-charcoal hover:text-warm-white sm:w-auto"
                >

                  <SearchIcon size={18} />

                  Apply Filters

                </button>

              </div>

            </form>

          </div>

        </details>

        {/* ACTIVE FILTER SUMMARY */}

        {activeFilterCount > 0 && (

          <div className="mt-5 flex flex-wrap items-center gap-2">

            <span className="mr-2 text-xs font-medium uppercase tracking-wider text-foreground/50">
              Active Filters
            </span>

            {city && (
              <span className="rounded-full border border-border-main bg-card px-3 py-2 text-xs">
                {displayCity(city)}
              </span>
            )}

            {search && (
              <span className="rounded-full border border-border-main bg-card px-3 py-2 text-xs">
                Search: {search}
              </span>
            )}

            {minPrice !== null && (
              <span className="rounded-full border border-border-main bg-card px-3 py-2 text-xs">
                Min: ₹{minPrice.toLocaleString("en-IN")}
              </span>
            )}

            {maxPrice !== null && (
              <span className="rounded-full border border-border-main bg-card px-3 py-2 text-xs">
                Max: ₹{maxPrice.toLocaleString("en-IN")}
              </span>
            )}

            {category && (
              <span className="rounded-full border border-border-main bg-card px-3 py-2 text-xs">

                {categories.find(
                  (item) => item.value === category
                )?.label || category}

              </span>
            )}

            {possession && (
              <span className="rounded-full border border-border-main bg-card px-3 py-2 text-xs">

                {possessionOptions.find(
                  (item) => item.value === possession
                )?.label || possession}

              </span>
            )}

            <Link
              href={clearFiltersHref}
              className="ml-2 text-xs font-medium text-champagne underline underline-offset-4"
            >
              Clear All
            </Link>

          </div>

        )}

        {/* INVALID BUDGET WARNING */}

        {invalidBudget && (

          <p
            role="alert"
            className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >

            Minimum budget cannot be greater than maximum
            budget. Please adjust your filters.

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

              Refresh the page to try again or contact our
              team about available properties.

            </p>

            <Link
              href="/contact"
              className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-charcoal px-5 text-sm font-medium text-warm-white"
            >

              Contact Us

            </Link>

          </div>

        ) : properties.length === 0 ? (

          <div className="mt-10 rounded-xl border border-border-main bg-card px-6 py-16 text-center">

            {/* NO MATCHING PROPERTIES */}

            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-background text-champagne">

              <SearchIcon size={30} />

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
                  className="rounded-lg bg-champagne px-6 py-3 text-sm font-medium text-charcoal transition-colors hover:bg-charcoal hover:text-white"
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

          <section className={builder ? "mt-6" : "mt-10"}>

            {/* MATCHING PROPERTY CARDS */}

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

                  <PropertyCard
                    property={{
                      ...property,
                      builder_name: builderNames.get(property.builder_id) ?? null,
                    }}
                  />

                </li>

              ))}

            </ul>

          </section>

        )}

        {/* ========================================
            CONTACT CALL TO ACTION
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

            Our real estate specialists can help you discover
            properties that match your requirements,
            lifestyle and budget.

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
