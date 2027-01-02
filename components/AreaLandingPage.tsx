import type { Metadata } from "next";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import { safePublicImage, builderRoutes, getPublicBuilders } from "@/lib/builderSeo";
import { LOCATION_SITE_URL, LOCATION_CITIES, areaPath, getLocationAreas, type LocationCityKey } from "@/lib/locationSeo";

const clean = (v: unknown) => typeof v === "string" ? v.trim() : "";
type Listing = {
  id: string;
  title: string;
  slug: string;
  price: string;
  image?: string;
  kind: string;
  configuration: string;
  possession: string;
  builderId: string;
};

const typeLabels: Record<string, string> = {
  apartment: "Apartments",
  apartments: "Apartments",
  flat: "Apartments",
  flats: "Apartments",
  residential_apartment: "Apartments",
  villa: "Villas",
  villas: "Villas",
  luxury_villa: "Villas",
  gated_villa: "Villas",
  plot: "Plots",
  plots: "Plots",
  residential_plot: "Plots",
  independent_house: "Independent houses",
  commercial: "Commercial properties",
  commercial_property: "Commercial properties",
};

const normalKey = (value: unknown) => clean(value).toLowerCase().replace(/[\s-]+/g, "_");

function listingKind(propertyType: unknown, category: unknown) {
  return typeLabels[normalKey(propertyType)] || typeLabels[normalKey(category)] || "";
}

function configurationLabel(configuration: unknown, bedrooms: unknown) {
  const stored = clean(configuration);
  const beds = Number(bedrooms);
  return stored || (Number.isInteger(beds) && beds > 0 ? `${beds} BHK` : "");
}

function possessionLabel(value: unknown) {
  const labels: Record<string, string> = {
    ready_to_move: "Ready to move",
    under_construction: "Under construction",
    new_launch: "New launch",
    upcoming: "Upcoming",
  };
  return labels[normalKey(value)] || "";
}

function summarizeListings(listings: Listing[]) {
  const counts = new Map<string, number>();
  for (const listing of listings) {
    if (listing.kind) counts.set(listing.kind, (counts.get(listing.kind) || 0) + 1);
  }
  const types = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return {
    types,
    configurations: [...new Set(listings.map(item => item.configuration).filter(Boolean))],
    completeTypes: types.reduce((sum, [, count]) => sum + count, 0) === listings.length,
  };
}

function areaSeo(location: string, listings: Listing[]) {
  const summary = summarizeListings(listings);
  const labels = summary.types.map(([name]) => name);
  const propertyLabel = summary.completeTypes && labels.length > 0 && labels.length <= 2
    ? labels.join(" & ")
    : "Properties";
  const title = `${propertyLabel} for Sale in ${location} | RAON Estate`;
  const descriptionParts = [
    `Browse ${listings.length} ${listings.length === 1 ? "property" : "properties"} for sale in ${location}.`,
    labels.length ? `Listings include ${labels.map(label => label.toLowerCase()).join(", ")}.` : "",
    summary.configurations.length > 0 && summary.configurations.length <= 3
      ? `Options: ${summary.configurations.join(", ")}.` : "",
    "Compare prices and request a site visit.",
  ].filter(Boolean);
  let description = descriptionParts[0];
  for (const part of descriptionParts.slice(1)) {
    if (description.length + part.length + 1 <= 160) description += " " + part;
  }
  return { title, description, summary };
}

const getAreaListings = unstable_cache(async (city: LocationCityKey, values: string[]): Promise<Listing[]> => {
  const listings = new Map<string, Listing>();
  const batchSize = 200;
  for (let offset = 0; ; offset += batchSize) {
    const { data, error } = await supabase.from("properties")
      .select("id,title,slug,price_label,images,property_type,category,configuration,bedrooms,possession_status,builder_id")
      .eq("listing_type", "buy")
      .eq("status", "available")
      .in("location_city", [...LOCATION_CITIES[city].dbNames])
      .in("location_area", values)
      .not("slug", "is", null)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(offset, offset + batchSize - 1);
    if (error) throw new Error(error.message);
    const rows = data ?? [];
    for (const row of rows) {
      if (typeof row.slug !== "string" || !row.slug.trim() || listings.has(row.slug)) continue;
      listings.set(row.slug, {
        id: String(row.id),
        slug: row.slug,
        title: clean(row.title) || "Property for sale",
        price: clean(row.price_label),
        kind: listingKind(row.property_type, row.category),
        configuration: configurationLabel(row.configuration, row.bedrooms),
        possession: possessionLabel(row.possession_status),
        builderId: row.builder_id == null ? "" : String(row.builder_id),
        image: Array.isArray(row.images) ? row.images.map(safePublicImage).find(Boolean) : undefined,
      });
    }
    if (rows.length < batchSize) break;
  }
  return [...listings.values()];
}, ["raon-locality-listings-v2"], { revalidate: 60, tags: ["raon-properties"] });

