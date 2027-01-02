import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Form from "next/form";
import { unstable_cache } from "next/cache";
import { Suspense } from "react";
import CompactPropertyCard, { type Property } from "@/components/CompactPropertyCard";
import { supabase } from "@/lib/supabase";
import { BUDGETS } from "@/lib/propertyDiscoveryFilters";
import { areaPath, areaSlug, getLocationAreas } from "@/lib/locationSeo";
import { getPublicInventory } from "@/lib/publicPropertyInventory";
import { getKeywordCollections } from "@/lib/propertyKeywordSeo";

const SITE_URL = "https://www.raonestate.in";
const cities = {
  hyderabad: {
    name: "Hyderabad",
    dbNames: ["Hyderabad"],
    filterCity: "Hyderabad",
    title: "Flats, Villas & Properties for Sale in Hyderabad",
    description: "Explore Hyderabad real estate, from 2, 3 and 4 BHK flats to luxury villas and plots. Compare builders, new projects and ready-to-move homes.",
    intro: "Looking to buy property in Hyderabad? Explore premium apartments, luxury villas and residential plots. Compare new residential projects and ready-to-move homes by builder, location, BHK configuration and budget, then enquire about current availability or arrange a site visit.",
    areas: [
      { name: "Kokapet & Neopolis", text: "Shortlist luxury apartments and high-rise residential projects in Kokapet and Neopolis. Compare floor plans, access roads and expected completion dates." },
      { name: "Financial District & Gachibowli", text: "When comparing apartments near the Financial District and Gachibowli, consider daily travel to work, nearby amenities, maintenance costs and unit sizes." },
      { name: "Kondapur & Narsingi", text: "Compare ready-to-move flats and under-construction apartments in Kondapur and Narsingi, checking possession dates and community facilities." },
      { name: "Kollur & Tellapur", text: "If you are looking for villas or spacious apartments in Kollur and Tellapur, compare layouts, connectivity, approvals and project progress." },
    ],
    questions: [
      { question: "How do I compare apartments in Hyderabad?", answer: "Shortlist projects by location, configuration, total purchase cost and possession date. Ask us for the latest available unit details and floor plans." },
      { question: "Can I arrange a project site visit?", answer: "Yes. Contact RAON ESTATE with your preferred project and date, and our team can coordinate a visit subject to availability." },
      { question: "Do you list ready-to-move and new projects?", answer: "Our listings display the possession status where provided. Confirm the actual handover timeline and current availability before booking." },
      { question: "How can I find 2, 3 or 4 BHK flats for sale in Hyderabad?", answer: "Browse the property listings and use the BHK, budget and location filters to narrow your search. Compare usable space, floor plans, parking and the total purchase cost, and confirm unit availability with the developer." },
      { question: "How do I compare builders and new residential projects in Hyderabad?", answer: "Use the builder directory above to explore listed projects. Compare the developer's delivery record, project location, possession schedule and available configurations. Check applicable RERA registration and project documents before booking." },
    ],
  },
  goa: {
    name: "Goa",
    dbNames: ["Goa"],
    filterCity: "Goa",
    title: "Properties for Sale in Goa | Villas, Flats & Plots",
    description: "Explore luxury villas, flats and residential plots for sale in Goa. Compare North Goa and South Goa properties, second homes and available projects.",
    intro: "Looking to buy property in Goa? Explore luxury villas, apartments, residential plots and second-home options. Compare properties in North Goa and South Goa by location, price, layout and upkeep, and contact our team to confirm current availability.",
    areas: [
      { name: "Mapusa & North Goa", text: "When comparing apartments or homes in Mapusa and North Goa, review access to daily essentials, neighbourhood character and travel to your preferred destinations." },
      { name: "Old Goa & Ribandar", text: "Explore property options in Old Goa and Ribandar, considering river-facing or inland settings, road access, parking and building condition. Verify any advertised view in person." },
      { name: "Reis Magos & Surrounding Areas", text: "When shortlisting luxury villas near Reis Magos, confirm actual views, privacy, access and maintenance requirements." },
      { name: "Sancoale & South Goa", text: "Compare apartments, villas and residential plots in the Sancoale–Vasco area of South Goa, checking access and project documentation." },
    ],
    questions: [
      { question: "What kinds of properties can I enquire about in Goa?", answer: "We focus on properties for sale, including apartments, villas and plots. Check current listings or share your preferred location and budget for available options." },
      { question: "How should I compare a villa or second home in Goa?", answer: "Check the actual property access, condition, upkeep, land documentation and applicable approvals with qualified local professionals before committing." },
      { question: "Can I book a property visit before travelling to Goa?", answer: "Contact our team with your travel dates and shortlist. We can help coordinate visits subject to property and developer availability." },
      { question: "How can I compare properties for sale in North Goa and South Goa?", answer: "Start with your preferred neighbourhood, budget, daily travel and intended use. Compare actual property access, nearby services, upkeep and listings in each area rather than relying only on the North or South Goa label." },
      { question: "How can I find 2 or 3 BHK apartments and luxury villas in Goa?", answer: "Browse the current Goa listings, use the property type and BHK filters, and enquire about available configurations. If a coastal or river view matters to you, confirm it for the specific unit during a site visit." },
    ],
  },
  bangalore: {
    name: "Bangalore",
    dbNames: ["Bengaluru", "Bangalore"],
    filterCity: "Bengaluru",
    title: "Residential Properties for Sale in Bangalore",
    description: "Looking to buy residential property in Bangalore (Bengaluru)? Compare locations, apartments, villas and new projects, and enquire about availability.",
    intro: "Looking to buy residential property in Bangalore (Bengaluru)? Compare apartments, villas and new residential projects by neighbourhood, daily commute, BHK configuration, budget and possession timeline. Browse current listings when available or share your requirements with our team.",
    areas: [
      { name: "Whitefield", text: "If you are searching for apartments in Whitefield, compare daily commute options, access to essentials, unit layouts and project completion dates." },
      { name: "Sarjapur Road", text: "When considering residential projects on Sarjapur Road, review road access, work and school travel, amenities and overall living costs." },
      { name: "Hebbal & North Bangalore", text: "Compare residential neighbourhoods around Hebbal and North Bangalore based on actual connectivity, community facilities and your travel needs." },
      { name: "Electronic City", text: "For flats in Electronic City, consider proximity to your workplace, practical transport options and the layout of available homes." },
    ],
    questions: [
      { question: "How can I shortlist a property in Bangalore?", answer: "Start with your budget, preferred commute, BHK configuration and possession timeline, then compare projects using current property details." },
      { question: "What if no properties are currently listed?", answer: "Send our team your requirements. We can confirm whether suitable sale properties are available; an enquiry does not guarantee inventory." },
      { question: "Can I enquire about an apartment or villa?", answer: "Yes. Share your preferred property category, location and budget, and we will help you identify options where available." },
      { question: "How can I compare 2, 3 and 4 BHK flats in Bangalore?", answer: "Compare usable space, total price, parking, maintenance charges and the commute from your preferred neighbourhood. Use the listing filters where inventory is available, or contact our team about your desired configuration." },
      { question: "How do I compare builders and new residential projects in Bengaluru?", answer: "Review the builder's published project details, delivery record, available configurations and handover schedule. Check the applicable RERA registration and documentation, and confirm whether a suitable listing is available before arranging a visit." },
    ],
  },
} as const;

