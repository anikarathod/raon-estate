
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import PropertyCard from "@/components/PropertyCard";

type SimilarPropertiesProps = {
  propertyId: string;
  city: string;
  category?: string | null;
  limit?: number;
};

export default async function SimilarProperties({
  propertyId,
  city,
  category,
  limit = 3,
}: SimilarPropertiesProps) {

  if (!propertyId || !city) {
    return null;
  }

  const resultLimit = Number.isFinite(limit)
    ? Math.min(Math.max(Math.floor(limit), 1), 12)
    : 3;

  const displayCity =
    city === "Bengaluru"
      ? "Bangalore"
      : city;

  // ========================================
  // FETCH SIMILAR PROPERTIES
  // ========================================

  const { data, error } = await supabase
    .from("properties")
    .select("*")
    .eq("listing_type", "buy")
    .eq("location_city", city)
    .neq("id", propertyId)
    .order("created_at", {
      ascending: false,
    })
    .order("id", {
      ascending: false,
    })
    .limit(Math.max(resultLimit * 4, 12));

  if (error) {
    console.error(
      "Error fetching similar properties:",
      error.message
    );

    return null;
  }

  if (!data || data.length === 0) {
    return null;
  }

  // ========================================
  // PRIORITISE SAME PROPERTY CATEGORY
  // ========================================

  const properties = [...data]
    .sort((a, b) => {
      const aMatch =
        category && a.category === category
          ? 1
          : 0;

      const bMatch =
        category && b.category === category
          ? 1
          : 0;

      return bMatch - aMatch;
    })
    .slice(0, resultLimit);

  const cityHref =
    `/properties?city=${encodeURIComponent(city)}`;

  // ========================================
  // SIMILAR PROPERTIES SECTION
  // ========================================

  return (
    <section
      id="similar-properties"
      className="scroll-mt-32 rounded-2xl border border-[#DCE1EB] bg-white p-5 shadow-sm sm:p-8 lg:p-10"
    >

      {/* SECTION HEADER */}

      <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">

        <div>

          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#087D23]">
            Discover More Opportunities
          </p>

          <h2 className="font-serif text-3xl font-semibold text-[#1D1945] sm:text-4xl">
            Similar Properties
          </h2>

          {/* BRAND DIVIDER */}

          <div className="mt-4 flex h-1 w-20 overflow-hidden rounded-full">

            <span className="w-1/4 bg-[#FF0808]" />

            <span className="w-2/4 bg-[#12B51C]" />

            <span className="w-1/4 bg-[#F2D927]" />

          </div>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#687085] sm:text-base">
            Explore more exceptional properties
            available for sale in {displayCity}.
            Find the perfect address that matches
            your lifestyle and preferences.
          </p>

        </div>

        {/* VIEW ALL BUTTON */}

        <Link
          href={cityHref}
          className="inline-flex shrink-0 items-center justify-center gap-3 rounded-lg border border-[#087D23] px-5 py-3 text-sm font-semibold text-[#087D23] transition-colors hover:bg-[#087D23] hover:text-white"
        >

          View All Properties

          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>

        </Link>

      </div>

      {/* PROPERTY COUNT */}

      <div className="mb-6 flex items-center gap-2">

        <span className="h-2 w-2 rounded-full bg-[#12B51C]" />

        <p className="text-xs font-medium text-[#687085]">
          {properties.length} Recommended{" "}
          {properties.length === 1
            ? "Property"
            : "Properties"}{" "}
          in {displayCity}
        </p>

      </div>

      {/* PROPERTY CARDS */}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">

        {properties.map((property) => (

          <PropertyCard
            key={property.id}
            property={property}
          />

        ))}

      </div>

      {/* BOTTOM CALL TO ACTION */}

      <div className="mt-10 rounded-xl border border-[#DCE1EB] bg-[#FAFBFD] px-5 py-8 text-center sm:px-8">

        <h3 className="font-serif text-xl font-semibold text-[#1D1945] sm:text-2xl">
          Still Looking for Your Dream Property?
        </h3>

        <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-[#687085]">
          Our real estate specialists can help you
          discover properties that match your
          requirements, preferred location and budget.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">

          <Link
            href={cityHref}
            className="inline-flex items-center justify-center rounded-lg bg-[#1D1945] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#34305C]"
          >
            Explore {displayCity} Properties
          </Link>

          <a
            href="https://wa.me/916305370324?text=Hi%20Raon%20Estate%2C%20please%20help%20me%20find%20a%20property."
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-lg bg-[#087D23] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#06651C]"
          >
            Contact Our Team
          </a>

        </div>

      </div>

    </section>
  );
}
