import Link from "next/link";

import Navbar from "@/components/Navbar";
import PropertyCard from "@/components/PropertyCard";
import { supabase } from "@/lib/supabase";

type PropertiesPageProps = {
  searchParams: Promise<{
    city?: string | string[];
    category?: string | string[];
  }>;
};

const cities = ["Hyderabad", "Bengaluru", "Goa"] as const;

export default async function PropertiesPage({
  searchParams,
}: PropertiesPageProps) {
  const params = await searchParams;

  const city = typeof params.city === "string" ? params.city.trim() : "";
  const category =
    typeof params.category === "string" ? params.category.trim() : "";

  const isNewProjects = category === "new_project";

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
  const properties = data ?? [];

  if (error) {
    console.error("Error fetching properties:", error.message);
  }

  const title = isNewProjects
    ? city
      ? `New Projects in ${city}`
      : "New Projects"
    : city
      ? `Properties in ${city}`
      : "Our Portfolio";

  const filters = [
    { label: "All locations", city: "" },
    ...cities.map((name) => ({ label: name, city: name })),
  ];

  return (
    <div className="min-h-screen bg-warm-white font-sans text-charcoal">
      <div className="relative h-20">
        <Navbar />
      </div>

      <main className="mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 sm:pt-14">
        <header className="border-b border-charcoal/15 pb-8">
          <h1 className="font-serif text-4xl sm:text-5xl">{title}</h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-charcoal-light sm:text-lg">
            {isNewProjects
              ? "Explore new residential developments in Hyderabad, Bengaluru, and Goa."
              : "Browse homes and residential plots in Hyderabad, Bengaluru, and Goa."}
          </p>

          <nav
            aria-label="Filter properties by location"
            className="mt-6 flex flex-wrap gap-2"
          >
            {filters.map((filter) => {
              const selected = city === filter.city;

              return (
                <Link
                  key={filter.label}
                  href={{
                    pathname: "/properties",
                    query: {
                      ...(category ? { category } : {}),
                      ...(filter.city ? { city: filter.city } : {}),
                    },
                  }}
                  aria-current={selected ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm ${
                    selected
                      ? "border-charcoal bg-charcoal text-warm-white"
                      : "border-charcoal/20 hover:bg-beige"
                  }`}
                >
                  {filter.label}
                </Link>
              );
            })}

            {category && (
              <Link
                href="/properties"
                className="inline-flex min-h-11 items-center px-3 text-sm underline underline-offset-4"
              >
                View all properties
              </Link>
            )}
          </nav>
        </header>

        {error ? (
          <div role="alert" className="mt-8 border border-charcoal/15 bg-beige p-8">
            <h2 className="font-serif text-2xl">
              Listings are temporarily unavailable
            </h2>
            <p className="mt-3 text-charcoal-light">
              Refresh the page to try again, or contact us to ask what’s available.
            </p>
            <Link
              href="/contact"
              className="mt-5 inline-flex min-h-11 items-center rounded bg-charcoal px-5 text-sm font-medium text-warm-white"
            >
              Contact us
            </Link>
          </div>
        ) : properties.length === 0 ? (
          <div className="mt-8 border border-charcoal/15 bg-beige p-8">
            <h2 className="font-serif text-2xl">
              {isNewProjects ? "No new projects listed yet" : "No properties found"}
            </h2>
            <p className="mt-3 text-charcoal-light">
              {isNewProjects
                ? "Ask our team about availability and upcoming launches."
                : "Try another location or browse all properties."}
            </p>
            <Link
              href={isNewProjects ? "/contact" : "/properties"}
              className="mt-5 inline-flex min-h-11 items-center rounded bg-charcoal px-5 text-sm font-medium text-warm-white"
            >
              {isNewProjects ? "Talk to an advisor" : "View all properties"}
            </Link>
          </div>
        ) : (
          <>
            <p className="mb-5 mt-8 text-sm text-charcoal-light">
              {properties.length}{" "}
              {isNewProjects
                ? properties.length === 1 ? "project" : "projects"
                : properties.length === 1 ? "property" : "properties"}
            </p>

            <ul className="flex flex-wrap justify-center gap-6">
              {properties.map((property) => (
                <li
                  key={property.id}
                  className="w-full md:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)]"
                >
                  <PropertyCard property={property} />
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </div>
  );
}