type CityKey = keyof typeof cities;

const cityLocalitySearch = {
  hyderabad: [["Kokapet", "Neopolis"], ["Financial District", "Gachibowli"], ["Kondapur", "Narsingi"], ["Kollur", "Tellapur"]],
  goa: [["Mapusa", "North Goa"], ["Old Goa", "Ribandar"], ["Reis Magos"], ["Sancoale", "South Goa"]],
  bangalore: [["Whitefield"], ["Sarjapur Road"], ["Hebbal", "North Bangalore"], ["Electronic City"]],
} as const;

function withFilter(base: string, key: string, value: string) {
  return base + "&" + new URLSearchParams({ [key]: value }).toString();
}

const selectClass = "mt-2 min-h-12 w-full min-w-0 rounded-lg border border-border-main bg-background px-3 py-2 text-base text-foreground focus-visible:outline-2 focus-visible:outline-brand-green-dark";

type CityBuilder = { id: string; name: string; logo_url: string | null };

function CityBuilderFilters({
  city, value, builders, unavailable,
}: {
  city: string;
  value: string;
  builders: CityBuilder[];
  unavailable: boolean;
}) {
  return (
    <section className="mt-6 rounded-2xl border border-border-main bg-card p-4 shadow-sm sm:mt-8 sm:p-6" aria-labelledby="city-builders">
      <h2 id="city-builders" className="font-serif text-2xl font-semibold text-brand-navy sm:text-3xl">Real Estate Builders in {city}</h2>
      <Form action="/properties" className="mt-4">
        <input type="hidden" name="city" value={value} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
          <label className="min-w-0 text-sm font-medium">Property type
            <select name="type" className={selectClass} defaultValue="">
              <option value="">All properties</option>
              <option value="residential">Residential</option>
              <option value="commercial">Commercial</option>
            </select>
          </label>
          <label className="min-w-0 text-sm font-medium">Price range
            <select name="budget" className={selectClass} defaultValue="">
              <option value="">Any price</option>
              {BUDGETS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <button type="submit" className="min-h-12 rounded-lg bg-[#087D23] px-6 py-3 text-sm font-semibold text-white hover:bg-[#06641c]">View Properties →</button>
        </div>

        {builders.length > 0 ? (
          <div className="mt-5 grid grid-cols-2 gap-2 min-[480px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
            {builders.map(builder => {
              const logo = publicImage(builder.logo_url);
              return (
                <button
                  key={builder.id}
                  type="submit"
                  name="builder"
                  value={builder.name}
                  aria-label={"View properties by " + builder.name + " in " + city}
                  className="group flex min-h-[104px] min-w-0 flex-col items-center justify-center gap-2 rounded-xl border border-border-main bg-white px-2 py-3 text-center text-[#1D1945] transition-colors hover:border-[#087D23] hover:bg-[#F3FAF3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087D23]"
                >
                  {logo ? (
                    <span className="relative block h-11 w-full max-w-[112px]">
                      <Image src={logo} alt="" fill unoptimized sizes="112px" className="object-contain" />
                    </span>
                  ) : (
                    <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F2EFE6] font-serif text-xl font-semibold">{builder.name.charAt(0).toUpperCase()}</span>
                  )}
                  <span className="text-xs font-medium leading-snug [overflow-wrap:anywhere]">{builder.name}</span>
                </button>
              );
            })}
          </div>
        ) : unavailable ? (
          <p className="mt-4 text-sm text-foreground/65">Builder directory temporarily unavailable. You can still browse properties.</p>
        ) : null}
      </Form>
    </section>
  );
}

