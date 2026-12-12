
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import BuilderMarquee from "@/components/BuilderMarquee";
import HeroSlideshow from "@/components/HeroSlideshow";
import PropertyCard from "@/components/PropertyCard";
import TrendingProperties from "@/components/TrendingProperties";
import BrandQuote from "@/components/BrandQuote";
import AnnouncementBar from "@/components/AnnouncementBar";
import PromotionalBanners from "@/components/PromotionalBanners";
import Footer from "@/components/Footer";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

// ========================================
// HERO CITY BUTTONS
// ========================================

const heroCities = [
  {
    name: "Hyderabad",
    value: "Hyderabad",
  },
  {
    name: "Goa",
    value: "Goa",
  },
  {
    name: "Bangalore",
    value: "Bengaluru",
  },
];

// ========================================
// WHY CHOOSE RAON ESTATE
// ========================================

const benefits = [
  {
    number: "01",
    title: "Curated Properties",
    description:
      "Explore carefully selected residential and investment opportunities.",
  },
  {
    number: "02",
    title: "Trusted Developers",
    description:
      "Discover projects from established real estate developers.",
  },
  {
    number: "03",
    title: "Personalised Guidance",
    description:
      "Find properties that match your lifestyle, budget and requirements.",
  },
  {
    number: "04",
    title: "End-to-End Assistance",
    description:
      "Receive guidance from property discovery to site visits and purchase.",
  },
];

// ========================================
// FETCH RECENT PROPERTIES
// ========================================

// Resolve active builder names without requiring a foreign-key join.
async function attachBuilderNames<T extends { builder_id?: string | null }>(
  properties: T[]
): Promise<(T & { builder_name: string | null })[]> {
  const ids = Array.from(new Set(properties.flatMap((property) =>
    property.builder_id ? [property.builder_id] : []
  )));
  const names = new Map<string, string>();

  if (ids.length > 0) {
    try {
      const { data, error } = await supabase
        .from("builders")
        .select("id, name")
        .eq("is_active", true)
        .in("id", ids);
      if (error) {
        console.error("Homepage builder lookup:", error.message);
      } else {
        for (const builder of data ?? []) {
          names.set(builder.id, builder.name);
        }
      }
    } catch (error) {
      console.error("Homepage builder lookup:", error);
    }
  }

  return properties.map((property) => ({
    ...property,
    builder_name: names.get(property.builder_id ?? "") ?? null,
  }));
}

function getRecentProperties() {
  return supabase
    .from("properties")
    .select("*")
    .eq("listing_type", "buy")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(3);
}

// ========================================
// FEATURED PROPERTIES
// ========================================

async function FeaturedProperties() {
  const featured = await getRecentProperties().eq(
    "is_featured",
    true
  );

  const result = featured.data?.length
    ? featured
    : await getRecentProperties();

  if (result.error) {
    return (
      <p className="py-12 text-center text-[#687085]">
        Listings are temporarily unavailable.
      </p>
    );
  }

  const properties = await attachBuilderNames(result.data ?? []);

  if (properties.length === 0) {
    return (
      <p className="py-12 text-center text-[#687085]">
        Ask us about upcoming listings.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">

      {properties.map((property) => (
        <PropertyCard
          key={property.id}
          property={property}
        />
      ))}

    </div>
  );
}

// ========================================
// TRENDING PROPERTIES FROM SUPABASE
// ========================================

async function HomepageTrendingProperties() {
  const results = await Promise.all(
    heroCities.map((city) =>
      supabase
        .from("properties")
        .select("*")
        .eq("listing_type", "buy")
        .eq("is_trending", true)
        .eq("location_city", city.value)
        .order("created_at", {
          ascending: false,
        })
        .order("id", {
          ascending: false,
        })
        .limit(20)
    )
  );

  if (results.some((result) => result.error)) {
    console.error(
      "Trending properties:",
      results
        .filter((result) => result.error)
        .map((result) => result.error)
    );

    return (
      <section className="bg-background px-5 py-16 text-center">

        <h2 className="mb-4 font-serif text-4xl font-bold text-[#1D1945]">
          Trending Properties
        </h2>

        <p className="text-sm text-[#687085]">
          Trending listings are temporarily unavailable.
        </p>

        <Link
          href="/properties"
          className="mt-5 inline-block font-semibold text-[#087D23]"
        >
          Explore Properties →
        </Link>

      </section>
    );
  }

  const properties = await attachBuilderNames(
    results.flatMap((result) => result.data ?? [])
  );

  return (
    <TrendingProperties
      properties={properties}
    />
  );
}

// ========================================
// BUILDERS FROM SUPABASE
// ========================================

async function HomepageBuilders() {
  const { data, error } = await supabase
    .from("builders")
    .select("name")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error || !data || data.length === 0) {
    return null;
  }

  const builders = Array.from(
    new Set(
      data
        .map(({ name }) => name.trim())
        .filter(Boolean)
    )
  );

  if (builders.length === 0) {
    return null;
  }

  return <BuilderMarquee builders={builders} />;
}

