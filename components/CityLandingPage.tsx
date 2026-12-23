import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import CompactPropertyCard, { type Property } from "@/components/CompactPropertyCard";
import { supabase } from "@/lib/supabase";

const SITE_URL = "https://www.raonestate.in";
const cities = {
  hyderabad: {
    name: "Hyderabad",
    dbNames: ["Hyderabad"],
    filterCity: "Hyderabad",
    title: "Properties for Sale in Hyderabad | Apartments, Villas & Plots",
    description: "Explore properties for sale in Hyderabad with RAON ESTATE. Compare apartments, villas, plots and projects across key localities and arrange a site visit.",
    intro: "Find your next home in Hyderabad, from contemporary apartments to spacious villas and residential plots. Our main market is Hyderabad; explore current listings and speak with our team about your preferred location, budget and configuration.",
    areas: [
      { name: "Kokapet & Neopolis", text: "Compare high-rise projects, floor plans, access roads and the expected completion schedule." },
      { name: "Financial District & Gachibowli", text: "Consider daily travel to work, nearby amenities, maintenance costs and available unit sizes." },
      { name: "Kondapur & Narsingi", text: "Compare completed homes and new developments, checking possession dates and community facilities." },
      { name: "Kollur & Tellapur", text: "Explore larger residential layouts and verify connectivity, approvals and project progress." },
    ],
    questions: [
      { question: "How do I compare apartments in Hyderabad?", answer: "Shortlist projects by location, configuration, total purchase cost and possession date. Ask us for the latest available unit details and floor plans." },
      { question: "Can I arrange a project site visit?", answer: "Yes. Contact RAON ESTATE with your preferred project and date, and our team can coordinate a visit subject to availability." },
      { question: "Do you list ready-to-move and new projects?", answer: "Our listings display the possession status where provided. Confirm the actual handover timeline and current availability before booking." },
    ],
  },
  goa: {
    name: "Goa",
    dbNames: ["Goa"],
    filterCity: "Goa",
    title: "Properties for Sale in Goa | Luxury Villas, Apartments & Plots",
    description: "Discover Goa properties for sale, including villas, apartments and residential plots. Explore locations, compare project details and arrange a property visit with RAON ESTATE.",
    intro: "Explore homes for sale in Goa, from coastal-inspired villas and apartments to residential plots. Whether you are considering a primary residence or a second home, compare the location, layout, access and ongoing upkeep before choosing a property.",
    areas: [
      { name: "Mapusa & North Goa", text: "Compare homes by access to daily essentials, neighbourhood character and travel to your preferred destinations." },
      { name: "Old Goa & Ribandar", text: "Consider river-facing or inland settings, road access, parking and the condition of the building." },
      { name: "Reis Magos & Surrounding Areas", text: "Explore villa options and confirm actual views, privacy, access and maintenance requirements." },
      { name: "Sancoale & South Goa", text: "Compare apartments, villas and plot developments, checking access and project documentation." },
    ],
    questions: [
      { question: "What kinds of properties can I enquire about in Goa?", answer: "We focus on properties for sale, including apartments, villas and plots. Check current listings or share your preferred location and budget for available options." },
      { question: "How should I compare a villa or second home in Goa?", answer: "Check the actual property access, condition, upkeep, land documentation and applicable approvals with qualified local professionals before committing." },
      { question: "Can I book a property visit before travelling to Goa?", answer: "Contact our team with your travel dates and shortlist. We can help coordinate visits subject to property and developer availability." },
    ],
  },
  bangalore: {
    name: "Bangalore",
    dbNames: ["Bengaluru", "Bangalore"],
    filterCity: "Bengaluru",
    title: "Properties for Sale in Bangalore | Apartments, Villas & Plots",
    description: "Explore Bangalore (Bengaluru) real estate with RAON ESTATE. Compare residential property options, locations and project details and enquire about available homes.",
    intro: "Looking for a property in Bangalore? Start with your daily commute, preferred neighbourhood, space requirements and possession timeline. Browse current listings when available or contact us for assistance with your property search.",
    areas: [
      { name: "Whitefield", text: "Compare daily commute options, access to essentials, unit layouts and project completion dates." },
      { name: "Sarjapur Road", text: "Review road access, work and school travel, building amenities and overall living costs." },
      { name: "Hebbal & North Bangalore", text: "Explore neighbourhoods based on actual connectivity, community facilities and your travel needs." },
      { name: "Electronic City", text: "Consider proximity to your workplace, practical transport options and the layout of available homes." },
    ],
    questions: [
      { question: "How can I shortlist a property in Bangalore?", answer: "Start with your budget, preferred commute, BHK configuration and possession timeline, then compare projects using current property details." },
      { question: "What if no properties are currently listed?", answer: "Send our team your requirements. We can confirm whether suitable sale properties are available; an enquiry does not guarantee inventory." },
      { question: "Can I enquire about an apartment or villa?", answer: "Yes. Share your preferred property category, location and budget, and we will help you identify options where available." },
    ],
  },
} as const;

