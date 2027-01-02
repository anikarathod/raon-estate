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

// Editorial buyer guides are maintained for selected locations only.
// Keep these specific to the locality rather than generating generic SEO text.
const HYDERABAD_BUYER_GUIDES: Readonly<Record<string, { heading: string; paragraphs: string[] }>> = {
  kokapet: {
    heading: "Comparing apartments in Kokapet",
    paragraphs: [
      "When shortlisting high-rise apartments in Kokapet, compare the layout of the actual unit, its orientation, balcony privacy and the distance between towers. A larger advertised area does not necessarily mean a larger usable living space.",
      "Visit the project entrance during your usual commuting hours. Ask the sales team to clarify parking allocation, floor-related charges, clubhouse costs and the expected monthly maintenance before comparing the final quoted prices.",
    ],
  },
  "neopolis-kokapet": {
    heading: "What to check when exploring Neopolis residences",
    paragraphs: [
      "For new luxury apartment projects in Neopolis, distinguish the developer's proposed amenities and future views from what exists at the site today. Compare tower plans, open spaces, lift provision and the position of your shortlisted unit.",
      "If you are comparing projects with different completion timelines, ask for the current construction progress, payment milestones and estimated handover date. Request a written cost sheet for the configuration that interests you.",
    ],
  },
  kondapur: {
    heading: "Comparing ready and upcoming homes in Kondapur",
    paragraphs: [
      "When reviewing a home in Kondapur for everyday living, check the actual approach roads, your weekday commute and access to the services your household uses. Compare usable room sizes and ventilation rather than relying only on the quoted square footage.",
      "If a shortlisted home is ready to occupy, inspect the common areas, parking, water supply and lift operation. For a project still under construction, ask which facilities will be operational at handover.",
    ],
  },
  tellapur: {
    heading: "Choosing between apartments and villas in Tellapur",
    paragraphs: [
      "If you are comparing apartments and villas in Tellapur, think about the kind of space your household needs. For villas, inspect the outdoor space, staircase layout and privacy; for apartments, compare floor plans, balconies and shared facilities.",
      "During your visit, check the route from the development to your regular destinations and ask about the maintenance responsibilities for the individual home and common facilities. Request the full purchase cost for the specific unit.",
    ],
  },
  kollur: {
    heading: "What to inspect in a Kollur villa project",
    paragraphs: [
      "When exploring villas in Kollur, ask to see the site plan as well as the house floor plan. Compare plot dimensions, setbacks, outdoor areas, parking and the amount of space provided on each level.",
      "Check the actual access to the community and ask how shared infrastructure and services will be maintained. If the villa is under construction, distinguish the features included in the quoted price from optional finishes or upgrades.",
    ],
  },
  kukatpally: {
    heading: "Shortlisting residential apartments in Kukatpally",
    paragraphs: [
      "If daily convenience is a priority, visit shortlisted Kukatpally projects at the times you normally travel. Walk through the available unit and check its natural light, storage, noise levels and the route from parking to the apartment.",
      "For a family apartment, compare usable bedroom dimensions and the availability of practical common facilities. Ask for the detailed cost sheet and check which amenities and parking spaces are included in the price.",
    ],
  },
  narsingi: {
    heading: "Comparing residential communities in Narsingi",
    paragraphs: [
      "When exploring apartments in Narsingi, compare the project entrance and internal circulation along with the apartment itself. Check how visitors, deliveries and resident vehicles access the community, and consider the unit's position within the tower.",
      "For projects with different possession schedules, ask what is currently complete and what remains planned. Compare the expected maintenance charges, unit specifications and the full quoted cost before arranging a second visit.",
    ],
  },
  "financial-district": {
    heading: "Shortlisting homes near the Financial District",
    paragraphs: [
      "If you want to live near your workplace, test the actual route from each shortlisted property rather than comparing straight-line distances. Check the commute in both directions and consider everyday grocery, school and healthcare trips relevant to your household.",
      "Compare apartment layouts for your working and living needs, including space for a desk, storage and ventilation. Ask whether advertised amenities, parking and access arrangements are already available or planned for a later phase.",
    ],
  },
  "financial-district-narsingi": {
    heading: "Comparing homes on the Financial District and Narsingi side",
    paragraphs: [
      "When a listing describes its location as Financial District–Narsingi, confirm the exact project entrance on the map. Compare your door-to-door commute to your workplace from each shortlisted community, rather than assuming every project with the same locality label offers the same access.",
      "At the site visit, review the apartment layout, its orientation and the approach to the assigned parking space. Compare completed facilities with proposed facilities, and ask for a cost sheet for the exact unit and floor you are considering.",
    ],
  },
};

