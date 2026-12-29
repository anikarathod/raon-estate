import type { Metadata } from "next";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  BUILDER_SITE_URL,
  builderRoutes,
  getPublicBuilders,
  safePublicImage,
  publicCityLabel,
  cityPage,
} from "@/lib/builderSeo";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };
type Listing = {
  id: string;
  slug: string;
  title: string;
  city: string;
  locality: string;
  price: string;
  image?: string;
};

const text = (value: unknown) => typeof value === "string" ? value.trim() : "";

const getBuilderListings = unstable_cache(async (builderId: string): Promise<Listing[]> => {
  const listings: Listing[] = [];
  const batchSize = 200;
  let offset = 0;
  for (;;) {
    const { data, error } = await supabase.from("properties")
      .select("id,slug,title,location_city,location_area,price_label,images")
      .eq("listing_type", "buy")
      .eq("status", "available")
      .eq("builder_id", builderId)
      .not("slug", "is", null)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(offset, offset + batchSize - 1);
    if (error) throw new Error(error.message);
    const rows = data ?? [];
    for (const row of rows) {
      if (typeof row.slug !== "string" || !row.slug.trim()) continue;
      const images = Array.isArray(row.images) ? row.images : [];
      listings.push({
        id: String(row.id),
        slug: row.slug,
        title: text(row.title) || "Property for sale",
        city: publicCityLabel(text(row.location_city)),
        locality: text(row.location_area),
        price: text(row.price_label),
        image: images.map(safePublicImage).find(Boolean),
      });
    }
    if (rows.length < batchSize) break;
    offset += rows.length;
  }
  return listings;
}, ["raon-builder-listings-seo-v1"], {
  revalidate: 60,
  tags: ["raon-builders", "raon-properties"],
});

const loadBuilder = cache(async (slug: string) => {
  const builder = builderRoutes(await getPublicBuilders()).find(item => item.slug === slug);
  if (!builder) notFound();
  const listings = await getBuilderListings(builder.id);
  const cities = [...new Set(listings.map(item => item.city).filter(Boolean))];
  return { builder, listings, cities };
});