// ========================================
// HOMEPAGE
// ========================================

function safeImage(value: string) {
  if (/\s|\\/.test(value)) return "";
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? value : "";
  } catch { return ""; }
}

async function getHeroContent() {
  const defaults = {
    hero_heading: "Discover Your Dream Home. Invest in Your Future.",
    hero_description: "Explore premium properties across Hyderabad, Goa and Bangalore with RAON ESTATE.",
    show_hyderabad: true,
    show_goa: true,
    show_bangalore: true,
    show_builders: true,
    show_trending: true,
    show_featured: true,
    show_why_choose_us: true,
    show_about: true,
    show_brand_quote: true,
    about_heading: "",
    about_description: "",
    about_image: "",
  };
  try {
    const { data, error } = await supabase
      .from("homepage_settings")
      .select("hero_heading, hero_description, show_hyderabad, show_goa, show_bangalore, show_builders, show_trending, show_featured, show_why_choose_us, show_about, show_brand_quote, about_heading, about_description, about_image")
      .eq("id", 1)
      .single();
    if (error || !data) return defaults;
    return {
      hero_heading: data.hero_heading?.trim() || defaults.hero_heading,
      hero_description: data.hero_description ?? defaults.hero_description,
      show_hyderabad: data.show_hyderabad !== false,
      show_goa: data.show_goa !== false,
      show_bangalore: data.show_bangalore !== false,
      show_builders: data.show_builders !== false,
      show_trending: data.show_trending !== false,
      show_featured: data.show_featured !== false,
      show_why_choose_us: data.show_why_choose_us !== false,
      show_about: data.show_about !== false,
      show_brand_quote: data.show_brand_quote !== false,
      about_heading: data.about_heading?.trim() || "",
      about_description: data.about_description?.trim() || "",
      about_image: data.about_image?.trim() || "",
    };
  } catch {
    return defaults;
  }
}

