import type { Metadata } from "next";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import { safePublicImage } from "@/lib/builderSeo";
import { LOCATION_SITE_URL, LOCATION_CITIES, areaPath, getLocationAreas, type LocationCityKey } from "@/lib/locationSeo";

const clean = (v: unknown) => typeof v === "string" ? v.trim() : "";

const PROPERTY_TYPES: Readonly<Record<string, { label: string; plural: string }>> = {
  apartment: { label: "Apartment", plural: "Apartments" },
  apartments: { label: "Apartment", plural: "Apartments" },
  residential_apartment: { label: "Apartment", plural: "Apartments" },
  villa: { label: "Villa", plural: "Villas" },
  villas: { label: "Villa", plural: "Villas" },
  luxury_villa: { label: "Luxury Villa", plural: "Luxury Villas" },
  gated_villa: { label: "Gated Villa", plural: "Gated Villas" },
  independent_house: { label: "Independent House", plural: "Independent Houses" },
  residential_plot: { label: "Residential Plot", plural: "Residential Plots" },
  plot: { label: "Residential Plot", plural: "Residential Plots" },
  commercial: { label: "Commercial Property", plural: "Commercial Properties" },
  commercial_property: { label: "Commercial Property", plural: "Commercial Properties" },
  new_project: { label: "New Project", plural: "New Projects" },
};

function propertyTypeLabel(...values: unknown[]) {
  for (const value of values) {
    const key = clean(value).toLowerCase().replace(/[\s-]+/g, "_");
    if (Object.prototype.hasOwnProperty.call(PROPERTY_TYPES, key)) {
      return PROPERTY_TYPES[key];
    }
  }
  return undefined;
}

function configurationLabel(value: unknown, bedrooms: unknown) {
  const configuration = clean(value).replace(/\s+/g, " ");
  if (configuration) return configuration;
  const count = Number(bedrooms);
  return Number.isFinite(count) && count > 0 ? `${count} BHK` : "";
}

type Listing = {
  id: string;
  title: string;
  slug: string;
  price: string;
  image?: string;
  typeLabel: string;
  typePlural: string;
  configuration: string;
};

function joinLabels(values: string[]) {
  if (values.length < 2) return values[0] || "";
  return values.slice(0, -1).join(", ") + " and " + values[values.length - 1];
}

function locationLabel(area: string, city: string) {
  const normalize = (value: string) => value.toLowerCase()
    .replace(/\bbengaluru\b/g, "bangalore")
    .replace(/[^a-z0-9]+/g, " ").trim();
  return ` ${normalize(area)} `.includes(` ${normalize(city)} `)
    ? area
    : `${area}, ${city}`;
}

function areaSeoCopy(area: string, city: string, listings: Listing[]) {
  const location = locationLabel(area, city);
  const counts = new Map<string, number>();
  for (const listing of listings) {
    if (listing.typePlural) counts.set(listing.typePlural, (counts.get(listing.typePlural) ?? 0) + 1);
  }
  const types = [...counts].sort((a, b) => b[1] - a[1]).map(([label]) => label);
  const hasUnknownType = listings.some(item => !item.typePlural);
  const shownTypes = types.slice(0, 3);
  const typeSummary = shownTypes.length
    ? joinLabels(shownTypes.map(type => type.toLowerCase())) +
      (types.length > shownTypes.length || hasUnknownType ? " and other properties" : "")
    : "properties";

  // Retain the main locality search intent. Use specific property types in
  // the description and visible content only when they exist in the inventory.
  const title = `Properties for Sale in ${location} | RAON Estate`;
  const candidates = [
    `Browse ${typeSummary} for sale in ${location}. Compare advertised prices and project details, and request a site visit.`,
    `Browse ${typeSummary} for sale in ${location}. Compare prices and request a site visit.`,
    `Properties for sale in ${location}. Compare listings, prices and request a site visit with RAON Estate.`,
  ];
  const description = candidates.find(candidate => candidate.length <= 160) ||
    candidates[candidates.length - 1];
  return { location, title, description, typeSummary, hasTypes: types.length > 0 };
}