function cleanTitle(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

// Search-friendly builder names. Keep the full database name visible on
// the page, and fall back to it automatically for newly added builders.
const builderSearchNames: Readonly<Record<string, string>> = {
  "prestige-estates-projects-limited": "Prestige Group",
  "godrej-properties-limited": "Godrej Properties",
  "rajapushpa-properties-private-limited": "Rajapushpa Properties",
  "ramky-estates-and-farms-limited": "Ramky Estates",
  "lumbini-constructions-limited": "Lumbini Constructions",
  "auro-realty-private-limited": "Auro Realty",
  "sobha-limited": "SOBHA",
};

function builderSeoCopy(
  slug: string,
  fullName: string,
  listings: Listing[],
  cities: string[]
) {
  const name = cleanTitle(fullName);
  const searchName = Object.prototype.hasOwnProperty.call(builderSearchNames, slug)
    ? builderSearchNames[slug]
    : name;
  const locationText = cities.length ? ` in ${cities.join(", ")}` : "";
  const pageTitle = `${searchName} Projects${locationText} | RAON Estate`;
  const description = listings.length
    ? `Explore ${searchName} projects and properties for sale${locationText}. Compare advertised prices and project details, and request a site visit.`
    : `View ${searchName} on RAON Estate and contact our team to check current project availability.`;
  return { name, searchName, locationText, pageTitle, description };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { builder, listings, cities } = await loadBuilder(slug);
  const { name, pageTitle, description } = builderSeoCopy(
    slug, builder.name, listings, cities
  );
  const canonical = BUILDER_SITE_URL + builder.href;
  const image = listings.find(item => item.image)?.image || safePublicImage(builder.logo_url);
  return {
    title: { absolute: pageTitle },
    description,
    alternates: { canonical },
    ...(listings.length ? {} : { robots: { index: false, follow: true } }),
    openGraph: {
      type: "website", locale: "en_IN", siteName: "RAON Estate",
      title: pageTitle, description, url: canonical,
      ...(image ? { images: [{ url: image, alt: `${name} property listings` }] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: pageTitle, description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function BuilderDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const { builder, listings, cities } = await loadBuilder(slug);
  const logo = safePublicImage(builder.logo_url);
  const { searchName, locationText, description } = builderSeoCopy(
    slug, builder.name, listings, cities
  );
  const canonical = BUILDER_SITE_URL + builder.href;
  const cityGroups = [...new Set(listings.map(item => item.city || "Other locations"))];
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": canonical + "#breadcrumb",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: BUILDER_SITE_URL + "/" },
          { "@type": "ListItem", position: 2, name: "Builders", item: BUILDER_SITE_URL + "/builders" },
          { "@type": "ListItem", position: 3, name: builder.name, item: canonical },
        ],
      },
      {
        "@type": "CollectionPage",
        "@id": canonical + "#webpage",
        url: canonical,
        name: searchName + " Projects" + locationText,
        description,
        inLanguage: "en-IN",
        breadcrumb: { "@id": canonical + "#breadcrumb" },
        publisher: { "@id": BUILDER_SITE_URL + "/#organization" },
        mainEntity: { "@id": canonical + "#listings" },
      },
      {
        "@type": "ItemList",
        "@id": canonical + "#listings",
        numberOfItems: listings.length,
        itemListElement: listings.map((item, index) => ({
          "@type": "ListItem", position: index + 1, name: item.title,
          url: BUILDER_SITE_URL + "/properties/" + encodeURIComponent(item.slug),
        })),
      },
    ],
  };
  const whatsapp = "https://wa.me/916305370324?text=" + encodeURIComponent(
    `Hi RAON Estate, I would like to know more about ${builder.name} properties.`
  );

  return (
    <main className="min-h-dvh bg-background px-4 pb-24 pt-6 text-[#1D1945] sm:px-8 sm:pt-10">
      {listings.length > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }} />
      )}
      <div className="mx-auto max-w-7xl">
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-sm text-[#687085]">
          <Link href="/" className="hover:text-[#087D23]">Home</Link><span aria-hidden="true">/</span>
          <Link href="/builders" className="hover:text-[#087D23]">Builders</Link><span aria-hidden="true">/</span>
          <span aria-current="page" className="font-semibold text-[#1D1945]">{builder.name}</span>
        </nav>
        <header className="grid gap-6 rounded-2xl border border-border-main bg-white p-5 shadow-sm sm:grid-cols-[180px_minmax(0,1fr)] sm:items-center sm:p-8">
          {logo ? (
            <div className="relative mx-auto h-28 w-full max-w-[180px]">
              <Image src={logo} alt={builder.name + " logo"} fill unoptimized sizes="180px" className="object-contain" />
            </div>
          ) : <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-2xl bg-[#F7F4ED] font-serif text-4xl">{builder.name.charAt(0).toUpperCase()}</div>}
          <div className="min-w-0">
            <h1 className="break-words font-serif text-3xl font-semibold leading-tight sm:text-4xl">{builder.name} Projects</h1>
            <p className="mt-3 text-sm leading-6 text-[#687085] sm:text-base">
              {listings.length
                ? <>Explore {listings.length} {searchName} {listings.length === 1 ? "property" : "properties"} for sale{locationText}. Compare advertised prices and project details, and enquire about floor plans, available units and site visits with RAON Estate.</>
                : "Contact our team to check current property availability."}
            </p>
            <p className="mt-2 text-xs text-[#687085]">RAON Estate is a property consultancy; this is not the developer's official website.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#087D23] px-4 py-2 text-sm font-semibold text-white">Enquire on WhatsApp</a>
              <Link href="/contact" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border-main px-4 py-2 text-sm font-semibold">Contact Us</Link>
            </div>
          </div>
        </header>
        {listings.length ? (
          <div className="mt-9 space-y-10">
            {cityGroups.map(city => (
              <section key={city}>
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="min-w-0 break-words font-serif text-2xl font-semibold sm:text-3xl">
                    {searchName} properties for sale{city === "Other locations" ? "" : ` in ${city}`}
                  </h2>
                  {cityPage(city) && <Link href={cityPage(city)!} className="text-sm font-semibold text-[#087D23] underline underline-offset-4">Explore {city}</Link>}
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {listings.filter(item => (item.city || "Other locations") === city).map(item => (
                    <Link key={item.id} href={"/properties/" + encodeURIComponent(item.slug)} className="group overflow-hidden rounded-2xl border border-border-main bg-white shadow-sm transition-shadow hover:shadow-lg">
                      <div className="relative aspect-[4/3] overflow-hidden bg-[#F7F4ED]">
                        {item.image ? <Image src={item.image} alt={item.title} fill unoptimized sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover motion-safe:transition-transform motion-safe:group-hover:scale-105" />
                          : <div className="flex h-full items-center justify-center px-4 text-center font-serif text-lg text-[#687085]">{item.title}</div>}
                      </div>
                      <div className="p-5">
                        <p className="text-xs font-semibold text-[#087D23]">{[item.locality, item.city].filter(Boolean).join(", ")}</p>
                        <h3 className="mt-2 break-words font-serif text-xl font-semibold">{item.title}</h3>
                        <p className="mt-3 font-semibold text-[#087D23]">{item.price || "Price on request"}</p>
                        <p className="mt-4 text-sm font-semibold text-[#1D1945] group-hover:underline">View property details →</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            ))}
            <p className="text-xs text-[#687085]">Prices and availability may change. Confirm details with RAON Estate before booking.</p>
          </div>
        ) : <section className="mt-8 rounded-2xl border border-border-main bg-white p-8 text-center">
          <h2 className="font-serif text-2xl">No currently available listings</h2>
          <p className="mt-3 text-sm text-[#687085]">Browse other developers or contact RAON Estate for assistance.</p>
        </section>}
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/builders" className="rounded-lg border border-border-main bg-white px-4 py-3 text-sm font-semibold">← All Builders</Link>
          <Link href="/properties" className="rounded-lg bg-[#1D1945] px-4 py-3 text-sm font-semibold text-white">Explore All Properties</Link>
        </div>
      </div>
    </main>
  );
}