type CityKey = keyof typeof cities;

export function cityMetadata(cityKey: CityKey): Metadata {
  const city = cities[cityKey];
  const url = `${SITE_URL}/${cityKey}`;
  const title = `${city.title} | RAON ESTATE`;
  return {
    title: { absolute: title },
    description: city.description,
    alternates: { canonical: url },
    openGraph: { type: "website", locale: "en_IN", siteName: "RAON ESTATE", title, description: city.description, url },
    twitter: { card: "summary", title, description: city.description },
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

export default async function CityLandingPage({ cityKey }: { cityKey: CityKey }) {
  const city = cities[cityKey];
  const filterHref = `/properties?city=${encodeURIComponent(city.filterCity)}`;
  const whatsapp = `https://wa.me/916305370324?text=${encodeURIComponent(`Hi RAON Estate, I am interested in properties for sale in ${city.name}. Please share available options and site visit details.`)}`;

  const response = await supabase.from("properties").select("*")
    .eq("listing_type", "buy").in("location_city", [...city.dbNames])
    .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(6);

  const rows = response.error ? [] : (response.data ?? []);
  const ids = Array.from(new Set(rows.flatMap(p => p.builder_id == null ? [] : [String(p.builder_id)])));
  const builderResponse = ids.length ? await supabase.from("builders").select("id,name,logo_url")
    .eq("is_active", true).in("id", ids) : null;
  const builders = (builderResponse?.data ?? []).map(b => ({ ...b, id: String(b.id) }));
  const byId = new Map(builders.map(b => [b.id, b]));
  const properties: Property[] = rows.map(p => {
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
        <header className="relative isolate overflow-hidden rounded-2xl bg-[#1D1945] px-5 py-10 text-white sm:px-12 sm:py-20">
          <Image src={heroImage} alt="" fill sizes="(min-width:1280px) 1200px, 100vw" unoptimized className="-z-20 object-cover" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-[#101126]/85 via-[#101126]/65 to-[#101126]/35 md:from-[#101126]/90 md:via-[#101126]/65 md:to-transparent" />
          <h1 className="max-w-3xl font-serif text-3xl font-semibold leading-tight sm:text-5xl">Properties for Sale in {city.name}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/95 sm:text-base">{city.intro}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={filterHref} className="inline-flex min-h-11 items-center rounded-lg bg-[#F2D927] px-5 py-3 text-sm font-semibold text-[#1D1945]">Browse Properties</Link>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-lg border border-white/70 bg-[#1D1945]/60 px-5 py-3 text-sm font-semibold">Enquire on WhatsApp</a>
          </div>
        </header>
        <p className="mt-2 text-xs text-foreground/60">Illustrative city imagery.</p>
        <section className="mt-8 sm:mt-12" aria-labelledby="city-listings">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <h2 id="city-listings" className="font-serif text-2xl font-semibold sm:text-3xl">Latest Listings in {city.name}</h2>
            <Link href={filterHref} className="text-sm font-semibold text-brand-green-dark hover:underline">View all properties →</Link>
          </div>
          {properties.length ? (
            <ul className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
              {properties.map(p => <li key={p.id} className="min-w-0"><CompactPropertyCard property={p} /></li>)}
            </ul>
          ) : (
            <div className="rounded-xl border border-border-main bg-card p-6">
              <h3 className="font-serif text-xl font-semibold">{response.error ? "Listings temporarily unavailable" : "No properties currently listed"}</h3>
              <p className="mt-2 text-sm text-foreground/70">Share your requirements with our team to enquire about current options.</p>
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex text-sm font-semibold text-brand-green-dark">Contact RAON ESTATE →</a>
            </div>
          )}
        </section>
        {builders.length > 0 && <section className="mt-9" aria-labelledby="city-builders">
          <h2 id="city-builders" className="font-serif text-2xl font-semibold">Developers in the Latest Listings</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {builders.map(b => <Link key={b.id} href={`${filterHref}&builder=${encodeURIComponent(b.name)}`} className="flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border border-border-main bg-card p-3 text-center hover:border-[#087D23]">
              {publicImage(b.logo_url) && <span className="relative h-10 w-20"><Image src={publicImage(b.logo_url)!} alt="" fill unoptimized sizes="80px" className="object-contain" /></span>}
              <span className="break-words text-sm font-medium">{b.name}</span>
            </Link>)}
          </div>
        </section>}
        <section className="mt-10" aria-labelledby="city-areas">
          <h2 id="city-areas" className="font-serif text-2xl font-semibold sm:text-3xl">Localities to Explore in {city.name}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {city.areas.map(area => <article key={area.name} className="rounded-xl border border-border-main bg-card p-5">
              <h3 className="font-serif text-xl font-semibold">{area.name}</h3><p className="mt-2 text-sm leading-6 text-foreground/75">{area.text}</p>
            </article>)}
          </div>
        </section>
        <section className="mt-10" aria-labelledby="city-faq">
          <h2 id="city-faq" className="font-serif text-2xl font-semibold sm:text-3xl">Frequently Asked Questions</h2>
          <div className="mt-4 divide-y divide-border-main rounded-xl border border-border-main bg-card">
            {city.questions.map(faq => <details key={faq.question} className="p-4 sm:p-5"><summary className="cursor-pointer font-medium">{faq.question}</summary><p className="mt-3 text-sm leading-6 text-foreground/75">{faq.answer}</p></details>)}
          </div>
        </section>
        <section className="mt-10 rounded-2xl bg-[#1D1945] px-5 py-8 text-center text-white sm:px-10 sm:py-12">
          <h2 className="font-serif text-2xl font-semibold sm:text-3xl">Find Your Next Home in {city.name}</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-white/85">Share your requirements, shortlist projects and arrange a site visit with our team.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3"><a href={whatsapp} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[#087D23] px-5 py-3 text-sm font-semibold">WhatsApp RAON ESTATE</a><a href="tel:+916305370324" className="rounded-lg border border-white/65 px-5 py-3 text-sm font-semibold">Call +91 63053 70324</a></div>
        </section>
        <nav aria-label="Other city property guides" className="mt-6 flex flex-wrap gap-3">
          {Object.entries(cities).filter(([key]) => key !== cityKey).map(([key, other]) => <Link key={key} href={`/${key}`} className="rounded-lg border border-border-main bg-card px-4 py-3 text-sm font-semibold text-brand-green-dark">{other.name} property guide →</Link>)}
          <Link href="/properties" className="rounded-lg border border-border-main bg-card px-4 py-3 text-sm font-semibold">All properties →</Link>
        </nav>
      </div>
    </main>
  );
}
