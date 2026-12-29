import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";
const site = "https://www.raonestate.in";
const socialImage = `${site}/images/properties-background.png`;
const cities = ["Hyderabad", "Goa", "Bengaluru", "General"];
const pageSize = 9;
const columns = "id,title,slug,excerpt,cover_image,city,category,author,published_at,is_featured";
type Article = { id: string; title: string; slug: string; excerpt: string | null; cover_image: string | null; city: string; category: string; author: string; published_at: string; is_featured: boolean };
type Props = { searchParams: Promise<{ city?: string | string[]; q?: string | string[]; page?: string | string[] }> };
const cityLabel = (city: string) => city === "Bengaluru" ? "Bangalore" : city;
function normalizeCity(value: unknown) {
  if (typeof value !== "string") return "";
  switch (value.trim().toLowerCase()) {
    case "hyderabad": return "Hyderabad";
    case "goa": return "Goa";
    case "bangalore":
    case "bengaluru": return "Bengaluru";
    case "general": return "General";
    default: return "";
  }
}
function safeImage(value: string | null) {
  try { const url = new URL(value ?? ""); return url.protocol === "https:" && !url.username && !url.password ? url.href : null; } catch { return null; }
}
function href(city: string, q: string, page = 1) {
  const params = new URLSearchParams();
  if (city) params.set("city", city);
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  return `/blog${params.size ? `?${params}` : ""}`;
}
function readParams(params: Awaited<Props["searchParams"]>) {
  const city = normalizeCity(params.city);
  const q = typeof params.q === "string" ? params.q.trim().slice(0,100) : "";
  const rawPage = typeof params.page === "string" ? Number(params.page) : 1;
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? Math.min(rawPage,10000) : 1;
  return { city, q, page };
}