const getCityJournal = unstable_cache(async (cityKey: CityKey) => {
  const names = cityKey === "bangalore" ? ["Bengaluru", "Bangalore"] : [cities[cityKey].name];
  const { data, error } = await supabase.from("blogs")
    .select("id,title,slug,excerpt,cover_image")
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .in("city", names).not("slug", "is", null)
    .order("published_at", { ascending: false }).order("id", { ascending: false }).limit(3);
  if (error) throw new Error(error.message);
  return data ?? [];
}, ["raon-city-journal-v1"], { revalidate: 60, tags: ["raon-blogs"] });

async function CityJournal({ cityKey }: { cityKey: CityKey }) {
  const city = cities[cityKey];
  let articles;
  try { articles = await getCityJournal(cityKey); }
  catch (error) { console.error("City journal:", cityKey, error); return null; }
  if (!articles.length) return null;
  return (
    <section className="mt-12" aria-labelledby="city-journal">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 id="city-journal" className="font-serif text-2xl font-semibold text-brand-navy sm:text-3xl">{city.name} Property Insights</h2>
        <Link href={"/blog?" + new URLSearchParams({ city: city.filterCity }).toString()} className="text-sm font-semibold text-brand-green-dark hover:underline">View articles →</Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map(article => {
          const image = publicImage(article.cover_image);
          return (
            <Link key={article.id} href={"/blog/" + encodeURIComponent(article.slug)} className="group overflow-hidden rounded-xl border border-border-main bg-card hover:shadow-md">
              {image && <div className="relative aspect-[16/9] overflow-hidden"><Image src={image} alt="" fill unoptimized sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw" className="object-cover" /></div>}
              <div className="p-5"><h3 className="font-serif text-xl font-semibold text-brand-navy group-hover:text-brand-green-dark">{article.title}</h3>{article.excerpt && <p className="mt-2 line-clamp-2 text-sm text-foreground/70">{article.excerpt}</p>}<p className="mt-4 text-sm font-semibold text-brand-green-dark">Read article →</p></div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export function cityMetadata(cityKey: CityKey): Metadata {
  const city = cities[cityKey];
  const url = `${SITE_URL}/${cityKey}`;
  const title = `${city.title} | RAON ESTATE`;
  const image = `${SITE_URL}/images/cities/${cityKey}.webp`;

  return {
    title: { absolute: title },
    description: city.description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: "RAON ESTATE",
      title,
      description: city.description,
      url,
      images: [
        {
          url: image,
          alt: `RAON ESTATE — Illustrative property imagery for ${city.name}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: city.description,
      images: [image],
    },
  };
}

function publicImage(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value, SITE_URL);
    return url.protocol === "https:" && !url.username && !url.password &&
      (value.startsWith("https://") || (value.startsWith("/") && url.origin === SITE_URL))
      ? url.href : null;
  } catch { return null; }
}

// Only successful public inventory queries are cached. CityKey is part of the cache key.
const getCityProperties = unstable_cache(
  async (cityKey: CityKey) => {
    const { data, error } = await supabase.from("properties").select("*")
      .eq("listing_type", "buy").in("location_city", [...cities[cityKey].dbNames])
      .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(9);
    if (error) throw new Error(error.message);
    return data ?? [];
  },
  ["raon-city-properties-v2"],
  { revalidate: 60, tags: ["raon-properties"] }
);

const getActiveCityBuilders = unstable_cache(
  async () => {
    const { data, error } = await supabase.from("builders")
      .select("id,name,logo_url").eq("is_active", true);
    if (error) throw new Error(error.message);
    return data ?? [];
  },
  ["raon-city-builders-v1"],
  { revalidate: 60, tags: ["raon-builders"] }
);

const getCityBuilderIds = unstable_cache(
  async (cityKey: CityKey) => {
    const found = new Set<string>();
    const pageSize = 500;
    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await supabase.from("properties")
        .select("builder_id")
        .eq("listing_type", "buy")
        .in("location_city", [...cities[cityKey].dbNames])
        .not("builder_id", "is", null)
        .order("id", { ascending: true })
        .range(offset, offset + pageSize - 1);
      if (error) throw new Error(error.message);
      for (const row of data ?? []) {
        if (row.builder_id != null) found.add(String(row.builder_id));
      }
      if (!data || data.length < pageSize) break;
    }
    return Array.from(found);
  },
  ["raon-city-all-builder-ids-v1"],
  { revalidate: 60, tags: ["raon-properties", "raon-builders"] }
);

function CityInventoryLoading({ cityName }: { cityName: string }) {
  return (
    <section className="mt-6 sm:mt-8" aria-busy="true" aria-label={"Loading builders and listings in " + cityName}>
      <div aria-hidden="true" className="mb-8 rounded-2xl border border-border-main bg-card p-4 motion-safe:animate-pulse sm:p-6">
        <div className="mb-4 h-7 w-40 rounded bg-foreground/10" />
        <div className="grid gap-3 sm:grid-cols-3">{Array.from({ length: 3 }, (_, i) => <div key={i} className="h-12 rounded-lg bg-foreground/10" />)}</div>
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">{Array.from({ length: 6 }, (_, i) => <div key={i} className="h-24 rounded-xl bg-foreground/10" />)}</div>
      </div>
      <h2 className="mb-4 font-serif text-2xl font-semibold sm:text-3xl">Properties for Sale in {cityName}</h2>
      <p role="status" className="mb-4 text-sm text-foreground/65">Loading properties…</p>
      <div aria-hidden="true" className="grid gap-3 motion-safe:animate-pulse sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-xl border border-border-main bg-card">
            <div className="aspect-[16/10] bg-foreground/10" />
            <div className="space-y-3 p-4">
              <div className="h-5 w-3/4 rounded bg-foreground/10" />
              <div className="h-4 w-1/2 rounded bg-foreground/10" />
              <div className="h-10 rounded bg-foreground/10" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

async function CityInventory({
  cityKey, filterHref, whatsapp,
}: { cityKey: CityKey; filterHref: string; whatsapp: string }) {
  const city = cities[cityKey];
  // Fetch in parallel so the builder directory never adds a sequential round trip.
  const [propertyResult, builderResult, builderIdsResult] = await Promise.allSettled([
    getCityProperties(cityKey),
    getActiveCityBuilders(),
    getCityBuilderIds(cityKey),
  ]);
  const loadError = propertyResult.status === "rejected";
  if (propertyResult.status === "rejected") console.error("City listings:", cityKey, propertyResult.reason);
  if (builderResult.status === "rejected") console.error("City builders:", builderResult.reason);
  const rows = propertyResult.status === "fulfilled" ? propertyResult.value : [];
  const orderedRows = [...rows].sort((a, b) => Number(b.is_featured === true) - Number(a.is_featured === true)).slice(0, 6);
  if (builderIdsResult.status === "rejected") console.error("City builder IDs:", cityKey, builderIdsResult.reason);
  const ids = new Set(builderIdsResult.status === "fulfilled"
    ? builderIdsResult.value
    : rows.flatMap(p => p.builder_id == null ? [] : [String(p.builder_id)]));
  const builders = (builderResult.status === "fulfilled" ? builderResult.value : [])
    .map(b => ({ ...b, id: String(b.id) }))
    .filter(b => ids.has(b.id))
    .sort((a, b) => a.name.localeCompare(b.name));
  const byId = new Map((builderResult.status === "fulfilled" ? builderResult.value : []).map(b => [String(b.id), b]));
  const properties: Property[] = orderedRows.map(p => {
    const id = p.builder_id == null ? null : String(p.builder_id);
    const builder = id ? byId.get(id) : undefined;
    return {
      ...p, id: String(p.id), builder_id: id,
      location_city: p.location_city ?? "", location_area: p.location_area ?? "",
      price_label: p.price_label ?? "", bedrooms: p.bedrooms ?? 0,
      bathrooms: p.bathrooms ?? 0, area_sqft: p.area_sqft ?? 0,
      images: p.images ?? [], builder_name: builder?.name ?? null,
      builder_logo_url: publicImage(builder?.logo_url),
    };
  });

  return (
    <>
        <CityBuilderFilters city={city.name} value={city.filterCity} builders={builders} unavailable={builderResult.status === "rejected" || builderIdsResult.status === "rejected"} />
        <section className="mt-8 sm:mt-12" aria-labelledby="city-listings">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <h2 id="city-listings" className="font-serif text-2xl font-semibold sm:text-3xl">Properties for Sale in {city.name}</h2>
            <Link href={filterHref} className="text-sm font-semibold text-brand-green-dark hover:underline">View all properties →</Link>
          </div>
          {properties.length ? (
            <ul className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
              {properties.map(p => <li key={p.id} className="min-w-0"><CompactPropertyCard property={p} /></li>)}
            </ul>
          ) : (
            <div className="rounded-xl border border-border-main bg-card p-6">
              <h3 className="font-serif text-xl font-semibold">{loadError ? "Listings temporarily unavailable" : "No properties currently listed"}</h3>
              <p className="mt-2 text-sm text-foreground/70">Share your requirements with our team to enquire about current options.</p>
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex text-sm font-semibold text-brand-green-dark">Contact RAON ESTATE →</a>
            </div>
          )}
        </section>
    </>
  );
}

// Use the same inventory and eligibility rules as the keyword landing
// pages and sitemap. Link only to collections eligible at render time.
async function CityKeywordLinks({ cityKey }: { cityKey: CityKey }) {
  const city = cities[cityKey];
  const collections = await (async () => {
    try {
      const inventory = await getPublicInventory(city.filterCity);
      return getKeywordCollections(inventory).filter(
        collection => collection.city === cityKey
      );
    } catch (error) {
      console.error("City keyword directory:", cityKey, error instanceof Error ? error.message : "Query failed");
      return [];
    }
  })();

  if (!collections.length) return null;

  return (
    <section className="mt-12" aria-labelledby="city-property-searches">
      <h2 id="city-property-searches" className="font-serif text-2xl font-semibold sm:text-3xl">
        Explore Properties for Sale in {city.name} by Type and Budget
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-foreground/75">
        Browse matching listings by property type, configuration, advertised price or possession status.
      </p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {collections.map(collection => (
          <li key={collection.href} className="min-w-0">
            <Link
              href={collection.href}
              prefetch={false}
              className="flex h-full min-w-0 items-center justify-between gap-3 rounded-xl border border-border-main bg-card p-4 hover:border-[#087D23] hover:underline focus-visible:outline-2 focus-visible:outline-brand-green-dark"
            >
              <span className="min-w-0 break-words">
                <span className="block font-semibold text-brand-green-dark">
                  {collection.label} in {city.name}
                </span>
                <span className="mt-1 block text-xs text-foreground/65">
                  {collection.count} {collection.count === 1 ? "matching listing" : "matching listings"}
                </span>
              </span>
              <span aria-hidden="true" className="shrink-0 text-brand-green-dark">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

type CityDirectoryAreas = Awaited<ReturnType<typeof getLocationAreas>>;

function CityLocalityGuide({
  cityKey, filterHref, areas,
}: {
  cityKey: CityKey;
  filterHref: string;
  areas: CityDirectoryAreas;
}) {
  const city = cities[cityKey];
  const aliases: Partial<Record<CityKey, Record<string, string>>> = {
    hyderabad: { neopolis: "neopolis-kokapet" },
    goa: { mapusa: "karaswada-mapusa", sancoale: "sancoale-vasco" },
  };

  function localityHref(locality: string) {
    const slug = areaSlug(locality);
    if (!slug) return withFilter(filterHref, "q", locality);
    const alias = aliases[cityKey]?.[slug];
    const matched = areas.find(area => area.slug === slug && area.count > 0)
      ?? (alias ? areas.find(area => area.slug === alias && area.count > 0) : undefined);

    return matched
      ? areaPath(cityKey, matched.slug)
      : withFilter(filterHref, "q", locality);
  }

  return (
    <section className="mt-12" aria-labelledby="city-areas">
          <h2 id="city-areas" className="font-serif text-2xl font-semibold sm:text-3xl">Property Locations to Explore in {city.name}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {city.areas.map((area, index) => (
              <article key={area.name} className="rounded-xl border border-border-main bg-card p-5 sm:p-6">
                <h3 className="font-serif text-xl font-semibold text-brand-navy">{area.name}</h3>
                <p className="mt-2 text-sm leading-6 text-foreground/75">{area.text}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {cityLocalitySearch[cityKey][index]?.map(locality => <Link key={locality} href={localityHref(locality)} className="inline-flex min-h-10 items-center rounded-full border border-border-main px-3 py-2 text-sm font-medium text-brand-green-dark hover:border-[#087D23]">{locality} →</Link>)}
                </div>
              </article>
            ))}
          </div>
        </section>
  );
}

async function CityAreaLinks({ cityKey, filterHref }: { cityKey: CityKey; filterHref: string }) {
  const areas = await getLocationAreas(cityKey).catch(error => {
    console.error("City locality directory:", cityKey, error instanceof Error ? error.message : "Query failed");
    return [];
  });
  return (
    <>
    {areas.length > 0 && (
    <section className="mt-12" aria-labelledby="available-localities">
      <h2 id="available-localities" className="font-serif text-2xl font-semibold sm:text-3xl">Browse Properties by Location in {cities[cityKey].name}</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {areas.map(area => (
          <Link key={area.slug} href={areaPath(cityKey, area.slug)} className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-border-main bg-card p-4 hover:border-[#087D23]">
            <span className="min-w-0 break-words">
              <span className="block font-semibold text-brand-green-dark">{area.name}</span>
              <span className="mt-1 block text-xs text-foreground/65">{area.count} {area.count === 1 ? "property" : "properties"} for sale</span>
            </span>
            <span aria-hidden="true" className="text-brand-green-dark">→</span>
          </Link>
        ))}
      </div>
    </section>
    )}
    <CityLocalityGuide cityKey={cityKey} filterHref={filterHref} areas={areas} />
    </>
  );
}

export default function CityLandingPage({ cityKey }: { cityKey: CityKey }) {
  const city = cities[cityKey];
  const filterHref = `/properties?city=${encodeURIComponent(city.filterCity)}`;
  const whatsapp = `https://wa.me/916305370324?text=${encodeURIComponent(`Hi RAON Estate, I am interested in properties for sale in ${city.name}. Please share available options and site visit details.`)}`;

  const heroImage = `/images/cities/${cityKey}.webp`;
  const pageUrl = `${SITE_URL}/${cityKey}`;
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "BreadcrumbList", "@id": `${pageUrl}#breadcrumb`, itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: city.name, item: pageUrl },
      ] },
      { "@type": "CollectionPage", "@id": `${pageUrl}#webpage`, url: pageUrl, name: city.title, description: city.description,
        inLanguage: "en-IN", isPartOf: { "@id": `${SITE_URL}/#website` }, publisher: { "@id": `${SITE_URL}/#organization` }, breadcrumb: { "@id": `${pageUrl}#breadcrumb` } },
    ],
  };

  return (
    <main className="min-h-dvh bg-background text-foreground">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-7xl px-3 pb-12 pt-4 sm:px-8 sm:pt-6">
        <nav aria-label="Breadcrumb" className="mb-3 flex gap-2 text-xs text-foreground/65">
          <Link href="/" className="hover:underline">Home</Link><span aria-hidden="true">/</span><span aria-current="page">{city.name}</span>
        </nav>
        <header className="overflow-hidden rounded-2xl border border-border-main bg-card lg:grid lg:grid-cols-[0.95fr_1.05fr]">
          <div className="flex min-w-0 flex-col justify-center px-5 py-9 sm:p-10 lg:pb-10">
            <h1 className="max-w-xl font-serif text-3xl font-semibold leading-tight text-brand-navy sm:text-5xl">Properties for Sale in {city.name}</h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-foreground/75 sm:text-base">{city.intro}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={filterHref} className="inline-flex min-h-12 items-center rounded-lg bg-[#F2D927] px-5 py-3 text-sm font-semibold text-[#1D1945] hover:bg-[#e5cc1f]">Explore Properties →</Link>
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center rounded-lg border border-border-main px-5 py-3 text-sm font-semibold text-brand-green-dark hover:border-[#087D23]">Enquire on WhatsApp</a>
            </div>
          </div>
          <div className="relative aspect-[16/9] min-h-44 overflow-hidden bg-card lg:aspect-auto lg:min-h-[410px]">
            <Image src={heroImage} alt="" fill sizes="(min-width:1280px) 650px, (min-width:1024px) 52vw, 100vw" unoptimized loading="eager" className="object-cover" />
            <span className="absolute bottom-3 right-3 rounded bg-black/60 px-2 py-1 text-[10px] text-white lg:bottom-3">Illustrative city imagery</span>
          </div>
        </header>
        <Suspense fallback={<CityInventoryLoading cityName={city.name} />}>
          <CityInventory cityKey={cityKey} filterHref={filterHref} whatsapp={whatsapp} />
        </Suspense>
        <Suspense fallback={null}><CityKeywordLinks cityKey={cityKey} /></Suspense>
        <Suspense fallback={<CityLocalityGuide cityKey={cityKey} filterHref={filterHref} areas={[]} />}><CityAreaLinks cityKey={cityKey} filterHref={filterHref} /></Suspense>
        <Suspense fallback={null}><CityJournal cityKey={cityKey} /></Suspense>
        <section className="mt-12" aria-labelledby="city-faq">
          <h2 id="city-faq" className="font-serif text-2xl font-semibold sm:text-3xl">Buying Property in {city.name}: FAQs</h2>
          <div className="mt-4 divide-y divide-border-main rounded-xl border border-border-main bg-card">
            {city.questions.map(faq => <details key={faq.question} className="p-4 sm:p-5"><summary className="cursor-pointer font-medium">{faq.question}</summary><p className="mt-3 text-sm leading-6 text-foreground/75">{faq.answer}</p></details>)}
          </div>
        </section>
        <section className="mt-10 rounded-2xl bg-[#1D1945] px-5 py-8 text-center text-white sm:px-10 sm:py-12">
          <h2 className="font-serif text-2xl font-semibold sm:text-3xl">Arrange Your Property Visit in {city.name}</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-white/85">Share your requirements, shortlist projects and arrange a site visit with our team.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3"><a href={"https://wa.me/916305370324?text=" + encodeURIComponent("Hi RAON Estate, I would like to arrange a property site visit in " + city.name + ".")} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[#087D23] px-5 py-3 text-sm font-semibold">Book a Site Visit on WhatsApp</a><a href="tel:+916305370324" className="rounded-lg border border-white/65 px-5 py-3 text-sm font-semibold">Call +91 63053 70324</a></div>
        </section>
        <nav aria-label="Other city property guides" className="mt-6 flex flex-wrap gap-3">
          {Object.entries(cities).filter(([key]) => key !== cityKey).map(([key, other]) => <Link key={key} href={`/${key}`} className="rounded-lg border border-border-main bg-card px-4 py-3 text-sm font-semibold text-brand-green-dark">{other.name} property guide →</Link>)}
          <Link href="/properties" className="rounded-lg border border-border-main bg-card px-4 py-3 text-sm font-semibold">All properties →</Link>
        </nav>
      </div>
    </main>
  );
}
