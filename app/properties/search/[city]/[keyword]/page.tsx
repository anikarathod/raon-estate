import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import CompactPropertyCard from "@/components/CompactPropertyCard";
import { getPublicInventory } from "@/lib/publicPropertyInventory";
import { buildPropertyHref, EMPTY_FILTERS } from "@/lib/propertyDiscoveryFilters";
import { KEYWORD_SITE_URL, KEYWORD_CITIES, KEYWORD_TOPICS, MIN_KEYWORD_LISTINGS, keywordCity, keywordHref, getKeywordListings, getKeywordCollections } from "@/lib/propertyKeywordSeo";

export const revalidate = 60;
export const dynamicParams = true;

type Props = { params: Promise<{ city: string; keyword: string }> };

const loadPage = cache(async (cityValue: string, keyword: string) => {
  const city = keywordCity(cityValue);
  const topic = KEYWORD_TOPICS.find(item => item.slug === keyword);
  if (!city || !topic) notFound();
  const cityInfo = KEYWORD_CITIES[city];
  const inventory = await getPublicInventory(cityInfo.db);
  const listings = getKeywordListings(inventory, city, topic);
  if (listings.length < MIN_KEYWORD_LISTINGS) notFound();
  const related = getKeywordCollections(inventory).filter(item => item.city === city && item.slug !== topic.slug);
  return { city, cityInfo, topic, listings, related };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city: value, keyword } = await params;
  const { city, cityInfo, topic } = await loadPage(value, keyword);
  const title = `${topic.label} in ${cityInfo.name} | RAON Estate`;
  const description = `Explore ${topic.label.toLowerCase()} in ${cityInfo.name} with RAON Estate. Compare listed properties, project details and advertised prices, and arrange a site visit.`;
  const url = KEYWORD_SITE_URL + keywordHref(city, topic.slug);
  return {
    title: { absolute: title }, description, alternates: { canonical: url },
    openGraph: { type: "website", locale: "en_IN", siteName: "RAON Estate", title, description, url },
    twitter: { card: "summary", title, description },
  };
}

export default async function Page({ params }: Props) {
  const { city: value, keyword } = await params;
  const { city, cityInfo, topic, listings, related } = await loadPage(value, keyword);
  const heading = `${topic.label} in ${cityInfo.name}`;
  const canonical = KEYWORD_SITE_URL + keywordHref(city, topic.slug);
  const filteredHref = buildPropertyHref(cityInfo.db, "", { ...EMPTY_FILTERS, ...topic.filters });
  const whatsapp = "https://wa.me/916305370324?text=" + encodeURIComponent(`Hi RAON Estate, I am interested in ${heading.toLowerCase()}. Please share available options.`);
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "BreadcrumbList", "@id": canonical + "#breadcrumb", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: KEYWORD_SITE_URL + "/" },
        { "@type": "ListItem", position: 2, name: cityInfo.name, item: KEYWORD_SITE_URL + "/" + city },
        { "@type": "ListItem", position: 3, name: topic.label, item: canonical },
      ] },
      { "@type": "CollectionPage", "@id": canonical + "#webpage", name: heading, url: canonical, inLanguage: "en-IN", breadcrumb: { "@id": canonical + "#breadcrumb" }, mainEntity: { "@id": canonical + "#listings" } },
      { "@type": "ItemList", "@id": canonical + "#listings", numberOfItems: listings.length, itemListElement: listings.map((p, i) => ({
        "@type": "ListItem", position: i + 1, name: p.title, url: KEYWORD_SITE_URL + "/properties/" + encodeURIComponent(p.slug),
      })) },
    ],
  };
  return (
    <main className="min-h-dvh bg-background px-3 pb-24 pt-5 text-foreground sm:px-8 sm:pt-9">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-7xl">
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-sm text-foreground/65">
          <Link href="/">Home</Link><span aria-hidden="true">/</span>
          <Link href={`/${city}`} className="hover:underline">{cityInfo.name}</Link><span aria-hidden="true">/</span>
          <span aria-current="page">{topic.label}</span>
        </nav>
        <header className="rounded-2xl border border-border-main bg-card p-5 sm:p-10">
          <h1 className="font-serif text-3xl font-semibold leading-tight text-brand-navy sm:text-5xl">{heading}</h1>
          <p className="mt-3 text-sm text-foreground/75 sm:text-base">Compare {listings.length} matching property listings currently marked available with RAON Estate. {topic.guidance}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[#087D23] px-5 py-3 text-sm font-semibold text-white">Enquire on WhatsApp</a>
            <Link href={filteredHref} className="rounded-lg border border-border-main px-5 py-3 text-sm font-semibold text-brand-green-dark">Refine Your Search →</Link>
          </div>
        </header>
        <section className="mt-8" aria-labelledby="matching-listings">
          <h2 id="matching-listings" className="mb-4 font-serif text-2xl font-semibold sm:text-3xl">Matching Properties</h2>
          <ul className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
            {listings.map((property, index) => <li key={property.id} className="min-w-0"><CompactPropertyCard property={property} priorityImage={index === 0} /></li>)}
          </ul>
          <p className="mt-4 text-xs text-foreground/70">Prices, specifications and availability are subject to confirmation.</p>
        </section>
        {related.length > 0 && <section className="mt-10" aria-labelledby="related-searches">
          <h2 id="related-searches" className="font-serif text-2xl font-semibold">More property searches in {cityInfo.name}</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {related.map(item => <li key={item.href}><Link prefetch={false} href={item.href} className="block rounded-lg border border-border-main bg-card px-4 py-3 text-sm font-semibold text-brand-green-dark hover:underline">{item.label} ({item.count}) →</Link></li>)}
          </ul>
        </section>}
        <section className="mt-10 rounded-2xl bg-[#1D1945] px-5 py-8 text-center text-white sm:p-10">
          <h2 className="font-serif text-2xl font-semibold sm:text-3xl">Arrange Your Property Site Visit</h2>
          <p className="mt-3 text-sm text-white/85">Share your preferred project and visit date with our team.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[#087D23] px-5 py-3 text-sm font-semibold">Enquire on WhatsApp</a>
            <Link href="/contact" className="rounded-lg border border-white/65 px-5 py-3 text-sm font-semibold">Contact Us</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