const loadArea = cache(async (cityKey: LocationCityKey, slug: string) => {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) notFound();
  const areas = await getLocationAreas(cityKey);
  const area = areas.find(a => a.slug === slug);
  if (!area) notFound();
  const listings = await getAreaListings(cityKey, area.values);
  if (!listings.length) notFound();
  return { area, listings, areas, city: LOCATION_CITIES[cityKey].name };
});

export async function areaMetadata(cityKey: LocationCityKey, slug: string): Promise<Metadata> {
  const { city, area, listings } = await loadArea(cityKey, slug);
  const location = `${area.name}, ${city}`;
  const canonical = LOCATION_SITE_URL + areaPath(cityKey, area.slug);
  const { title, description } = areaSeo(location, listings);
  const image = listings.find(item => item.image)?.image;
  return {
    title: { absolute: title }, description,
    alternates: { canonical },
    openGraph: { type: "website", locale: "en_IN", siteName: "RAON Estate", url: canonical, title, description, ...(image ? { images: [{ url: image, alt: `Property listings in ${location}` }] } : {}) },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, ...(image ? { images: [image] } : {}) },
  };
}

export default async function AreaLandingPage({ cityKey, slug }: { cityKey: LocationCityKey; slug: string }) {
  const { city, area, listings, areas } = await loadArea(cityKey, slug);
  const location = `${area.name}, ${city}`;
  const canonical = LOCATION_SITE_URL + areaPath(cityKey, area.slug);
  const whatsapp = "https://wa.me/916305370324?text=" + encodeURIComponent(`Hi RAON Estate, I am interested in properties for sale in ${location}. Please share available options and site visit details.`);
  const propertyHref = (value: string) => "/properties/" + encodeURIComponent(value);
  const { title, description, summary } = areaSeo(location, listings);

  // The directory uses the same canonical builder slugs as the builder pages.
  // A builder lookup failure must never prevent a locality page from loading.
  let developers: ReturnType<typeof builderRoutes> = [];
  const builderIds = new Set(listings.map(item => item.builderId).filter(Boolean));
  if (builderIds.size) {
    try {
      developers = builderRoutes(await getPublicBuilders()).filter(builder => builderIds.has(builder.id));
    } catch (error) {
      console.warn("Unable to load locality developers:", error);
    }
  }
  const developersById = new Map(developers.map(builder => [builder.id, builder]));

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "BreadcrumbList", "@id": canonical + "#breadcrumb", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: LOCATION_SITE_URL + "/" },
        { "@type": "ListItem", position: 2, name: city, item: LOCATION_SITE_URL + "/" + cityKey },
        { "@type": "ListItem", position: 3, name: area.name, item: canonical },
      ] },
      { "@type": "CollectionPage", "@id": canonical + "#webpage", url: canonical, name: title, description, inLanguage: "en-IN", breadcrumb: { "@id": canonical + "#breadcrumb" }, mainEntity: { "@id": canonical + "#listings" } },
      { "@type": "ItemList", "@id": canonical + "#listings", numberOfItems: listings.length,
        itemListElement: listings.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.title, url: LOCATION_SITE_URL + propertyHref(item.slug) })),
      },
    ],
  };

  return (
    <main className="min-h-dvh bg-background px-3 pb-24 pt-5 text-foreground sm:px-8 sm:pt-9">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-7xl">
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-sm text-foreground/65">
          <Link href="/" className="hover:underline">Home</Link><span aria-hidden="true">/</span>
          <Link href={`/${cityKey}`} className="hover:underline">{city}</Link><span aria-hidden="true">/</span>
          <span aria-current="page">{area.name}</span>
        </nav>
        <header className="rounded-2xl border border-border-main bg-card px-5 py-8 sm:p-10">
          <h1 className="font-serif text-3xl font-semibold leading-tight text-brand-navy sm:text-5xl">Properties for Sale in {location}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-foreground/75 sm:text-base">Browse {listings.length} available {listings.length === 1 ? "property" : "properties"} listed with RAON Estate in {location}.{summary.types.length > 0 && <> Current options include {summary.types.map(([name]) => name.toLowerCase()).join(", ")}.</>} Compare advertised prices, explore project details and arrange a site visit with our team.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[#087D23] px-5 py-3 text-sm font-semibold text-white">Enquire on WhatsApp</a>
            <Link href={`/${cityKey}`} className="rounded-lg border border-border-main px-5 py-3 text-sm font-semibold text-brand-green-dark">Explore {city}</Link>
          </div>
        </header>
        {(summary.types.length > 0 || summary.configurations.length > 0) && (
          <section className="mt-6 rounded-2xl border border-border-main bg-card p-5 sm:p-6" aria-labelledby="area-buying-options">
            <h2 id="area-buying-options" className="font-serif text-xl font-semibold text-brand-navy sm:text-2xl">Property options in {area.name}</h2>
            {summary.types.length > 0 && (
              <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {summary.types.map(([name, count]) => (
                  <div key={name} className="rounded-lg border border-border-main p-3">
                    <dt className="text-sm text-foreground/70">{name}</dt>
                    <dd className="mt-1 text-lg font-semibold text-brand-navy">{count} {count === 1 ? "listing" : "listings"}</dd>
                  </div>
                ))}
              </dl>
            )}
            {summary.configurations.length > 0 && (
              <p className="mt-4 text-sm leading-6 text-foreground/75"><span className="font-semibold text-foreground">Listed configurations:</span> {summary.configurations.join(" · ")}</p>
            )}
          </section>
        )}
        <section className="mt-8" aria-labelledby="area-properties">
          <h2 id="area-properties" className="mb-4 font-serif text-2xl font-semibold sm:text-3xl">Available properties in {area.name}</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map(item => (
              <li key={item.id} className="min-w-0">
                <Link href={propertyHref(item.slug)} className="group block h-full overflow-hidden rounded-2xl border border-border-main bg-card shadow-sm hover:shadow-lg">
                  <div className="relative aspect-[4/3] overflow-hidden bg-background">
                    {item.image ? <Image src={item.image} alt={item.title} fill unoptimized sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw" className="object-cover" /> : <div className="flex h-full items-center justify-center p-5 text-center font-serif text-lg">{item.title}</div>}
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-semibold text-brand-green-dark">{location}</p>
                    <h3 className="mt-2 break-words font-serif text-xl font-semibold">{item.title}</h3>
                    {developersById.has(item.builderId) && (
                      <p className="mt-1 text-sm text-foreground/70">By {developersById.get(item.builderId)?.name}</p>
                    )}
                    {(item.configuration || item.kind || item.possession) && (
                      <p className="mt-2 break-words text-sm leading-6 text-foreground/75">
                        {[item.configuration, item.kind, item.possession].filter(Boolean).join(" · ")}
                      </p>
                    )}
                    <p className="mt-3 font-semibold text-brand-green-dark">{item.price || "Price on request"}</p>
                    <p className="mt-4 text-sm font-semibold group-hover:underline">View property details →</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-foreground/65">Prices and availability may change. Confirm details before booking.</p>
        </section>
        {developers.length > 0 && (
          <section className="mt-8" aria-labelledby="area-developers">
            <h2 id="area-developers" className="font-serif text-2xl font-semibold">Developers with listed projects in {area.name}</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {developers.map(builder => (
                <Link key={builder.id} href={builder.href} className="rounded-lg border border-border-main bg-card px-4 py-3 text-sm font-semibold text-brand-green-dark hover:underline">{builder.name} projects →</Link>
              ))}
            </div>
          </section>
        )}
        {areas.length > 1 && <section className="mt-10" aria-labelledby="other-areas">
          <h2 id="other-areas" className="font-serif text-2xl font-semibold">More locations in {city}</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {areas.filter(item => item.slug !== area.slug).map(item => <Link key={item.slug} href={areaPath(cityKey, item.slug)} className="rounded-lg border border-border-main bg-card px-4 py-3 text-sm font-semibold text-brand-green-dark hover:underline">{item.name} →</Link>)}
          </div>
        </section>}
        <section className="mt-10 rounded-2xl bg-[#1D1945] px-5 py-8 text-center text-white sm:p-10">
          <h2 className="font-serif text-2xl font-semibold sm:text-3xl">Arrange a property site visit in {area.name}</h2>
          <p className="mt-3 text-sm text-white/85">Share your preferred project, budget and date with our team.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[#087D23] px-5 py-3 text-sm font-semibold">Enquire on WhatsApp</a>
            <Link href="/contact" className="rounded-lg border border-white/65 px-5 py-3 text-sm font-semibold">Contact Us</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
