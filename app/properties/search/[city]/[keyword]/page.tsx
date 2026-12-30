import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

import CompactPropertyCard from "@/components/CompactPropertyCard";

import { getPublicInventory } from "@/lib/publicPropertyInventory";
import {
  buildPropertyHref,
  EMPTY_FILTERS,
} from "@/lib/propertyDiscoveryFilters";

import {
  KEYWORD_SITE_URL,
  KEYWORD_CITIES,
  KEYWORD_TOPICS,
  MIN_KEYWORD_LISTINGS,
  keywordCity,
  keywordHref,
  getKeywordListings,
  getKeywordCollections,
} from "@/lib/propertyKeywordSeo";

import { areaPath, areaSlug } from "@/lib/locationSeo";

export const revalidate = 60;
export const dynamicParams = true;

type Props = {
  params: Promise<{
    city: string;
    keyword: string;
  }>;
};

// ========================================
// MATCHING LOCALITIES
// ========================================

function listedAreas(
  listings: readonly { location_area?: string | null }[]
) {
  const unique = new Map<string, string>();

  for (const listing of listings) {
    if (typeof listing.location_area !== "string") continue;

    const value = listing.location_area
      .trim()
      .replace(/\s+/g, " ");

    const slug = areaSlug(value);

    if (!slug) continue;

    if (!unique.has(slug)) {
      unique.set(slug, value);
    }
  }

  return [...unique.values()];
}

// ========================================
// KEYWORD-SPECIFIC SEO
// ========================================

function keywordPageCopy(
  label: string,
  city: string,
  areas: string[]
) {
  const heading = `${label} in ${city}`;

  const lead = `Explore ${heading}.`;

  const candidates = [
    areas.length
      ? `${lead} Browse listings in ${areas
          .slice(0, 2)
          .join(" and ")}${
          areas.length > 2 ? " and other locations" : ""
        }. Compare prices and request a site visit.`
      : "",

    `${lead} Compare advertised prices, available listings and project details. Request a site visit.`,

    `${lead} Compare prices and request a site visit.`,
  ].filter(Boolean);

  const description =
    candidates.find((value) => value.length <= 160) ||
    candidates[candidates.length - 1];

  return {
    heading,
    title: `${heading} | RAON Estate`,
    description,
  };
}

// ========================================
// LOAD PROPERTY COLLECTION
// ========================================

const loadPage = cache(
  async (cityValue: string, keyword: string) => {
    const city = keywordCity(cityValue);

    const topic = KEYWORD_TOPICS.find(
      (item) => item.slug === keyword
    );

    if (!city || !topic) notFound();

    const cityInfo = KEYWORD_CITIES[city];

    const inventory = await getPublicInventory(cityInfo.db);

    const listings = getKeywordListings(
      inventory,
      city,
      topic
    );

    if (listings.length < MIN_KEYWORD_LISTINGS) {
      notFound();
    }

    const related = getKeywordCollections(inventory).filter(
      (item) =>
        item.city === city && item.slug !== topic.slug
    );

    const areas = listedAreas(listings);

    return {
      city,
      cityInfo,
      topic,
      listings,
      related,
      areas,
    };
  }
);

// ========================================
// DYNAMIC METADATA
// ========================================