const GOA_BUYER_GUIDES: Readonly<Record<string, { heading: string; paragraphs: string[] }>> = {
  "karaswada-mapusa": {
    heading: "Shortlisting homes in Karaswada, Mapusa",
    paragraphs: [
      "When choosing a home in Karaswada, Mapusa, consider how often you need to travel into Mapusa for work, shopping or daily services. Visit the actual building entrance and check the approach road, parking access and walking routes rather than judging the property only from its location pin.",
      "For apartments, compare the usable floor plan, balcony orientation, natural light and storage. During your visit, ask about water supply, power backup, lift maintenance and how rainwater is drained around the building, particularly if you plan to live there year-round.",
    ],
  },
  "old-goa": {
    heading: "What to inspect when buying a villa in Old Goa",
    paragraphs: [
      "If you are exploring a villa such as Zive Villas in Old Goa, compare the house plan with the actual plot and outdoor space. Check how much privacy the garden and terraces offer, whether bedrooms suit your household, and how visitors and vehicles reach the entrance.",
      "For a home you intend to use throughout the year, ask how the property is maintained during the monsoon. Inspect roof drainage, covered outdoor areas, ventilation and the condition of exterior finishes, and clarify which features and maintenance services come with the quoted home.",
    ],
  },
  "sancoale-vasco": {
    heading: "Comparing properties in Sancoale and Vasco",
    paragraphs: [
      "When exploring homes listed in Sancoale or Vasco, confirm the property's exact address and test the routes to the destinations you visit regularly. If a project advertises a valley, river or sea view, inspect the view from the specific unit and floor rather than relying on a general project visual.",
      "Compare the layouts of shortlisted apartments or villas with your intended use, whether as a primary residence or a second home. Ask about the current construction stage, access roads, water supply, parking and maintenance arrangements; for sloping sites, check how pedestrian access and drainage are handled.",
    ],
  },
};

const getAreaListings = unstable_cache(async (city: LocationCityKey, values: string[]): Promise<Listing[]> => {
  const listings = new Map<string, Listing>();
  const batchSize = 200;
  for (let offset = 0; ; offset += batchSize) {
    // `category` is the stored property type in this database. Avoid requesting
    // the nonexistent `property_type` column, which caused runtime errors.
    const query = () => supabase.from("properties");
    const primary = await query()
      .select("id,title,slug,price_label,images,category,configuration,bedrooms")
      .eq("listing_type", "buy")
      .eq("status", "available")
      .in("location_city", [...LOCATION_CITIES[city].dbNames])
      .in("location_area", values)
      .not("slug", "is", null)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(offset, offset + batchSize - 1);
    // Some deployments may also lack the optional configuration column.
    // Retry only for that missing-column error, keeping all other errors visible.
    const missingConfiguration = primary.error?.code === "42703" &&
      /\bconfiguration\b/i.test(primary.error.message);
    const result = missingConfiguration
      ? await query()
        .select("id,title,slug,price_label,images,category,bedrooms")
        .eq("listing_type", "buy")
        .eq("status", "available")
        .in("location_city", [...LOCATION_CITIES[city].dbNames])
        .in("location_area", values)
        .not("slug", "is", null)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(offset, offset + batchSize - 1)
      : primary;
    if (result.error) throw new Error(result.error.message);
    const rows = result.data ?? [];
    for (const row of rows) {
      if (typeof row.slug !== "string" || !row.slug.trim() || listings.has(row.slug)) continue;
      const type = propertyTypeLabel(row.category);
      const isNonResidential = type?.label === "Residential Plot" || type?.label === "Commercial Property";
      listings.set(row.slug, {
        id: String(row.id),
        slug: row.slug,
        title: clean(row.title) || "Property for sale",
        price: clean(row.price_label),
        image: Array.isArray(row.images) ? row.images.map(safePublicImage).find(Boolean) : undefined,
        typeLabel: type?.label || "",
        typePlural: type?.plural || "",
        configuration: isNonResidential ? "" : configurationLabel("configuration" in row ? row.configuration : undefined, row.bedrooms),
      });
    }
    if (rows.length < batchSize) break;
  }
  return [...listings.values()];
}, ["raon-locality-listings-v3"], { revalidate: 60, tags: ["raon-properties"] });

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
  const buyerGuide = cityKey === "hyderabad"
    ? (HYDERABAD_BUYER_GUIDES[area.slug] ?? (area.slug === "neopolis" ? HYDERABAD_BUYER_GUIDES["neopolis-kokapet"] : undefined))
    : cityKey === "goa" ? GOA_BUYER_GUIDES[area.slug] : undefined;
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
        {buyerGuide && (
          <section className="mt-10 rounded-2xl border border-border-main bg-card p-5 sm:p-8" aria-labelledby="area-buyer-guide">
            <h2 id="area-buyer-guide" className="font-serif text-2xl font-semibold text-brand-navy sm:text-3xl">{buyerGuide.heading}</h2>
            <div className="mt-4 max-w-3xl space-y-3 text-sm leading-7 text-foreground/75 sm:text-base">
              {buyerGuide.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
            </div>
          </section>
        )}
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
