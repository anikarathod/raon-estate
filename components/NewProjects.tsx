import Link from "next/link";

import Navbar from "@/components/Navbar";
import PropertyCard from "@/components/PropertyCard";
import { supabase } from "@/lib/supabase";

const cities = ["Hyderabad", "Bengaluru", "Goa"] as const;

export default async function NewProjects({ city }: { city?: string }) {
  const selectedCity = cities.find(
    (name) => name.toLowerCase() === city?.trim().toLowerCase(),
  );

  let query = supabase
    .from("properties")
    .select("*")
    .eq("category", "new_project")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  if (selectedCity) {
    query = query.eq("location_city", selectedCity);
  }

  const { data, error } = await query;
  const projects = data ?? [];

  if (error) {
    console.error("Could not load new projects:", error.message);
  }

  const filters = [
    { label: "All locations", city: undefined },
    ...cities.map((name) => ({ label: name, city: name })),
  ];

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-warm-white text-charcoal">
        <header className="bg-charcoal px-5 pb-12 pt-28 text-warm-white sm:px-8 sm:pb-16">
          <div className="mx-auto max-w-7xl">
            <Link
              href="/properties"
              className="text-sm text-champagne-light underline underline-offset-4"
            >
              All properties
            </Link>
            <h1 className="mt-4 font-serif text-4xl sm:text-6xl">
              New residential projects
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-beige">
              Explore new developments in Hyderabad, Bengaluru, and Goa.
            </p>
          </div>
        </header>

        <section
          aria-label="New project listings"
          className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12"
        >
          <nav aria-label="Filter projects by city" className="flex flex-wrap gap-2">
            {filters.map((filter) => {
              const active = filter.city === selectedCity;

              return (
                <Link
                  key={filter.label}
                  href={{
                    pathname: "/properties",
                    query: filter.city
                      ? { category: "new_project", city: filter.city }
                      : { category: "new_project" },
                  }}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full border px-4 py-2 text-sm ${
                    active
                      ? "border-charcoal bg-charcoal text-warm-white"
                      : "border-charcoal/20 hover:bg-beige"
                  }`}
                >
                  {filter.label}
                </Link>
              );
            })}
          </nav>

          {error || projects.length === 0 ? (
            <div className="mt-8 border border-charcoal/15 bg-beige px-6 py-10 sm:px-10">
              <h2 className="font-serif text-2xl sm:text-3xl">
                {error
                  ? "Projects are temporarily unavailable"
                  : selectedCity
                    ? `No new projects listed in ${selectedCity} yet`
                    : "No new projects listed yet"}
              </h2>
              <p className="mt-3 max-w-lg text-charcoal-light">
                Tell us where you’re looking and ask our team about availability
                and upcoming launches.
              </p>
              <Link
                href="/contact"
                className="mt-5 inline-block rounded bg-charcoal px-5 py-3 text-sm font-medium text-warm-white"
              >
                Talk to an advisor
              </Link>
            </div>
          ) : (
            <>
              <p className="mb-4 mt-8 text-sm text-charcoal-light">
                {projects.length} {projects.length === 1 ? "project" : "projects"}
                {selectedCity ? ` in ${selectedCity}` : ""}
              </p>

              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {projects.map((project) => (
                  <li key={project.id}>
                    <PropertyCard property={project} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </main>
    </>
  );
}