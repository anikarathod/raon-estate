import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { cache, Suspense } from "react";
import { unstable_cache } from "next/cache";

import BuilderMarquee from "@/components/BuilderMarquee";
import HeroSlideshow from "@/components/HeroSlideshow";
import PropertyCard from "@/components/PropertyCard";
import TrendingProperties from "@/components/TrendingProperties";
import BrandQuote from "@/components/BrandQuote";
import AnnouncementBar from "@/components/AnnouncementBar";
import PromotionalBanners from "@/components/PromotionalBanners";
import Footer from "@/components/Footer";
import SeoSchema from "@/components/SeoSchema";
import { supabase } from "@/lib/supabase";

// Revalidate public homepage content rather than forcing a fresh render
// and database round trips on every visit.
export const revalidate = 60;

// Homepage-specific SEO; other routes retain their own metadata.
const homeTitle =
  "Properties for Sale in Hyderabad, Goa & Bangalore | RAON Estate";

const homeDescription =
  "Explore apartments, luxury villas, plots and commercial properties for sale in Hyderabad, Goa and Bangalore. Compare projects and request site visits.";

export const metadata: Metadata = {
  title: { absolute: homeTitle },
  description: homeDescription,
  alternates: {
    canonical: "https://www.raonestate.in/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "RAON Estate",
    url: "https://www.raonestate.in/",
    title: homeTitle,
    description: homeDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: homeTitle,
    description: homeDescription,
  },
};

// ========================================
// HERO CITY BUTTONS
// ========================================