const getAreaListings = unstable_cache(async (city: LocationCityKey, values: string[]): Promise<Listing[]> => {
  const listings = new Map<string, Listing>();
  const batchSize = 200;
  for (let offset = 0; ; offset += batchSize) {
    const { data, error } = await supabase.from("properties")
      .select("id,title,slug,price_label,images,property_type,category,configuration,bedrooms")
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
      const type = propertyTypeLabel(row.property_type, row.category);
      const isNonResidential = type?.label === "Residential Plot" || type?.label === "Commercial Property";
      listings.set(row.slug, {
        id: String(row.id),
        slug: row.slug,
        title: clean(row.title) || "Property for sale",
        price: clean(row.price_label),
        image: Array.isArray(row.images) ? row.images.map(safePublicImage).find(Boolean) : undefined,
        typeLabel: type?.label || "",
        typePlural: type?.plural || "",
        configuration: isNonResidential ? "" : configurationLabel(row.configuration, row.bedrooms),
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
  const { location, title, description } = areaSeoCopy(area.name, city, listings);
  const canonical = LOCATION_SITE_URL + areaPath(cityKey, area.slug);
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
  const { location, description, typeSummary, hasTypes } = areaSeoCopy(area.name, city, listings);
  const canonical = LOCATION_SITE_URL + areaPath(cityKey, area.slug);
  const whatsapp = "https://wa.me/916305370324?text=" + encodeURIComponent(`Hi RAON Estate, I am interested in properties for sale in ${location}. Please share available options and site visit details.`);
  const propertyHref = (value: string) => "/properties/" + encodeURIComponent(value);
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "BreadcrumbList", "@id": canonical + "#breadcrumb", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: LOCATION_SITE_URL + "/" },
        { "@type": "ListItem", position: 2, name: city, item: LOCATION_SITE_URL + "/" + cityKey },
        { "@type": "ListItem", position: 3, name: area.name, item: canonical },
      ] },
      { "@type": "CollectionPage", "@id": canonical + "#webpage", url: canonical, name: `Properties for Sale in ${location}`, description, inLanguage: "en-IN", breadcrumb: { "@id": canonical + "#breadcrumb" }, mainEntity: { "@id": canonical + "#listings" } },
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
          <p className="mt-4 max-w-2xl text-sm leading-6 text-foreground/75 sm:text-base">Browse {listings.length} available {listings.length === 1 ? "property" : "properties"} listed with RAON Estate in {location}.{hasTypes ? ` Explore ${typeSummary} for sale.` : ""} Compare advertised prices, configurations and project details, and arrange a site visit with our team.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[#087D23] px-5 py-3 text-sm font-semibold text-white">Enquire on WhatsApp</a>
            <Link href={`/${cityKey}`} className="rounded-lg border border-border-main px-5 py-3 text-sm font-semibold text-brand-green-dark">Explore {city}</Link>
          </div>
        </header>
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
                    {(item.configuration || item.typeLabel) && (
                      <p className="mt-2 break-words text-sm text-foreground/75">{[item.configuration, item.typeLabel].filter(Boolean).join(" · ")}</p>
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
        {areas.length > 1 && <section className="mt-10" aria-labelledby="other-areas">
          <h2 id="other-areas" className="font-serif text-2xl font-semibold">More property locations in {city}</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {areas.filter(item => item.slug !== area.slug).map(item => <Link key={item.slug} href={areaPath(cityKey, item.slug)} className="rounded-lg border border-border-main bg-card px-4 py-3 text-sm font-semibold text-brand-green-dark hover:underline">{item.name} →</Link>)}
          </div>
        </section>}
        <section className="mt-10 rounded-2xl bg-[#1D1945] px-5 py-8 text-center text-white sm:p-10">
          <h2 className="font-serif text-2xl font-semibold sm:text-3xl">Arrange a property site visit in {area.name}</h2>
          <p className="mt-3 text-sm text-white/85">Share your preferred project, property type, budget and date with our team. Ask about available units and current pricing before arranging a visit.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[#087D23] px-5 py-3 text-sm font-semibold text-white">Enquire on WhatsApp</a>
            <Link href="/contact" className="rounded-lg border border-white/65 px-5 py-3 text-sm font-semibold">Contact Us</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
