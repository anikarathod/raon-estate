
import Link from "next/link";

import Navbar from "@/components/Navbar";
import PropertyCard from "@/components/PropertyCard";
import { supabase } from "@/lib/supabase";

type PropertiesPageProps = {
  searchParams: Promise<{
    city?: string | string[];
    category?: string | string[];
    search?: string | string[];
    minPrice?: string | string[];
    maxPrice?: string | string[];
    possession?: string | string[];
  }>;
};

const cities = ["Hyderabad", "Bengaluru", "Goa"] as const;

const categories = [
  { value: "apartment", label: "Apartment" },
  { value: "villa", label: "Luxury Villa" },
  { value: "independent_house", label: "Independent House" },
  { value: "plot", label: "Residential Plot" },
  { value: "new_project", label: "New Project" },
];

const possessionOptions = [
  { value: "ready_to_move", label: "Ready to Move" },
  { value: "under_construction", label: "Under Construction" },
  { value: "new_launch", label: "New Launch" },
];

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

// Convert price labels such as ₹85 Lakh or ₹1.5 Cr
// into numeric rupee values.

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

  // Do not interpret per-square-foot prices as total prices.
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

export default async function PropertiesPage({
  searchParams,
}: PropertiesPageProps) {
  const params = await searchParams;

  const city = getParam(params.city);
  const category = getParam(params.category);
  const search = getParam(params.search);
  const possession = getParam(params.possession);

  const minPrice = getPrice(getParam(params.minPrice));
  const maxPrice = getPrice(getParam(params.maxPrice));

  const isNewProjects = category === "new_project";

  const hasFilters = Boolean(
    city ||
    category ||
    search ||
    possession ||
    minPrice !== null ||
    maxPrice !== null
  );

  // FETCH PROPERTIES FROM SUPABASE

  let query = supabase
    .from("properties")
    .select("*")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  if (city) {
    query = query.eq("location_city", city);
  }

  if (category) {
    query = query.eq("category", category);
  }

  const { data, error } = await query;

  if (error) {
    console.error(
      "Error fetching properties:",
      error.message
    );
  }

  // APPLY ADDITIONAL FILTERS

  const properties = (data ?? []).filter((property) => {
    // Search project name, locality or city.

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

    // Budget filtering.
    // Prefer a numeric total-price field if available.
    // Otherwise use the existing price_label field.

    if (minPrice !== null || maxPrice !== null) {
      const price =
        parsePrice(property.price) ??
        parsePrice(property.price_label);

      if (price === null) {
        return false;
      }

      if (minPrice !== null && price < minPrice) {
        return false;
      }

      if (maxPrice !== null && price > maxPrice) {
        return false;
      }
    }

    // Possession status filtering.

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

  // DYNAMIC PAGE TITLE

  const title = isNewProjects
    ? city
      ? `New Projects in ${city}`
      : "New Projects"
    : city
      ? `Properties for Sale in ${city}`
      : "Explore Our Properties";

  // Preserve filters when changing cities.

  const preservedFilters = {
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

  const inputClass =
    "w-full min-w-0 rounded-lg border border-charcoal/15 " +
    "bg-white px-4 py-3.5 text-sm text-charcoal " +
    "outline-none transition-all focus:border-champagne " +
    "focus:ring-1 focus:ring-champagne";

  return (
    <div className="min-h-screen bg-warm-white font-sans text-charcoal">

      {/* NAVBAR */}

      <div className="relative h-20">
        <Navbar />
      </div>

      <main className="mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 sm:pt-14">

        {/* BREADCRUMB */}

        <div className="mb-6 flex flex-wrap items-center gap-2 text-sm text-charcoal-light">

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

          {city && (
            <>
              <span>/</span>
              <span className="text-charcoal">
                {city}
              </span>
            </>
          )}

        </div>

        {/* PAGE HEADER */}

        <header className="border-b border-charcoal/15 pb-8">

          <p className="mb-3 text-xs font-medium uppercase tracking-[0.25em] text-champagne">
            Discover Your Next Address
          </p>

          <h1 className="font-serif text-4xl leading-tight sm:text-5xl">
            {title}
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-charcoal-light sm:text-lg">
            Explore exceptional properties for sale
            across Hyderabad, Bengaluru and Goa.
            Find your perfect property with Raon Estate.
          </p>

          {/* QUICK CITY FILTERS */}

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
                      : "border-charcoal/20 hover:border-champagne hover:bg-beige"
                  }`}
                >
                  {name || "All Locations"}
                </Link>
              );
            })}

          </nav>

        </header>

        {/* ADVANCED SEARCH FILTERS */}

        <section className="mt-8 rounded-xl border border-charcoal/10 bg-white p-5 shadow-sm sm:p-6">

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

            <h2 className="font-serif text-2xl">
              Find Your Property
            </h2>

            {hasFilters && (
              <Link
                href="/properties"
                className="text-sm text-charcoal-light underline underline-offset-4 transition-colors hover:text-champagne"
              >
                Clear all filters
              </Link>
            )}

          </div>

          <form
            action="/properties"
            method="GET"
            className="space-y-4"
          >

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
                  <option key={name} value={name}>
                    {name}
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
                  xmlns="http://www.w3.org/2000/svg"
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
                  className="mb-2 block text-xs font-medium uppercase tracking-wider text-charcoal-light"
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
                  <option value="">No Minimum</option>
                  <option value="2500000">₹25 Lakh</option>
                  <option value="5000000">₹50 Lakh</option>
                  <option value="7500000">₹75 Lakh</option>
                  <option value="10000000">₹1 Cr</option>
                  <option value="20000000">₹2 Cr</option>
                  <option value="30000000">₹3 Cr</option>
                  <option value="50000000">₹5 Cr</option>
                  <option value="50000001">Above ₹5 Cr</option>
                  <option value="100000000">₹10 Cr</option>

                  {minPrice !== null &&
                    ![
                      2500000,
                      5000000,
                      7500000,
                      10000000,
                      20000000,
                      30000000,
                      50000000,
                      50000001,
                      100000000,
                    ].includes(minPrice) && (
                      <option value={String(minPrice)}>
                        ₹{minPrice.toLocaleString("en-IN")}
                      </option>
                    )}

                </select>

              </div>

              {/* MAXIMUM BUDGET */}

              <div>

                <label
                  htmlFor="maxPrice"
                  className="mb-2 block text-xs font-medium uppercase tracking-wider text-charcoal-light"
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
                  <option value="">No Maximum</option>
                  <option value="5000000">₹50 Lakh</option>
                  <option value="7500000">₹75 Lakh</option>
                  <option value="9999999">Under ₹1 Cr</option>
                  <option value="10000000">₹1 Cr</option>
                  <option value="15000000">₹1.5 Cr</option>
                  <option value="20000000">₹2 Cr</option>
                  <option value="30000000">₹3 Cr</option>
                  <option value="50000000">₹5 Cr</option>
                  <option value="100000000">₹10 Cr</option>
                  <option value="200000000">₹20 Cr</option>

                  {maxPrice !== null &&
                    ![
                      5000000,
                      7500000,
                      9999999,
                      10000000,
                      15000000,
                      20000000,
                      30000000,
                      50000000,
                      100000000,
                      200000000,
                    ].includes(maxPrice) && (
                      <option value={String(maxPrice)}>
                        ₹{maxPrice.toLocaleString("en-IN")}
                      </option>
                    )}

                </select>

              </div>

              {/* PROPERTY TYPE */}

              <div>

                <label
                  htmlFor="category"
                  className="mb-2 block text-xs font-medium uppercase tracking-wider text-charcoal-light"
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
                  className="mb-2 block text-xs font-medium uppercase tracking-wider text-charcoal-light"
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

        {/* INVALID BUDGET MESSAGE */}

        {minPrice !== null &&
          maxPrice !== null &&
          minPrice > maxPrice && (
            <p
              role="alert"
              className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              Minimum budget cannot be greater than
              maximum budget. Please adjust your filters.
            </p>
          )}

        {/* PROPERTY RESULTS */}

        {error ? (

          <div
            role="alert"
            className="mt-8 rounded-xl border border-charcoal/15 bg-beige p-8"
          >

            <h2 className="font-serif text-2xl">
              Listings are temporarily unavailable
            </h2>

            <p className="mt-3 text-charcoal-light">
              Refresh the page to try again or contact
              our team to ask about available properties.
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

          <div className="mt-10 rounded-xl border border-charcoal/10 bg-white px-6 py-16 text-center">

            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-beige">

              <svg
                xmlns="http://www.w3.org/2000/svg"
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
              No Matching Properties Found
            </h2>

            <p className="mx-auto mt-4 max-w-lg leading-relaxed text-charcoal-light">
              We couldn't find properties matching your
              selected filters. Try adjusting your budget
              or location, or speak with our team about
              upcoming opportunities.
            </p>

            <div className="mt-7 flex flex-wrap justify-center gap-3">

              <Link
                href="/properties"
                className="rounded-lg bg-charcoal px-6 py-3 text-sm font-medium text-warm-white transition-colors hover:bg-champagne hover:text-charcoal"
              >
                View All Properties
              </Link>

              <Link
                href="/contact"
                className="rounded-lg border border-charcoal/20 px-6 py-3 text-sm font-medium transition-colors hover:border-champagne"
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
                  {isNewProjects
                    ? "Available Projects"
                    : "Available Properties"}
                </h2>

                <p className="mt-2 text-sm text-charcoal-light">
                  Showing {properties.length}{" "}
                  {isNewProjects
                    ? properties.length === 1
                      ? "project"
                      : "projects"
                    : properties.length === 1
                      ? "property"
                      : "properties"}

                  {city ? ` in ${city}` : ""}
                </p>

              </div>

              <span className="rounded-full bg-beige px-4 py-2 text-xs font-medium text-charcoal-light">
                Newest Listings First
              </span>

            </div>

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

        {/* CONTACT CTA */}

        <section className="mt-20 rounded-xl bg-charcoal px-6 py-12 text-center text-warm-white sm:px-12">

          <p className="mb-3 text-xs uppercase tracking-[0.25em] text-champagne">
            Personalised Property Assistance
          </p>

          <h2 className="font-serif text-3xl sm:text-4xl">
            Haven&apos;t Found Your Dream Property?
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
              href="https://wa.me/916305370324?text=Hi%20Raon%20Estate%2C%20I%20am%20interested%20in%20buying%20a%20property."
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