const heroCities = [
  {
    name: "Hyderabad",
    value: "Hyderabad",
    guideHref: "/hyderabad",
    coverImage: "/images/cities/hyderabad.webp",
    guideDescription: "Apartments, luxury villas & residential plots",
  },
  {
    name: "Goa",
    value: "Goa",
    guideHref: "/goa",
    coverImage: "/images/cities/goa.webp",
    guideDescription: "Luxury villas, apartments & coastal homes",
  },
  {
    name: "Bangalore",
    value: "Bengaluru",
    guideHref: "/bangalore",
    coverImage: "/images/cities/bangalore.webp",
    guideDescription: "Residential properties in Bengaluru",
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
      "Compare residential projects from established builders and real estate developers.",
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

// Share the same active builder directory across all homepage sections.
// Only successful public query results are cached; private/admin data is excluded.
const getActiveBuilders = cache(unstable_cache(
  async () => {
    const { data, error } = await supabase
      .from("builders")
      .select("id, name, logo_url, logo_scale")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (error) throw error;
    return data ?? [];
  },
  ["raon-homepage-active-builders-v1"],
  { revalidate: 60, tags: ["raon-homepage", "raon-builders"] }
));

// Reuse one normalized lookup per request and start it alongside listing
// queries rather than waiting for the listings before fetching developers.
const getBuilderLookup = cache(async () => {
  const builders = new Map<string, { name: string; logo_url: string | null }>();

  try {
    const data = await getActiveBuilders();
    for (const builder of data) {
      builders.set(builder.id, {
        name: builder.name,
        logo_url: typeof builder.logo_url === "string"
          ? safeImage(builder.logo_url.trim()) || null
          : null,
      });
    }
  } catch (error) {
    console.error("Homepage builder lookup:", error);
  }

  return builders;
});

function attachBuilderDetails<T extends { builder_id?: string | null }>(
  properties: T[],
  builders: Awaited<ReturnType<typeof getBuilderLookup>>
): (T & { builder_name: string | null; builder_logo_url: string | null })[] {
  return properties.map((property) => ({
    ...property,
    builder_name: builders.get(property.builder_id ?? "")?.name ?? null,
    builder_logo_url: builders.get(property.builder_id ?? "")?.logo_url ?? null,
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

const getFeaturedData = unstable_cache(
  async () => {
    const featured = await getRecentProperties().eq("is_featured", true);
    if (featured.error) console.error("Featured properties:", featured.error.message);
    const result = featured.data?.length ? featured : await getRecentProperties();
    if (result.error) throw result.error;
    return result.data ?? [];
  },
  ["raon-homepage-featured-v1"],
  { revalidate: 60, tags: ["raon-homepage", "raon-properties"] }
);

async function FeaturedProperties() {
  let data;
  let builders;
  try {
    [data, builders] = await Promise.all([
      getFeaturedData(),
      getBuilderLookup(),
    ]);
  } catch (error) {
    console.error("Homepage featured properties:", error);
    return (
      <p className="py-12 text-center text-[#687085]">
        Listings are temporarily unavailable.
      </p>
    );
  }

  const properties = attachBuilderDetails(data, builders);

  if (properties.length === 0) {
    return (
      <p className="py-12 text-center text-[#687085]">
        Ask us about upcoming listings.
      </p>
    );
  }

  return (
    <>
    {properties.length > 1 && (
      <p className="mb-2 text-xs text-[#687085] sm:hidden">Swipe to explore properties →</p>
    )}
    <div className="flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-3 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:pb-0 lg:grid-cols-3 lg:gap-8">

      {properties.map((property) => (
        <div key={property.id} className="min-w-0 w-[86%] max-w-[340px] shrink-0 snap-start sm:w-auto sm:max-w-none">
          <PropertyCard property={property} />
        </div>
      ))}

    </div>
    </>
  );
}

// ========================================
// TRENDING PROPERTIES FROM SUPABASE
// ========================================

const getTrendingData = unstable_cache(async () => {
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
    throw results.filter(result => result.error).map(result => result.error);
  }
  return results.flatMap(result => result.data ?? []);
}, ["raon-homepage-trending-v1"], {
  revalidate: 60,
  tags: ["raon-homepage", "raon-properties"],
});

async function HomepageTrendingProperties() {
  let data;
  let builders;
  try {
    [data, builders] = await Promise.all([
      getTrendingData(),
      getBuilderLookup(),
    ]);
  } catch (error) {
    console.error("Trending properties:", error);
    return (
      <section className="bg-background px-3 py-7 text-center sm:px-8 sm:py-16">

        <h2 className="mb-4 font-serif text-3xl font-bold text-[#1D1945] sm:text-4xl">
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

  const properties = attachBuilderDetails(data, builders);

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
  let data;
  try {
    data = await getActiveBuilders();
  } catch (error) {
    console.error("Homepage builders:", error);
    return null;
  }

  const builders = (data ?? [])
    .map(({ name, logo_url, logo_scale }) => ({
      name: name.trim(),
      logo_scale: logo_scale ?? 100,
      logo_url: typeof logo_url === "string" ? safeImage(logo_url.trim()) || null : null,
    }))
    .filter((builder) => Boolean(builder.name));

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

function canOptimiseHomepageImage(value: string): boolean {
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const source = new URL(value);
    if (source.protocol !== "https:" || source.username || source.password || source.port) return false;
    if (source.hostname === "images.unsplash.com" && source.pathname.startsWith("/photo-")) {
      return true;
    }
    const configured = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!configured) return false;
    return source.host === new URL(configured).host &&
      source.pathname.startsWith("/storage/v1/object/public/") &&
      source.search === "";
  } catch {
    return false;
  }
}

// ========================================
// CITY LANDING PAGE LINKS
// ========================================

function CityGuideCards({
  cities,
}: {
  cities: typeof heroCities;
}) {
  if (!cities.length) return null;

  // Give Hyderabad the featured position only when all three cities are shown.
  // If any city is hidden in the admin settings, use a balanced layout.
  const featuredLayout =
    cities.length === 3 &&
    cities.some((city) => city.value === "Hyderabad");

  const gridClass = featuredLayout
    ? "grid-cols-2 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:auto-rows-[180px]"
    : cities.length === 1
      ? "grid-cols-1"
      : "grid-cols-1 sm:grid-cols-2";

  return (
    <section
      aria-labelledby="city-guides-title"
      className="border-t border-border-main bg-background px-3 py-6 sm:px-8 sm:py-12"
    >
      <div className="mx-auto max-w-7xl">
        <h2
          id="city-guides-title"
          className="mb-4 font-serif text-2xl font-bold leading-tight text-[#1D1945] sm:mb-7 sm:text-4xl"
        >
          Properties for Sale by City
        </h2>

        <div className={`grid w-full min-w-0 gap-2.5 sm:gap-4 ${gridClass}`}>
          {cities.map((city) => {
            const image = city.coverImage;
            const isFeatured = featuredLayout && city.value === "Hyderabad";
            const isSmall = featuredLayout && !isFeatured;

            const cardSize = isFeatured
              ? "col-span-2 h-[200px] sm:h-[260px] lg:col-span-1 lg:row-span-2 lg:h-full"
              : isSmall
                ? "h-[142px] sm:h-[180px] lg:h-full"
                : "h-[190px] sm:h-[240px] lg:h-[300px]";

            const imageSizes = isFeatured
              ? "(min-width: 1280px) 700px, (min-width: 1024px) 56vw, 100vw"
              : isSmall
                ? "(min-width: 1280px) 560px, (min-width: 1024px) 44vw, 50vw"
                : "(min-width: 640px) 50vw, 100vw";

            return (
              <Link
                key={city.value}
                href={city.guideHref}
                prefetch={false}
                aria-label={`Explore properties for sale in ${city.name}`}
                className={`group relative isolate flex w-full min-w-0 max-w-full items-end overflow-hidden rounded-xl border border-[#1D1945]/15 bg-[#1D1945] text-white shadow-sm transition-shadow hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#087D23] sm:rounded-2xl ${cardSize}`}
              >
                <Image
                  src={image}
                  alt=""
                  fill
                  loading="lazy"
                  quality={60}
                  unoptimized={!canOptimiseHomepageImage(image)}
                  sizes={imageSizes}
                  className="object-cover object-center motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(to top, rgba(10,12,24,.88) 0%, rgba(10,12,24,.57) 24%, rgba(10,12,24,.14) 55%, transparent 84%)",
                  }}
                />
                <div className={`relative z-10 flex w-full min-w-0 items-end justify-between gap-1.5 ${isSmall ? "p-2.5 sm:p-4 lg:p-5" : "p-4 sm:p-6"}`}>
                  <div className="min-w-0 drop-shadow-md">
                    <h3
                      className={`font-serif font-semibold leading-tight [overflow-wrap:anywhere] ${isFeatured ? "text-2xl sm:text-3xl lg:text-4xl" : isSmall ? "text-[clamp(1rem,4vw,1.25rem)] sm:text-2xl lg:text-3xl" : "text-xl sm:text-2xl lg:text-3xl"}`}
                    >
                      {city.name}
                    </h3>
                    <p
                      className={`mt-1 break-words leading-relaxed text-white/90 ${isSmall ? "hidden lg:block lg:text-sm" : "text-xs sm:text-sm"}`}
                    >
                      {city.guideDescription}
                    </p>
                  </div>
                  <span
                    aria-hidden="true"
                    className={`flex shrink-0 items-center justify-center rounded-full border border-[#F2D927]/80 bg-[#1D1945]/55 text-[#F2D927] transition-colors group-hover:bg-[#F2D927] group-hover:text-[#1D1945] ${isSmall ? "h-7 w-7 text-base sm:h-9 sm:w-9 lg:h-10 lg:w-10" : "h-9 w-9 text-lg sm:h-11 sm:w-11"}`}
                  >
                    →
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-[#687085]">Illustrative city imagery.</p>
      </div>
    </section>
  );
}

const getHomepageSettings = unstable_cache(async () => {
  const { data, error } = await supabase
    .from("homepage_settings")
    .select("hero_heading, hero_description, hero_images, hero_slide_duration, hero_autoplay, hero_show_indicators, show_hyderabad, show_goa, show_bangalore, show_builders, show_trending, show_featured, show_why_choose_us, show_about, show_brand_quote, about_heading, about_description, about_image")
    .eq("id", 1)
    .single();

  if (error) throw error;
  return data;
}, ["raon-homepage-settings-v2"], {
  revalidate: 60,
  tags: ["raon-homepage", "raon-homepage-settings"],
});

async function getHeroContent() {
  const defaults = {
    hero_heading: "Discover Your Dream Home. Invest in Your Future.",
    hero_description: "Discover apartments, luxury villas and premium properties for sale in Hyderabad, Goa and Bangalore with RAON ESTATE.",
    hero_images: [] as unknown[],
    hero_slide_duration: 5000,
    hero_autoplay: true,
    hero_show_indicators: true,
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
    const data = await getHomepageSettings();
    if (!data) return defaults;
    return {
      hero_heading: data.hero_heading?.trim() || defaults.hero_heading,
      hero_description: data.hero_description ?? defaults.hero_description,
      hero_images: Array.isArray(data.hero_images) ? data.hero_images : [],
      hero_slide_duration: typeof data.hero_slide_duration === "number"
        ? data.hero_slide_duration
        : defaults.hero_slide_duration,
      hero_autoplay: data.hero_autoplay !== false,
      hero_show_indicators: data.hero_show_indicators !== false,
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
  const slideshowSettings = {
    hero_images: hero.hero_images,
    hero_slide_duration: hero.hero_slide_duration,
    hero_autoplay: hero.hero_autoplay,
    hero_show_indicators: hero.hero_show_indicators,
  };
  const aboutImage = safeImage(hero.about_image) ||
    "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=80";
  const visibleCities = heroCities.filter((city) =>
    city.value === "Hyderabad" ? hero.show_hyderabad :
    city.value === "Goa" ? hero.show_goa : hero.show_bangalore
  );
  return (
    <main className="flex min-h-dvh min-w-0 flex-col bg-background font-sans text-[#1D1945]">
      <SeoSchema />

      <Suspense fallback={null}><AnnouncementBar /></Suspense>

      {/* ========================================
          1. HERO SECTION
      ======================================== */}

      <section className="relative isolate flex min-h-[min(420px,calc(100svh_-_80px))] items-center overflow-hidden bg-[#1D1945] px-3 py-8 sm:min-h-[calc(100svh_-_106px)] sm:px-8 sm:py-24">

        {/* AUTOMATIC BACKGROUND SLIDESHOW */}

        <HeroSlideshow key={JSON.stringify(slideshowSettings)} settings={slideshowSettings} />

        {/* HERO CONTENT */}

        <div className="relative z-10 mx-auto w-full max-w-6xl text-center text-white">

          {/* MAIN HEADING */}

          <h1 className="mx-auto max-w-5xl font-serif text-[clamp(1.75rem,7vw,2.25rem)] sm:text-[clamp(1.75rem,5.5vw,4.5rem)] font-bold leading-tight drop-shadow-xl">

            {hero.hero_heading === "Discover Your Dream Home. Invest in Your Future." ? (
              <>
                Discover Your Dream Home.
                <span className="mt-2 block text-white sm:mt-3">Invest in Your Future.</span>
              </>
            ) : (
              <span className="whitespace-pre-line [overflow-wrap:anywhere]">{hero.hero_heading}</span>
            )}

          </h1>

          {/* HERO DESCRIPTION */}

          <p className="mx-auto mt-3 max-w-2xl text-sm sm:mt-7 font-medium leading-relaxed text-white/95 drop-shadow-md sm:text-lg">

            {hero.hero_description}

          </p>

          {/* CITY BUTTONS */}

          {visibleCities.length > 0 && (
          <div className="mx-auto mt-5 w-full max-w-3xl sm:mt-12">

            <div className={`grid gap-2 sm:gap-4 ${visibleCities.length === 3 ? "grid-cols-3" : visibleCities.length === 2 ? "grid-cols-2" : "mx-auto max-w-xs grid-cols-1"}`}>

              {visibleCities.map((city) => (

                <Link
                  key={city.value}
                  href={`/properties?city=${encodeURIComponent(city.value)}`}
                  className="group flex min-h-[60px] min-w-0 flex-col items-center justify-center gap-1 rounded-lg border border-[#087D23] bg-[#087D23] px-1 py-2 text-[11px] sm:min-h-[62px] sm:flex-row sm:gap-3 sm:px-6 sm:py-4 sm:text-base font-bold text-white shadow-xl transition-all duration-300 motion-safe:hover:-translate-y-1 hover:border-white hover:bg-white hover:text-[#1D1945] hover:shadow-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >

                  {/* LOCATION ICON */}

                  <svg
                    width="22"
                    height="22"
                    className="h-4 w-4 shrink-0 sm:h-[22px] sm:w-[22px]"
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
                    className="hidden transition-transform duration-300 group-hover:translate-x-1 sm:block"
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
          <section className="bg-background px-3 py-7 text-center sm:px-8 sm:py-20">

            <h2 className="mb-4 font-serif text-3xl font-bold text-[#1D1945] sm:text-4xl">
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
        className="bg-background px-3 py-7 sm:px-8 sm:py-16 lg:py-24"
      >

        <div className="mx-auto max-w-7xl">

          <div className="mb-4 flex flex-col items-start justify-between gap-3 border-b border-border-main pb-3 sm:mb-10 sm:flex-row sm:flex-wrap sm:items-end sm:gap-6 sm:pb-6">

            <div>

              <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] sm:mb-3 text-[#087D23]">
                Handpicked for You
              </p>

              <h2 className="font-serif text-2xl font-bold text-[#1D1945] sm:text-5xl">
                Featured Properties
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-[#687085] sm:mt-4">
                Explore selected properties for sale, compare projects
                and request a site visit with our team.
              </p>

            </div>

            <Link
              href="/properties"
              className="inline-flex min-h-11 w-full items-center justify-center gap-3 rounded-lg border border-[#1D1945] sm:w-auto px-5 py-3 text-sm font-semibold text-[#1D1945] transition-colors hover:bg-[#1D1945] hover:text-white"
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

      {/* CITY GUIDES — preserve the hero's existing property filters */}
      {visibleCities.length > 0 && <CityGuideCards cities={visibleCities} />}

      {/* ========================================
          5. WHY CHOOSE RAON ESTATE
      ======================================== */}

      {hero.show_why_choose_us && (
      <section className="border-y border-border-main bg-cream-dark px-3 py-7 sm:px-8 sm:py-20">

        <div className="mx-auto max-w-7xl">

          <div className="mb-4 text-center sm:mb-12">

            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] sm:mb-3 text-[#087D23]">
              The RAON ESTATE Advantage
            </p>

            <h2 className="font-serif text-2xl font-bold text-[#1D1945] sm:text-5xl">
              Why Choose Us?
            </h2>

            <div className="mx-auto my-3 flex h-1 w-24 sm:my-5 overflow-hidden rounded-full">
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

          <div className="grid grid-cols-2 gap-2.5 max-[319px]:grid-cols-1 sm:gap-6 lg:grid-cols-4">

            {benefits.map((benefit) => (

              <article
                key={benefit.number}
                className="group min-w-0 rounded-xl border border-border-main bg-white p-3 sm:rounded-2xl sm:p-7 transition-all duration-300 motion-safe:hover:-translate-y-1 hover:border-[#087D23] hover:shadow-lg"
              >

                <div className="mb-2 flex h-9 w-9 sm:mb-6 sm:h-14 sm:w-14 items-center justify-center rounded-lg bg-[#E3F6E7] font-serif text-sm sm:rounded-xl sm:text-xl font-bold text-[#087D23]">
                  {benefit.number}
                </div>

                <h3 className="mb-1.5 text-sm font-bold leading-snug text-[#1D1945] sm:mb-3 sm:text-xl">
                  {benefit.title}
                </h3>

                <p className="text-xs leading-relaxed text-[#687085] sm:text-sm">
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
      <section className="bg-background px-3 py-7 sm:px-8 sm:py-16 lg:py-24">

        <div className="mx-auto flex max-w-7xl min-w-0 flex-col items-center gap-4 sm:gap-12 lg:flex-row lg:gap-16">

          {/* ABOUT IMAGE */}

          <div className="relative aspect-[16/10] w-full min-w-0 overflow-hidden rounded-xl shadow-xl sm:rounded-2xl sm:aspect-[16/10] lg:aspect-auto lg:h-[500px] lg:w-1/2">

            <Image
              src={aboutImage}
              alt="Premium residential interior"
              fill
              unoptimized={!canOptimiseHomepageImage(aboutImage)}
              sizes="(min-width: 1280px) 600px, (min-width: 1024px) 50vw, 100vw"
              quality={60}
              loading="lazy"
              className="object-cover"
            />

          </div>

          {/* ABOUT CONTENT */}

          <div className="w-full min-w-0 lg:w-1/2">

            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] sm:mb-4 text-[#087D23]">
              About RAON ESTATE
            </p>

            <h2 className="mb-2 font-serif text-2xl font-bold leading-tight sm:mb-6 text-[#1D1945] sm:text-5xl">

              {hero.about_heading && hero.about_heading !== "About RAON ESTATE" ? hero.about_heading : "A Legacy of Excellence in Real Estate"}

            </h2>

            <div className="mb-3 flex h-1 w-24 sm:mb-6 overflow-hidden rounded-full">
              <span className="w-1/4 bg-[#FF0808]" />
              <span className="w-2/4 bg-[#12B51C]" />
              <span className="w-1/4 bg-[#F2D927]" />
            </div>

            {hero.about_description ? (
              <p className="mb-4 whitespace-pre-line [overflow-wrap:anywhere] text-sm leading-relaxed sm:mb-8 sm:text-base text-[#687085]">{hero.about_description}</p>
            ) : (
              <>
            <p className="mb-3 text-sm leading-relaxed text-[#687085] sm:mb-6 sm:text-base">

              RAON ESTATE is a premier real estate
              advisory firm specializing in the
              acquisition and sale of exceptional
              properties. We believe that finding a
              home is more than a transaction; it
              is a curation of lifestyle,
              architecture and investment.

            </p>

            <p className="mb-4 text-sm leading-relaxed text-[#687085] sm:mb-8 sm:text-base">

              Explore apartments, luxury villas, residential plots
              and commercial properties for sale across Hyderabad,
              Goa and Bangalore (Bengaluru). Compare locations,
              developers and property options, with personalised
              assistance from our team.

            </p>
              </>
            )}

            <Link
              href="/about"
              className="inline-flex min-h-11 w-full items-center justify-center gap-3 rounded-lg bg-[#1D1945] sm:w-auto px-7 py-4 text-sm font-semibold text-white transition-colors hover:bg-[#087D23]"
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
