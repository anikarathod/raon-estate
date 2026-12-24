import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { unstable_cache } from "next/cache";
import BuildersCTA from "@/components/BuildersCTA";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

// ========================================
// BUILDERS DIRECTORY SEO
// ========================================

const SITE_URL = "https://www.raonestate.in";

const BUILDERS_URL = `${SITE_URL}/builders`;
const SOCIAL_IMAGE = `${SITE_URL}/images/properties-background.png`;

const SEO_TITLE =
  "Real Estate Builders & Developers in Hyderabad, Goa & Bangalore | RAON Estate";

const SEO_DESCRIPTION =
  "Explore RAON Estate's network of real estate builders and developers in Hyderabad, Goa and Bangalore. Discover their available projects and properties for sale.";

function hasBuilderSearch(value: string | string[] | undefined): boolean {
  return Array.isArray(value)
    ? value.some(item => item.trim().length > 0)
    : typeof value === "string" && value.trim().length > 0;
}

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const params = await searchParams;

  const hasSearch = hasBuilderSearch(params.search);

  return {
    title: { absolute: SEO_TITLE },
    description: SEO_DESCRIPTION,
    ...(hasSearch
      ? { robots: { index: false, follow: true } }
      : { alternates: { canonical: BUILDERS_URL } }),
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: "RAON Estate",
      title: SEO_TITLE,
      description: SEO_DESCRIPTION,
      ...(hasSearch ? {} : { url: BUILDERS_URL }),
      images: [{ url: SOCIAL_IMAGE, alt: "RAON ESTATE — Property imagery" }],
    },
    twitter: {
      card: "summary_large_image",
      title: SEO_TITLE,
      description: SEO_DESCRIPTION,
      images: [SOCIAL_IMAGE],
    },
  };
}

const breadcrumbSchema = {
  "@type": "BreadcrumbList",
  "@id": `${BUILDERS_URL}#breadcrumb`,
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: `${SITE_URL}/`,
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Our Builders",
      item: BUILDERS_URL,
    },
  ],
};

const directorySchema = {
  "@context": "https://schema.org",
  "@graph": [
    breadcrumbSchema,
    {
      "@type": "CollectionPage",
      "@id": `${BUILDERS_URL}#webpage`,
      url: BUILDERS_URL,
      name: SEO_TITLE,
      description: SEO_DESCRIPTION,
      inLanguage: "en-IN",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      publisher: { "@id": `${SITE_URL}/#organization` },
      breadcrumb: { "@id": `${BUILDERS_URL}#breadcrumb` },
    },
  ],
};

type Builder = {
  id: string;
  name: string;
  logo_url: string | null;
  logo_scale: number | null;
};

type PageProps = {
  searchParams: Promise<{
    search?: string | string[];
  }>;
};