export default async function Home() {
  const hero = await getHeroContent();
  const visibleCities = heroCities.filter((city) =>
    city.value === "Hyderabad" ? hero.show_hyderabad :
    city.value === "Goa" ? hero.show_goa : hero.show_bangalore
  );
  return (
    <main className="flex min-h-screen flex-col bg-background font-sans text-[#1D1945]">

      <Suspense fallback={null}><AnnouncementBar /></Suspense>

      {/* ========================================
          1. HERO SECTION
      ======================================== */}

      <section className="relative isolate flex min-h-[calc(100svh_-_100px)] items-center overflow-hidden bg-[#1D1945] px-5 py-16 sm:px-8 sm:py-24">

        {/* AUTOMATIC BACKGROUND SLIDESHOW */}

        <HeroSlideshow />

        {/* HERO CONTENT */}

        <div className="relative z-10 mx-auto w-full max-w-6xl text-center text-white">

          {/* MAIN HEADING */}

          <h1 className="mx-auto max-w-5xl font-serif text-4xl font-bold leading-tight drop-shadow-xl sm:text-6xl lg:text-7xl">

            {hero.hero_heading === "Discover Your Dream Home. Invest in Your Future." ? (
              <>
                Discover Your Dream Home.
                <span className="mt-3 block text-white">Invest in Your Future.</span>
              </>
            ) : (
              <span className="whitespace-pre-line">{hero.hero_heading}</span>
            )}

          </h1>

          {/* HERO DESCRIPTION */}

          <p className="mx-auto mt-7 max-w-2xl text-base font-medium leading-relaxed text-white/95 drop-shadow-md sm:text-lg">

            {hero.hero_description}

          </p>

          {/* CITY BUTTONS */}

          {visibleCities.length > 0 && (
          <div className="mx-auto mt-12 w-full max-w-3xl">

            <div className={`grid grid-cols-1 gap-4 ${visibleCities.length === 3 ? "sm:grid-cols-3" : visibleCities.length === 2 ? "sm:grid-cols-2" : "mx-auto max-w-xs"}`}>

              {visibleCities.map((city) => (

                <Link
                  key={city.value}
                  href={`/properties?city=${encodeURIComponent(city.value)}`}
                  className="group flex min-h-[62px] items-center justify-center gap-3 rounded-lg border border-[#087D23] bg-[#087D23] px-6 py-4 text-base font-bold text-white shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-white hover:bg-white hover:text-[#1D1945] hover:shadow-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >

                  {/* LOCATION ICON */}

                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />

                    <circle
                      cx="12"
                      cy="10"
                      r="3"
                    />
                  </svg>

                  <span>{city.name}</span>

                  {/* ARROW ICON */}

                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden="true"
                  >
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>

                </Link>

              ))}

            </div>

          </div>
          )}

        </div>

      </section>

      {/* BRAND COLOUR DIVIDER */}

      <div className="flex h-1.5 w-full">
        <span className="w-1/4 bg-[#FF0808]" />
        <span className="w-2/4 bg-[#12B51C]" />
        <span className="w-1/4 bg-[#F2D927]" />
      </div>

      {/* ========================================
          2. BUILDERS MARQUEE
      ======================================== */}

      <Suspense fallback={null}><PromotionalBanners /></Suspense>

      {hero.show_builders && (
        <Suspense fallback={null}>
          <HomepageBuilders />
        </Suspense>
      )}

      {/* ========================================
          3. TRENDING PROPERTIES GALLERY
      ======================================== */}

      {hero.show_trending && (
      <Suspense
        fallback={
          <section className="bg-background px-5 py-20 text-center">

            <h2 className="mb-4 font-serif text-4xl font-bold text-[#1D1945]">
              Trending Properties
            </h2>

            <p className="text-sm text-[#687085]">
              Loading trending properties...
            </p>

          </section>
        }
      >

        <HomepageTrendingProperties />

      </Suspense>
      )}

      {/* ========================================
          4. FEATURED PROPERTIES
      ======================================== */}

      {hero.show_featured && (
      <section
        id="featured-properties"
        className="bg-background px-5 py-20 sm:px-8 lg:py-24"
      >

        <div className="mx-auto max-w-7xl">

          <div className="mb-10 flex flex-wrap items-end justify-between gap-6 border-b border-border-main pb-6">

            <div>

              <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#087D23]">
                Handpicked for You
              </p>

              <h2 className="font-serif text-4xl font-bold text-[#1D1945] sm:text-5xl">
                Featured Properties
              </h2>

              <p className="mt-4 text-sm leading-relaxed text-[#687085]">
                Discover our selection of premium homes
                and investment opportunities.
              </p>

            </div>

            <Link
              href="/properties"
              className="inline-flex items-center gap-3 rounded-lg border border-[#1D1945] px-5 py-3 text-sm font-semibold text-[#1D1945] transition-colors hover:bg-[#1D1945] hover:text-white"
            >
              View All Properties
              <span aria-hidden="true">→</span>
            </Link>

          </div>

          <Suspense
            fallback={
              <p className="py-12 text-center text-[#687085]">
                Loading properties...
              </p>
            }
          >

            <FeaturedProperties />

          </Suspense>

        </div>

      </section>
      )}

      {/* ========================================
          5. WHY CHOOSE RAON ESTATE
      ======================================== */}

      {hero.show_why_choose_us && (
      <section className="border-y border-border-main bg-cream-dark px-5 py-20 sm:px-8">

        <div className="mx-auto max-w-7xl">

          <div className="mb-12 text-center">

            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#087D23]">
              The RAON ESTATE Advantage
            </p>

            <h2 className="font-serif text-4xl font-bold text-[#1D1945] sm:text-5xl">
              Why Choose Us?
            </h2>

            <div className="mx-auto my-5 flex h-1 w-24 overflow-hidden rounded-full">
              <span className="w-1/4 bg-[#FF0808]" />
              <span className="w-2/4 bg-[#12B51C]" />
              <span className="w-1/4 bg-[#F2D927]" />
            </div>

            <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[#687085] sm:text-base">
              Your property journey deserves
              professional guidance and a personalised
              approach.
            </p>

          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">

            {benefits.map((benefit) => (

              <article
                key={benefit.number}
                className="group rounded-2xl border border-border-main bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:border-[#087D23] hover:shadow-lg"
              >

                <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-[#E3F6E7] font-serif text-xl font-bold text-[#087D23]">
                  {benefit.number}
                </div>

                <h3 className="mb-3 text-xl font-bold text-[#1D1945]">
                  {benefit.title}
                </h3>

                <p className="text-sm leading-relaxed text-[#687085]">
                  {benefit.description}
                </p>

              </article>

            ))}

          </div>

        </div>

      </section>
      )}

      {/* ========================================
          6. ABOUT RAON ESTATE
      ======================================== */}

      {hero.show_about && (
      <section className="bg-background px-5 py-20 sm:px-8 lg:py-24">

        <div className="mx-auto flex max-w-7xl flex-col items-center gap-12 lg:flex-row lg:gap-16">

          {/* ABOUT IMAGE */}

          <div className="relative h-[350px] w-full overflow-hidden rounded-2xl shadow-xl lg:h-[500px] lg:w-1/2">

            <Image
              src={safeImage(hero.about_image) || "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=80"}
              alt="Premium residential interior"
              fill
              unoptimized
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />

          </div>

          {/* ABOUT CONTENT */}

          <div className="w-full lg:w-1/2">

            <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-[#087D23]">
              About RAON ESTATE
            </p>

            <h2 className="mb-6 font-serif text-4xl font-bold leading-tight text-[#1D1945] sm:text-5xl">

              {hero.about_heading && hero.about_heading !== "About RAON ESTATE" ? hero.about_heading : "A Legacy of Excellence in Real Estate"}

            </h2>

            <div className="mb-6 flex h-1 w-24 overflow-hidden rounded-full">
              <span className="w-1/4 bg-[#FF0808]" />
              <span className="w-2/4 bg-[#12B51C]" />
              <span className="w-1/4 bg-[#F2D927]" />
            </div>

            {hero.about_description ? (
              <p className="mb-8 whitespace-pre-line leading-relaxed text-[#687085]">{hero.about_description}</p>
            ) : (
              <>
            <p className="mb-6 leading-relaxed text-[#687085]">

              RAON ESTATE is a premier real estate
              advisory firm specializing in the
              acquisition and sale of exceptional
              properties. We believe that finding a
              home is more than a transaction; it
              is a curation of lifestyle,
              architecture and investment.

            </p>

            <p className="mb-8 leading-relaxed text-[#687085]">

              Discover premium residential properties
              and investment opportunities across
              Hyderabad, Goa and Bangalore with
              personalised assistance from our team.

            </p>
              </>
            )}

            <Link
              href="/about"
              className="inline-flex items-center gap-3 rounded-lg bg-[#1D1945] px-7 py-4 text-sm font-semibold text-white transition-colors hover:bg-[#087D23]"
            >
              Discover Our Story
              <span aria-hidden="true">→</span>
            </Link>

          </div>

        </div>

      </section>
      )}

      {/* 7. BRAND QUOTE — FIXED BACKGROUND PARALLAX */}

      {hero.show_brand_quote && <BrandQuote />}

      {/* ========================================
          8. FOOTER
      ======================================== */}

      <Footer />

    </main>
  );
}
