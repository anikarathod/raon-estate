import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { builderRoutes, getPublicBuilders } from "@/lib/builderSeo";
import BlogContent from "@/components/BlogContent";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";
const site = "https://www.raonestate.in";
type Props = { params: Promise<{ slug: string }> };
type RelatedProperty = { id: string | number; title: string; slug: string; location_city: string; price_label: string | null; images: string[] | null; location_area: string | null; builder_id: string | number | null };
type RelatedArticle = { id: string; title: string; slug: string; cover_image: string | null; category: string; published_at: string };
function safeImage(value: unknown) {
  if (typeof value !== "string") return null;
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password ? url.href : null; } catch { return null; }
}
const cityLabel = (city: string) => city === "Bengaluru" ? "Bangalore" : city;
const cityGuides = [
  { name: "Hyderabad", href: "/hyderabad", aliases: ["hyderabad"], dbNames: ["Hyderabad"] },
  { name: "Goa", href: "/goa", aliases: ["goa"], dbNames: ["Goa"] },
  { name: "Bangalore", href: "/bangalore", aliases: ["bangalore", "bengaluru"], dbNames: ["Bangalore", "Bengaluru"] },
];
function cleanText(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}
function isoDate(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : undefined;
}
// Prefer editor-selected properties; automatically add only clear project/locality matches.
function normalizedPhrase(value: unknown) {
  return cleanText(value).normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
function containsPhrase(haystack: string, value: unknown, minimumWords = 1) {
  const phrase = normalizedPhrase(value);
  if (phrase.length < 3 || phrase.split(" ").length < minimumWords) return false;
  return (" " + haystack + " ").includes(" " + phrase + " ");
}
function uniqueProperties(rows: RelatedProperty[]) {
  const seen = new Set<string>();
  return rows.filter(row => {
    if (typeof row.slug !== "string" || !row.slug.trim() || seen.has(row.slug)) return false;
    seen.add(row.slug);
    return true;
  });
}
const propertyColumns = "id,title,slug,location_city,location_area,price_label,images,builder_id";
const getCityPropertyCandidates = unstable_cache(async (dbNames: string[]): Promise<RelatedProperty[]> => {
  const result: RelatedProperty[] = [];
  const batch = 500;
  for (let offset = 0; ; offset += batch) {
    const { data, error } = await supabase.from("properties").select(propertyColumns)
      .eq("listing_type", "buy").eq("status", "available").in("location_city", dbNames)
      .order("created_at", { ascending: false }).order("id", { ascending: false })
      .range(offset, offset + batch - 1);
    if (error) throw new Error(error.message);
    result.push(...(data ?? []));
    if (!data || data.length < batch) break;
  }
  return result;
}, ["raon-blog-city-property-candidates-v1"], { revalidate: 60, tags: ["raon-properties"] });

function suggestedProperties(rows: RelatedProperty[], headline: string, body: string, city: string) {
  return uniqueProperties(rows).map(row => {
    const area = normalizedPhrase(row.location_area);
    const isDistinctArea = area && ![normalizedPhrase(city), "bangalore", "bengaluru", "hyderabad", "goa", "unknown", "other", "na", "n a"].includes(area);
    const score = containsPhrase(headline, row.title, 2) ? 10
      : containsPhrase(body, row.title, 2) ? 8
      : isDistinctArea && containsPhrase(headline, row.location_area) ? 5
      : isDistinctArea && containsPhrase(body, row.location_area) ? 2 : 0;
    return { row, score };
  }).filter(item => item.score > 0).sort((a, b) => b.score - a.score).map(item => item.row);
}

function articleDescription(article: { seo_description?: unknown; excerpt?: unknown; title?: unknown; content?: unknown }) {
  const explicit = cleanText(article.seo_description) || cleanText(article.excerpt);
  if (explicit) return explicit;
  const text = cleanText(typeof article.content === "string" ? article.content.replace(/<[^>]*>/g, " ").replace(/^[#>*-]+\s*/gm, "") : "");
  if (text) {
    const short = text.slice(0, 160);
    return text.length > 160 ? (short.replace(/\s+\S*$/, "") || short) + "…" : short;
  }
  return `Read ${cleanText(article.title)} on the RAON ESTATE Journal.`;
}

const getArticle = cache(async (slug: string) => {
  const { data, error } = await supabase.from("blogs").select("*").eq("slug", slug).eq("status", "published").lte("published_at", new Date().toISOString()).maybeSingle();
  if (error) { console.error("Blog load failed:", error.message); throw new Error("Unable to load article"); }
  return data;
});
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = await getArticle((await params).slug);
  if (!article) return { title: "Article not found | RAON ESTATE", robots: { index: false, follow: false } };
  const baseTitle = cleanText(article.seo_title) || cleanText(article.title);
  const title = /raon\s*estate/i.test(baseTitle) ? baseTitle : `${baseTitle} | RAON ESTATE`;
  const description = articleDescription(article);
  const url = `${site}/blog/${encodeURIComponent(article.slug)}`;
  const image = safeImage(article.cover_image);
  const published = isoDate(article.published_at);
  const modified = isoDate(article.updated_at);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article", locale: "en_IN", title, description, url, siteName: "RAON ESTATE",
      ...(published ? { publishedTime: published } : {}),
      ...(modified ? { modifiedTime: modified } : {}),
      ...(cleanText(article.category) ? { section: cleanText(article.category) } : {}),
      ...(image ? { images: [{ url: image, alt: article.title }] } : {}),
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, ...(image ? { images: [image] } : {}) },
  };
}
function Cover({ src, alt, hero = false }: { src: unknown; alt: string; hero?: boolean }) {
  const image = safeImage(src);
  return <div className={`relative overflow-hidden rounded-xl bg-brand-navy ${hero ? "aspect-[16/10] sm:aspect-video" : "aspect-[4/3]"}`}>
    {image ? <Image src={image} alt={alt} fill unoptimized priority={hero} sizes={hero ? "(max-width: 1024px) 100vw, 1000px" : "(max-width: 640px) 100vw, 400px"} className={hero ? "object-cover" : "object-contain bg-white"}/> : <div className="flex h-full items-center justify-center p-4 text-center font-serif text-xl text-white">RAON ESTATE</div>}
  </div>;
}
export default async function ArticlePage({ params }: Props) {
  const article = await getArticle((await params).slug);
  if (!article) notFound();
  const url = `${site}/blog/${encodeURIComponent(article.slug)}`;
  const content = String(article.content ?? "");
  const minutes = Math.max(1, Math.ceil(content.trim().split(/\s+/).filter(Boolean).length / 200));
  const guide = cityGuides.find(item => item.aliases.includes(cleanText(article.city).toLowerCase()));
  const articleGuides = guide ? [guide] : cityGuides;
  const now = new Date().toISOString();
  const ids = [...new Set<string>((Array.isArray(article.related_property_ids) ? article.related_property_ids : [])
    .filter((id: unknown) => typeof id === "string" || (typeof id === "number" && Number.isSafeInteger(id)))
    .map((id: string | number) => String(id).trim()).filter(Boolean))].slice(0, 12);

  let relatedQuery = supabase.from("blogs").select("id,title,slug,cover_image,category,published_at")
    .eq("status", "published").lte("published_at", now).neq("id", article.id);
  relatedQuery = guide ? relatedQuery.in("city", guide.dbNames) : relatedQuery.eq("city", article.city);
  const [propertyResult, articleResult, candidates, builderList] = await Promise.all([
    ids.length ? supabase.from("properties").select(propertyColumns).in("id", ids)
      .eq("listing_type", "buy").eq("status", "available").limit(12) : Promise.resolve({ data: [], error: null }),
    relatedQuery.order("published_at", { ascending: false }).order("id").limit(12),
    guide ? getCityPropertyCandidates(guide.dbNames).catch(error => {
      console.error("Blog property matches:", error instanceof Error ? error.message : "Query failed");
      return [] as RelatedProperty[];
    }) : Promise.resolve([] as RelatedProperty[]),
    getPublicBuilders().then(builderRoutes).catch(error => {
      console.error("Blog builder links:", error instanceof Error ? error.message : "Query failed");
      return [];
    }),
  ]);
  if (propertyResult.error) console.error("Related properties:", propertyResult.error.message);
  if (articleResult.error) console.error("Related articles:", articleResult.error.message);

  const manual: RelatedProperty[] = [...(propertyResult.data ?? [])].sort((a, b) => ids.indexOf(String(a.id)) - ids.indexOf(String(b.id)));
  const headline = normalizedPhrase([article.title, article.excerpt, ...(Array.isArray(article.tags) ? article.tags : [])].map(cleanText).join(" "));
  const body = normalizedPhrase(content);
  const automatic = suggestedProperties(candidates, headline, body, guide?.name || "");
  const properties = uniqueProperties([...manual, ...automatic]).slice(0, Math.max(6, manual.length));

  const related: RelatedArticle[] = [...(articleResult.data ?? [])]
    .filter(post => typeof post.slug === "string" && post.slug.trim())
    .sort((a, b) => Number(b.category === article.category) - Number(a.category === article.category))
    .slice(0, 3);
  const mentionedBuilderIds = new Set(properties.map(p => p.builder_id == null ? "" : String(p.builder_id)));
  // Only link an active builder name from the established builder-route mapping.
  const builders = builderList.filter(builder => mentionedBuilderIds.has(builder.id)).slice(0, 6);
  const gallery = [...new Set<string>((Array.isArray(article.images) ? article.images : []).map(safeImage).filter((value: string | null): value is string => Boolean(value)))].filter(src => src !== safeImage(article.cover_image));
  const share = [ { name: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(`${article.title}\n${url}`)}` }, { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` }, { name: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}` } ];
  const byline = cleanText(article.author) || "RAON ESTATE";
  const brandAuthor = /^raon\s*estate$/i.test(byline);
  const image = safeImage(article.cover_image);
  const published = isoDate(article.published_at);
  const modified = isoDate(article.updated_at) || published;
  const pageId = `${url}#webpage`;
  const breadcrumbId = `${url}#breadcrumb`;
  const articleId = `${url}#article`;
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList", "@id": breadcrumbId,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${site}/` },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${site}/blog` },
          { "@type": "ListItem", position: 3, name: article.title, item: url },
        ],
      },
      {
        "@type": "WebPage", "@id": pageId, url, name: article.title, inLanguage: "en-IN",
        breadcrumb: { "@id": breadcrumbId },
        mainEntity: { "@id": articleId },
        isPartOf: { "@id": `${site}/#website` },
      },
      {
        "@type": "BlogPosting", "@id": articleId,
        url,
        headline: article.title,
        description: articleDescription(article),
        mainEntityOfPage: { "@id": pageId },
        ...(published ? { datePublished: published } : {}),
        ...(modified ? { dateModified: modified } : {}),
        author: brandAuthor
          ? { "@type": "Organization", "@id": `${site}/#organization`, name: byline, url: `${site}/` }
          : { "@type": "Person", name: byline },
        publisher: { "@type": "Organization", "@id": `${site}/#organization`, name: "RAON ESTATE", url: `${site}/`, logo: { "@type": "ImageObject", url: `${site}/raon-logo.webp` } },
        ...((image || gallery.length) ? { image: [...(image ? [image] : []), ...gallery] } : {}),
        ...(cleanText(article.category) ? { articleSection: cleanText(article.category) } : {}),
        inLanguage: "en-IN",
      },
    ],
  };
  return <main className="min-h-dvh bg-background text-foreground">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-8 sm:pt-12">
      <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap gap-2 text-sm text-foreground/60"><Link href="/">Home</Link><span>/</span><Link href="/blog">Blog</Link><span>/</span><span aria-current="page" className="break-words">{article.title}</span></nav>
      <article className="min-w-0">
        <header className="mx-auto mb-8 max-w-4xl text-center">
          <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-brand-green-dark">{cityLabel(article.city)} · {article.category}</p>
          <h1 className="font-serif text-3xl font-semibold leading-tight text-brand-navy [overflow-wrap:anywhere] sm:text-5xl">{article.title}</h1>
          {article.excerpt && <p className="mx-auto mt-5 max-w-3xl text-base leading-relaxed text-foreground/70 sm:text-lg">{article.excerpt}</p>}
          <p className="mt-5 text-sm text-foreground/60">{byline} · <time dateTime={article.published_at}>{new Date(article.published_at).toLocaleDateString("en-IN", {day:"numeric",month:"long",year:"numeric",timeZone:"Asia/Kolkata"})}</time> · {minutes} min read</p>
        </header>
        <Cover src={article.cover_image} alt={article.title} hero />
        <div className="mx-auto mt-8 max-w-3xl rounded-2xl border border-border-main bg-white p-5 sm:p-10">
          <BlogContent content={content}/>
          {Array.isArray(article.tags) && article.tags.length > 0 && <div className="mt-8 flex flex-wrap gap-2 border-t border-border-main pt-5">{article.tags.map((tag: string, i: number) => <span key={`${tag}-${i}`} className="rounded-full bg-background px-3 py-1 text-xs">{tag}</span>)}</div>}
          <div className="mt-8 border-t border-border-main pt-5"><h2 className="mb-3 font-semibold text-brand-navy">Share this article</h2><div className="flex flex-wrap gap-2">{share.map(item => <a key={item.name} href={item.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-lg border border-border-main px-4 text-sm font-semibold text-brand-green-dark">{item.name}</a>)}</div></div>
        </div>
        {gallery.length > 0 && <section className="mt-12"><h2 className="mb-5 font-serif text-2xl text-brand-navy">Image Gallery</h2><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{gallery.map((src,i) => <a key={src} href={src} target="_blank" rel="noopener noreferrer"><Cover src={src} alt={`${article.title} — image ${i+1}`}/></a>)}</div></section>}
      </article>
      {properties.length > 0 && <section className="mt-12"><h2 className="mb-5 font-serif text-3xl text-brand-navy">Related Properties</h2><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{properties.map(p => <Link key={p.id} href={`/properties/${encodeURIComponent(p.slug)}`} className="rounded-xl border border-border-main bg-white p-3"><Cover src={p.images?.[0]} alt={p.title}/><div className="p-3"><h3 className="font-serif text-xl text-brand-navy">{p.title}</h3><p className="mt-2 text-sm text-foreground/60">{cityLabel(p.location_city)}</p><p className="mt-2 font-semibold text-brand-green-dark">{p.price_label || "Price on request"}</p><p className="mt-3 text-sm font-semibold">View Property &amp; Request a Visit →</p></div></Link>)}</div></section>}
      {builders.length > 0 && <section className="mt-10 border-t border-border-main pt-6" aria-labelledby="article-builders"><h2 id="article-builders" className="font-serif text-2xl text-brand-navy">Explore Related Builders</h2><div className="mt-4 flex flex-wrap gap-3">{builders.map(builder => <Link key={builder.id} href={builder.href} className="rounded-xl border border-border-main bg-white px-4 py-3 text-sm font-semibold text-brand-green-dark hover:border-brand-green-dark">{builder.name} projects →</Link>)}</div></section>}
      {related.length > 0 && <section className="mt-12"><h2 className="mb-5 font-serif text-3xl text-brand-navy">Related Articles</h2><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{related.map(post => <Link key={post.id} href={`/blog/${encodeURIComponent(post.slug)}`} className="rounded-xl border border-border-main bg-white p-3"><Cover src={post.cover_image} alt={post.title}/><div className="p-3"><p className="text-xs uppercase text-brand-green-dark">{post.category}</p><h3 className="mt-2 font-serif text-xl text-brand-navy">{post.title}</h3><p className="mt-3 text-sm font-semibold text-brand-green-dark">Read Article →</p></div></Link>)}</div></section>}
      <section className="mt-10 border-t border-border-main pt-6" aria-labelledby="article-city-guides">
        <h2 id="article-city-guides" className="font-serif text-2xl text-brand-navy">Explore Property Options</h2>
        <nav aria-label="Relevant city property guides" className="mt-4 grid gap-3 sm:grid-cols-3">
          {articleGuides.map(item => <Link key={item.href} href={item.href} className="rounded-xl border border-border-main bg-white px-4 py-4 text-sm font-semibold text-brand-green-dark hover:border-brand-green-dark">Properties in {item.name} →</Link>)}
        </nav>
      </section>
      <section className="mt-12 rounded-2xl bg-brand-navy p-6 text-center text-white sm:p-12"><h2 className="font-serif text-3xl">Find Your Dream Property</h2><p className="mt-3 text-white/80">Connect with RAON ESTATE for personalised property assistance.</p><div className="mt-6 flex flex-wrap justify-center gap-3"><Link href="/properties" className="rounded-lg bg-brand-yellow px-5 py-3 font-semibold text-brand-navy">Explore Properties</Link><a href={`https://wa.me/916305370324?text=${encodeURIComponent(`Hi Raon Estate, I read your article: ${article.title}. I would like more information.`)}`} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-white/50 px-5 py-3 font-semibold">WhatsApp Us</a><Link href="/contact" className="rounded-lg border border-white/50 px-5 py-3 font-semibold">Contact Our Team</Link></div></section>
      <Link href="/blog" className="mt-8 inline-flex min-h-11 items-center font-semibold text-brand-green-dark">← Back to all articles</Link>
    </div>
  </main>;
}