function isFiltered(params: Awaited<Props["searchParams"]>, city: string, q: string) {
  return Boolean(city || q || (params.city && !city) || Array.isArray(params.q));
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;
  const { city, q, page } = readParams(params);
  const label = q ? "Search Articles" : city && city !== "General" ? `${cityLabel(city)} Real Estate Insights` : city === "General" ? "Property Buying Guides" : "Real Estate Insights";
  const title = `${label}${page > 1 ? ` – Page ${page}` : ""} | RAON ESTATE`;
  const description = city && city !== "General"
    ? `Explore real estate articles, property buying guides and market insights for ${cityLabel(city)} from RAON ESTATE.`
    : "Explore property buying guides, market insights and investment opportunities across Hyderabad, Goa and Bangalore.";
  const url = `${site}${href(city,q,page)}`;
  const filtered = isFiltered(params, city, q);
  return {
    title: { absolute: title },
    description,
    ...(filtered ? { robots: { index: false, follow: true } } : { alternates: { canonical: url } }),
    openGraph: {
      type: "website", locale: "en_IN", title, description, url, siteName: "RAON ESTATE",
      images: [{ url: socialImage, alt: "RAON ESTATE — Property imagery" }],
    },
    twitter: { card: "summary_large_image", title, description, images: [socialImage] },
  };
}
function ArticleCard({ article, featured = false }: { article: Article; featured?: boolean }) {
  const src = safeImage(article.cover_image);
  return <article className={`group overflow-hidden rounded-2xl border border-border-main bg-white shadow-sm transition-shadow hover:shadow-lg ${featured ? "grid md:grid-cols-2" : "flex h-full flex-col"}`}>
    <Link href={`/blog/${encodeURIComponent(article.slug)}`} tabIndex={-1} aria-hidden="true" className={`relative block overflow-hidden bg-brand-navy ${featured ? "aspect-video md:aspect-auto md:min-h-80" : "aspect-[16/10]"}`}>
      {src ? <Image src={src} alt="" fill unoptimized sizes={featured ? "(max-width: 767px) 100vw, 50vw" : "(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"} className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-105" /> : <div className="flex h-full items-center justify-center p-6 text-center font-serif text-2xl text-white">RAON ESTATE Journal</div>}
    </Link>
    <div className={`flex min-w-0 flex-1 flex-col ${featured ? "justify-center p-6 sm:p-10" : "p-5"}`}>
      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-brand-green-dark">{cityLabel(article.city)} · {article.category}</p>
      <h2 className={`font-serif font-semibold leading-tight text-brand-navy [overflow-wrap:anywhere] ${featured ? "text-2xl sm:text-4xl" : "text-xl"}`}><Link href={`/blog/${encodeURIComponent(article.slug)}`} className="hover:text-brand-green-dark">{article.title}</Link></h2>
      {article.excerpt && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-foreground/70">{article.excerpt}</p>}
      <p className="mt-4 text-xs text-foreground/60">{article.author} · {new Date(article.published_at).toLocaleDateString("en-IN", {day:"numeric",month:"short",year:"numeric",timeZone:"Asia/Kolkata"})}</p>
      <Link href={`/blog/${encodeURIComponent(article.slug)}`} className="mt-auto inline-flex min-h-11 items-center pt-3 text-sm font-semibold text-brand-green-dark">Read Article →</Link>
    </div>
  </article>;
}
export default async function BlogPage({ searchParams }: Props) {
  const params = await searchParams;
  const { city, q, page } = readParams(params);
  const now = new Date().toISOString();
  let featured: Article | null = null;
  let failed = false;
  if (!city && !q) {
    const result = await supabase.from("blogs").select(columns).eq("status","published").lte("published_at",now).eq("is_featured",true).order("published_at",{ascending:false}).order("id").limit(1).maybeSingle();
    featured = result.data;
    failed = Boolean(result.error);
  }
  let query = supabase.from("blogs").select(columns,{count:"exact"}).eq("status","published").lte("published_at",now);
  if (city === "Bengaluru") query = query.in("city", ["Bengaluru", "Bangalore"]);
  else if (city) query = query.eq("city",city);
  if (q) query = query.ilike("title",`%${q.replace(/[\\%_]/g,"\\$&")}%`);
  if (featured) query = query.neq("id",featured.id);
  const {data,error,count,status} = await query.order("published_at",{ascending:false}).order("id").range((page-1)*pageSize,page*pageSize-1);
  failed = failed || Boolean(error);
  const articles: Article[] = data ?? [];
  const totalPages = Math.max(1,Math.ceil((count ?? 0)/pageSize));
  const filtered = isFiltered(params, city, q);
  // Valid archive pages self-canonicalise; nonexistent unfiltered pages are not indexable.
  if (!filtered && page > 1 && (status === 416 || (!failed && count !== null && page > totalPages))) notFound();
  const blogUrl = `${site}${href("", "", page)}`;
  const articleItems = [...(featured && page === 1 ? [featured] : []), ...articles]
    .filter(article => typeof article.slug === "string" && article.slug.trim())
    .map((article, i) => ({
      "@type": "ListItem", position: i + 1,
      name: article.title, url: `${site}/blog/${encodeURIComponent(article.slug)}`,
    }));
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList", "@id": `${blogUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${site}/` },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${site}/blog` },
          ...(page > 1 ? [{ "@type": "ListItem", position: 3, name: `Page ${page}`, item: blogUrl }] : []),
        ],
      },
      {
        "@type": "CollectionPage", "@id": `${blogUrl}#webpage`, url: blogUrl,
        name: page > 1 ? `Real Estate Insights – Page ${page}` : "Real Estate Insights", inLanguage: "en-IN",
        description: "Property buying guides and real estate insights across Hyderabad, Goa and Bangalore.",
        isPartOf: { "@id": `${site}/#website` },
        publisher: { "@id": `${site}/#organization` },
        breadcrumb: { "@id": `${blogUrl}#breadcrumb` },
        ...(articleItems.length ? { mainEntity: { "@id": `${blogUrl}#articles` } } : {}),
      },
      ...(articleItems.length ? [{
        "@type": "ItemList", "@id": `${blogUrl}#articles`,
        numberOfItems: articleItems.length, itemListElement: articleItems,
      }] : []),
    ],
  };
  return <main className="min-h-dvh bg-background text-foreground">
    {!filtered && !failed && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />}
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-8 sm:pt-12">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-foreground/60"><Link href="/">Home</Link> / {page > 1 ? <><Link href="/blog">Blog</Link> / <span aria-current="page">Page {page}</span></> : <span aria-current="page">Blog</span>}</nav>
      <header className="py-8 text-center sm:py-14">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-green-dark">The RAON ESTATE Journal</p>
        <h1 className="mt-4 font-serif text-4xl text-brand-navy sm:text-6xl">Real Estate Insights</h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-foreground/70 sm:text-base">Discover market trends, investment opportunities and expert property buying guides across Hyderabad, Goa and Bangalore.</p>
        <div className="mx-auto mt-6 h-1 w-16 rounded-full bg-brand-green-dark" />
      </header>
      <div className="mb-8 rounded-2xl border border-border-main bg-white p-4 sm:p-6">
        <form action="/blog" method="get" className="flex flex-col gap-2 sm:flex-row">
          {city && <input type="hidden" name="city" value={city} />}
          <input name="q" type="search" aria-label="Search article titles" defaultValue={q} maxLength={100} placeholder="Search article titles..." className="min-h-12 min-w-0 flex-1 rounded-lg border border-border-main px-4 text-base" />
          <button className="min-h-12 rounded-lg bg-brand-navy px-6 font-semibold text-white">Search</button>
          {q && <Link href={href(city,"")} className="inline-flex min-h-12 items-center justify-center px-3 text-sm text-brand-green-dark">Clear search</Link>}
        </form>
        <nav aria-label="Filter articles by city" className="mt-4 flex flex-wrap gap-2">
          {["",...cities].map(item => <Link key={item} href={href(item,q)} aria-current={city===item?"page":undefined} className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium ${city===item?"border-brand-green-dark bg-brand-green-dark text-white":"border-border-main text-brand-navy hover:border-brand-green-dark"}`}>{item?cityLabel(item):"All Articles"}</Link>)}
        </nav>
      </div>
      {failed ? <div role="alert" className="rounded-xl border border-border-main bg-white p-6">Articles are temporarily unavailable. Please try again later.</div> : <>
        {featured && page===1 && <section className="mb-10"><p className="mb-4 text-xs font-semibold uppercase tracking-widest text-brand-green-dark">Featured Article</p><ArticleCard article={featured} featured /></section>}
        <section aria-labelledby="latest-articles">
          <h2 id="latest-articles" className="mb-5 font-serif text-2xl text-brand-navy sm:text-3xl">{q?"Search Results":city?`${cityLabel(city)} Articles`:"Latest Articles"}</h2>
          {articles.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{articles.map(article=><ArticleCard key={article.id} article={article}/>)}</div> : <div className="rounded-xl border border-border-main bg-white p-8 text-center text-foreground/70">{featured && page===1?"More articles coming soon.":"No articles found."} <Link href="/blog" className="font-semibold text-brand-green-dark">Explore all articles</Link></div>}
          {(totalPages>1 || page>1) && <nav aria-label="Article pagination" className="mt-8 flex flex-wrap items-center justify-center gap-4 text-sm">
            {page>1 && <Link href={href(city,q,Math.min(page-1,totalPages))} className="rounded-lg border border-border-main px-4 py-3">Previous</Link>}
            <span>Page {page} of {totalPages}</span>
            {page<totalPages && <Link href={href(city,q,page+1)} className="rounded-lg border border-border-main px-4 py-3">Next</Link>}
          </nav>}
        </section>
      </>}
      <section className="mt-10 border-t border-border-main pt-6" aria-labelledby="blog-city-guides">
        <h2 id="blog-city-guides" className="font-serif text-2xl text-brand-navy sm:text-3xl">Explore Properties by City</h2>
        <nav aria-label="City property guides" className="mt-4 grid gap-3 sm:grid-cols-3">
          {[{ name: "Hyderabad", href: "/hyderabad" }, { name: "Goa", href: "/goa" }, { name: "Bangalore", href: "/bangalore" }].map(item => <Link key={item.href} href={item.href} className="rounded-xl border border-border-main bg-white px-4 py-4 text-sm font-semibold text-brand-green-dark hover:border-brand-green-dark">Properties in {item.name} →</Link>)}
        </nav>
      </section>
      <section className="mt-14 rounded-2xl bg-brand-navy px-5 py-10 text-center text-white sm:py-14">
        <h2 className="font-serif text-3xl">Find Your Dream Property</h2>
        <p className="mt-3 text-sm text-white/75">Connect with our team for personalised property assistance.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3"><Link href="/properties" className="rounded-lg bg-brand-yellow px-6 py-3 font-semibold text-brand-navy">Explore Properties</Link><Link href="/contact" className="rounded-lg border border-white/50 px-6 py-3 font-semibold">Contact Us</Link><a href="https://wa.me/916305370324?text=Hi%20RAON%20Estate%2C%20I%20would%20like%20help%20finding%20a%20property." target="_blank" rel="noopener noreferrer" className="rounded-lg border border-white/50 px-6 py-3 font-semibold">WhatsApp Us</a></div>
      </section>
    </div>
  </main>;
}