export async function generateMetadata({
  params,
}: Props): Promise<Metadata> {
  const { city: value, keyword } = await params;

  const { city, cityInfo, topic, areas } = await loadPage(
    value,
    keyword
  );

  const { title, description } = keywordPageCopy(
    topic.label,
    cityInfo.name,
    areas
  );

  const url =
    KEYWORD_SITE_URL + keywordHref(city, topic.slug);

  const image =
    KEYWORD_SITE_URL + `/images/cities/${city}.webp`;

  return {
    title: { absolute: title },

    description,

    alternates: {
      canonical: url,
    },

    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: "RAON Estate",
      title,
      description,
      url,

      images: [
        {
          url: image,
          alt: `Illustrative property imagery for ${cityInfo.name}`,
        },
      ],
    },

    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

// ========================================
// KEYWORD LANDING PAGE
// ========================================

export default async function Page({ params }: Props) {
  const { city: value, keyword } = await params;

  const {
    city,
    cityInfo,
    topic,
    listings,
    related,
    areas,
  } = await loadPage(value, keyword);

  const { heading, description } = keywordPageCopy(
    topic.label,
    cityInfo.name,
    areas
  );

  const canonical =
    KEYWORD_SITE_URL + keywordHref(city, topic.slug);

  const filteredHref = buildPropertyHref(
    cityInfo.db,
    "",
    {
      ...EMPTY_FILTERS,
      ...topic.filters,
    }
  );

  const whatsapp =
    "https://wa.me/916305370324?text=" +
    encodeURIComponent(
      `Hi RAON Estate, I am interested in ${heading}. Please share available options.`
    );

  // ========================================
  // STRUCTURED DATA
  // ========================================

  const schema = {
    "@context": "https://schema.org",

    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": canonical + "#breadcrumb",

        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: KEYWORD_SITE_URL + "/",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: cityInfo.name,
            item: KEYWORD_SITE_URL + "/" + city,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: topic.label,
            item: canonical,
          },
        ],
      },

      {
        "@type": "CollectionPage",
        "@id": canonical + "#webpage",
        name: heading,
        description,
        url: canonical,
        inLanguage: "en-IN",

        breadcrumb: {
          "@id": canonical + "#breadcrumb",
        },

        mainEntity: {
          "@id": canonical + "#listings",
        },
      },

      {
        "@type": "ItemList",
        "@id": canonical + "#listings",
        numberOfItems: listings.length,

        itemListElement: listings.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: p.title,
          url:
            KEYWORD_SITE_URL +
            "/properties/" +
            encodeURIComponent(p.slug),
        })),
      },
    ],
  };

  // ========================================
  // PAGE CONTENT
  // ========================================

  return (
    <main className="min-h-dvh bg-background px-3 pb-24 pt-5 text-foreground sm:px-8 sm:pt-9">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(
            /</g,
            "\\u003c"
          ),
        }}
      />

      <div className="mx-auto max-w-7xl">
        {/* BREADCRUMB */}

        <nav
          aria-label="Breadcrumb"
          className="mb-5 flex flex-wrap items-center gap-2 text-sm text-foreground/65"
        >
          <Link href="/">Home</Link>

          <span aria-hidden="true">/</span>

          <Link
            href={`/${city}`}
            className="hover:underline"
          >
            {cityInfo.name}
          </Link>

          <span aria-hidden="true">/</span>

          <span aria-current="page">
            {topic.label}
          </span>
        </nav>

        {/* PAGE HEADER */}

        <header className="rounded-2xl border border-border-main bg-card p-5 sm:p-10">
          <h1 className="font-serif text-3xl font-semibold leading-tight text-brand-navy sm:text-5xl">
            {heading}
          </h1>

          <p className="mt-3 text-sm text-foreground/75 sm:text-base">
            Compare {listings.length} matching property
            listings currently marked available with RAON
            Estate. {topic.guidance}
          </p>

          {/* LOCALITY INTERNAL LINKS */}

          {areas.length > 0 && (
            <div className="mt-4">
              <p className="text-sm font-medium text-foreground/75">
                Explore property locations in {cityInfo.name}
              </p>

              <div className="mt-2 flex flex-wrap gap-2">
                {areas.map((area) => (
                  <Link
                    key={areaSlug(area)}
                    href={areaPath(city, areaSlug(area))}
                    prefetch={false}
                    className="rounded-full border border-border-main px-3 py-2 text-sm font-medium text-brand-green-dark transition-colors hover:border-[#087D23] hover:underline"
                  >
                    {area} →
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-[#087D23] px-5 py-3 text-sm font-semibold text-white"
            >
              Enquire on WhatsApp
            </a>

            <Link
              href={filteredHref}
              className="rounded-lg border border-border-main px-5 py-3 text-sm font-semibold text-brand-green-dark"
            >
              Refine Your Search →
            </Link>
          </div>
        </header>

        {/* MATCHING PROPERTY LISTINGS */}

        <section
          className="mt-8"
          aria-labelledby="matching-listings"
        >
          <h2
            id="matching-listings"
            className="mb-4 font-serif text-2xl font-semibold sm:text-3xl"
          >
            Matching Properties for Sale in {cityInfo.name}
          </h2>

          <ul className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
            {listings.map((property, index) => (
              <li
                key={property.id}
                className="min-w-0"
              >
                <CompactPropertyCard
                  property={property}
                  priorityImage={index === 0}
                />
              </li>
            ))}
          </ul>

          <p className="mt-4 text-xs text-foreground/70">
            Prices, specifications and availability are
            subject to confirmation.
          </p>
        </section>

        {/* RELATED KEYWORD COLLECTIONS */}

        {related.length > 0 && (
          <section
            className="mt-10"
            aria-labelledby="related-searches"
          >
            <h2
              id="related-searches"
              className="font-serif text-2xl font-semibold"
            >
              More property searches in {cityInfo.name}
            </h2>

            <ul className="mt-4 flex flex-wrap gap-2">
              {related.map((item) => (
                <li key={item.href}>
                  <Link
                    prefetch={false}
                    href={item.href}
                    className="block rounded-lg border border-border-main bg-card px-4 py-3 text-sm font-semibold text-brand-green-dark hover:underline"
                  >
                    {item.label} ({item.count}) →
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* CONTACT CTA */}

        <section className="mt-10 rounded-2xl bg-[#1D1945] px-5 py-8 text-center text-white sm:p-10">
          <h2 className="font-serif text-2xl font-semibold sm:text-3xl">
            Arrange Your Property Site Visit in{" "}
            {cityInfo.name}
          </h2>

          <p className="mt-3 text-sm text-white/85">
            Share your preferred project, configuration,
            budget and date with our team. Confirm current
            pricing and available units before your visit.
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-[#087D23] px-5 py-3 text-sm font-semibold text-white"
            >
              Enquire on WhatsApp
            </a>

            <Link
              href="/contact"
              className="rounded-lg border border-white/65 px-5 py-3 text-sm font-semibold"
            >
              Contact Us
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}