function safeLogo(value: string | null) {
  if (!value) return null;

  try {
    const url = new URL(value);

    return url.protocol === "https:" &&
      !url.username &&
      !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

// Cache public data only. Failed queries are not stored as empty directories.
const getBuilders = unstable_cache(async (): Promise<Builder[]> => {
  const { data, error } = await supabase.from("builders")
    .select("id,name,logo_url,logo_scale")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map(builder => ({ ...builder, id: String(builder.id) }));
}, ["raon-builders-directory-v2"], {
  revalidate: 60,
  tags: ["raon-builders"],
});

// Count all available sale listings in batches instead of querying per builder.
const getProjectCounts = unstable_cache(async () => {
  const counts = new Map<string, number>();
  const pageSize = 500;
  let offset = 0;
  let total: number | null = null;

  while (true) {
    const { data, error, count } = await supabase.from("properties")
      .select("builder_id", { count: "exact" })
      .eq("listing_type", "buy")
      .eq("status", "available")
      .not("builder_id", "is", null)
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) throw new Error(error.message);
    const rows = data ?? [];
    if (count !== null) total = count;
    for (const row of rows) {
      if (row.builder_id == null) continue;
      const id = String(row.builder_id);
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    offset += rows.length;
    if (!rows.length || (total !== null && offset >= total)) break;
  }

  return Array.from(counts.entries());
}, ["raon-builder-project-counts-v2"], {
  revalidate: 60,
  tags: ["raon-properties", "raon-builders"],
});

export default async function BuildersPage({
  searchParams,
}: PageProps) {
  const params = await searchParams;

  const search =
    typeof params.search === "string"
      ? params.search.trim().slice(0, 100)
      : "";

  // Load the independent public queries concurrently.
  const [builderResult, countsResult] = await Promise.allSettled([
    getBuilders(),
    getProjectCounts(),
  ]);

  const error = builderResult.status === "rejected";
  const builders = builderResult.status === "fulfilled" ? builderResult.value : [];
  if (builderResult.status === "rejected") {
    console.error("Error fetching builders:", builderResult.reason);
  }
  if (countsResult.status === "rejected") {
    console.error("Error fetching project counts:", countsResult.reason);
  }

  const filteredBuilders = builders.filter(builder =>
    builder.name.toLowerCase().includes(search.toLowerCase())
  );

  const projectCounts = new Map<string, number | null>(
    countsResult.status === "fulfilled" ? countsResult.value : []
  );
  for (const builder of filteredBuilders) {
    if (!projectCounts.has(builder.id)) {
      projectCounts.set(builder.id, countsResult.status === "fulfilled" ? 0 : null);
    }
  }

  return (
    <main className="min-h-dvh bg-background px-4 pb-16 pt-6 font-sans text-[#1D1945] sm:px-8 sm:pb-24 sm:pt-10 lg:px-12">
      {!error && !hasBuilderSearch(params.search) && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(directorySchema).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <div className="mx-auto max-w-7xl">

        {/* BREADCRUMB */}

        <nav
          aria-label="Breadcrumb"
          className="mb-8 flex items-center gap-3 text-sm text-[#687085]"
        >
          <Link
            href="/"
            className="transition-colors hover:text-[#087D23]"
          >
            Home
          </Link>

          <span>/</span>

          <span
            aria-current="page"
            className="font-medium text-[#1D1945]"
          >
            Our Builders
          </span>
        </nav>

        {/* PAGE HEADER */}

        <header className="mb-8 text-center sm:mb-12">
          <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.25em] text-[#087D23] sm:text-xs">
            Our Developer Network
          </p>

          <h1 className="mb-5 font-serif text-3xl font-bold leading-tight sm:text-5xl lg:text-6xl">
            Builders & Developers
          </h1>

          <div className="mx-auto mb-6 flex h-1 w-24 overflow-hidden rounded-full">
            <span className="w-1/4 bg-[#FF0808]" />
            <span className="w-2/4 bg-[#12B51C]" />
            <span className="w-1/4 bg-[#F2D927]" />
          </div>

          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[#687085] sm:text-base">
            Discover exceptional properties from
            our network of real estate developers
            across Hyderabad, Goa and Bangalore.
          </p>
        </header>

        {/* SEARCH BAR */}

        {!error && builders.length > 0 && (
          <div className="mb-8">
            <form
              action="/builders"
              method="GET"
              role="search"
              className="mx-auto flex max-w-xl flex-wrap gap-2 rounded-xl border border-border-main bg-white p-2 shadow-sm"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3 px-3">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  className="shrink-0 text-[#687085]"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-4-4" />
                </svg>

                <input
                  type="search"
                  name="search"
                  aria-label="Search builders"
                  placeholder="Search builder name..."
                  defaultValue={search}
                  maxLength={100}
                  className="min-h-11 w-full min-w-0 bg-transparent text-base outline-none"
                />
              </div>

              <button
                type="submit"
                className="min-h-11 rounded-lg bg-[#1D1945] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#087D23]"
              >
                Search
              </button>
            </form>

            {search && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-sm text-[#687085]">
                <Link
                  href="/builders"
                  className="font-semibold text-[#087D23] underline underline-offset-4"
                >
                  Clear Search
                </Link>
              </div>
            )}
          </div>
        )}

        {/* ERROR STATE */}

        {error ? (
          <div className="rounded-2xl border border-border-main bg-white p-8 text-center sm:p-12">
            <h2 className="mb-4 font-serif text-2xl">
              Unable to Load Builders
            </h2>

            <p className="mb-6 text-sm text-[#687085]">
              Please refresh the page or contact
              our team for assistance.
            </p>

            <Link
              href="/contact"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#087D23] px-6 py-3 text-sm font-semibold text-white"
            >
              Contact Us
            </Link>
          </div>

        ) : builders.length === 0 ? (

          /* EMPTY STATE */

          <div className="rounded-2xl border border-border-main bg-white p-8 text-center sm:p-12">
            <h2 className="mb-4 font-serif text-2xl">
              More Developers Coming Soon
            </h2>

            <p className="mb-6 text-sm text-[#687085]">
              Explore our available properties while
              we expand our developer network.
            </p>

            <Link
              href="/properties"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#087D23] px-6 py-3 text-sm font-semibold text-white"
            >
              Explore Properties
            </Link>
          </div>

        ) : filteredBuilders.length === 0 ? (

          /* NO SEARCH RESULTS */

          <div className="rounded-2xl border border-border-main bg-white p-8 text-center">
            <h2 className="mb-3 font-serif text-2xl">
              No Matching Builders
            </h2>

            <p className="mb-5 text-sm text-[#687085]">
              Try searching for another developer.
            </p>

            <Link
              href="/builders"
              className="inline-flex min-h-11 items-center rounded-lg bg-[#1D1945] px-6 text-sm font-semibold text-white"
            >
              View All Builders
            </Link>
          </div>

        ) : (

          /* BUILDERS GRID */

          <div className="grid min-w-0 grid-cols-2 items-stretch gap-2.5 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">

            {filteredBuilders.map((builder) => {
              const logo = safeLogo(
                builder.logo_url
              );

              const scale = builder.logo_scale ?? 100;

              const size = `${
                (Number.isFinite(scale)
                  ? Math.max(50, Math.min(200, scale))
                  : 100) / 2
              }%`;

              const count =
                projectCounts.get(builder.id) ??
                null;

              return (
                <Link
                  key={builder.id}
                  href={`/properties?builder=${encodeURIComponent(
                    builder.name
                  )}`}
                  className="group relative flex h-full min-w-0 flex-col items-center overflow-hidden rounded-xl border border-border-main bg-white p-2.5 text-center shadow-sm transition-all duration-300 motion-safe:hover:-translate-y-1 hover:border-[#087D23] hover:shadow-xl focus-visible:outline-2 focus-visible:outline-[#087D23] sm:min-h-[300px] sm:rounded-2xl sm:p-6"
                >

                  {/* TOP ACCENT */}

                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-0.5 origin-center scale-x-0 bg-[#087D23] transition-transform group-hover:scale-x-100"
                  />

                  {/* ORIGINAL BUILDER LOGO */}

                  <div className="relative mb-2 flex h-[76px] w-full max-w-[216px] shrink-0 items-center justify-center rounded-xl bg-white sm:mb-6 sm:h-[120px]">

                    {logo ? (
                      <div
                        className="relative motion-safe:transition-transform motion-safe:group-hover:scale-105"
                        style={{
                          width: size,
                          height: size,
                        }}
                      >
                        <Image
                          src={logo}
                          alt=""
                          fill
                          unoptimized
                          draggable={false}
                          sizes="(max-width: 640px) 45vw, 216px"
                          className="object-contain"
                          style={{
                            filter: "none",
                            opacity: 1,
                          }}
                        />
                      </div>
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F7F4ED] font-serif text-2xl font-bold text-[#1D1945] sm:h-16 sm:w-16 sm:text-3xl">
                        {builder.name
                          .charAt(0)
                          .toUpperCase()}
                      </div>
                    )}

                  </div>

                  {/* BUILDER NAME */}

                  <h2 className="flex min-h-9 w-full items-center justify-center font-serif text-[13px] font-semibold leading-[1.25] [overflow-wrap:anywhere] transition-colors group-hover:text-[#087D23] sm:min-h-12 sm:text-xl sm:leading-snug">
                    {builder.name}
                  </h2>

                  {/* PROJECT COUNT */}

                  <div className="mb-2 mt-2 min-w-0 max-w-full sm:mb-0 sm:mt-3">
                    {count === null ? (
                      <span className="text-xs text-[#687085]">
                        Explore listings
                      </span>
                    ) : count > 0 ? (
                      <span className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-1 rounded-full bg-[#E3F6E7] px-2 py-1 text-[11px] font-semibold leading-tight text-[#087D23] sm:px-3 sm:text-xs">
                        {count}{" "}
                        <span className="sm:hidden">{count === 1 ? "Project" : "Projects"}</span>
                        <span className="hidden sm:inline">{count === 1 ? "Available Project" : "Available Projects"}</span>
                      </span>
                    ) : (
                      <span className="text-[11px] text-[#687085]">
                        No available projects
                      </span>
                    )}
                  </div>

                  {/* DIVIDER */}

                  <div className="my-4 hidden h-px w-10 bg-[#087D23]/30 transition-all group-hover:w-16 sm:block" />

                  {/* VIEW PROJECTS */}

                  <span className="mt-auto flex min-h-11 w-full min-w-0 items-center justify-center gap-1 rounded-lg bg-[#F7F4ED] px-1.5 py-2 text-[11px] font-semibold leading-tight text-[#1D1945] transition-colors group-hover:bg-[#087D23] group-hover:text-white sm:min-h-11 sm:gap-2 sm:px-2 sm:text-sm sm:leading-normal">
                    View Projects

                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      className="shrink-0 transition-transform group-hover:translate-x-1"
                    >
                      <path d="M5 12h14" />
                      <path d="m12 5 7 7-7 7" />
                    </svg>
                  </span>

                </Link>
              );
            })}

          </div>
        )}

        {/* CONTACT SECTION */}

        <BuildersCTA />

        {/* BACK TO HOME */}

        <div className="mt-8 text-center">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 text-sm text-[#687085] transition-colors hover:text-[#087D23]"
          >
            ← Back to Home
          </Link>
        </div>

      </div>
    </main>
  );
}
