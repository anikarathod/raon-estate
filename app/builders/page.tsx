
import type { Metadata } from "next";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Our Builders & Developers | RAON ESTATE",
  description:
    "Explore our network of real estate builders and developers across Goa, Hyderabad and Bangalore.",
};

type Builder = {
  id: string;
  name: string;
};

export default async function BuildersPage() {

  // Fetch all active builders from Supabase

  const { data, error } = await supabase
    .from("builders")
    .select("id, name")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  const builders: Builder[] = data ?? [];

  if (error) {
    console.error("Error fetching builders:", error.message);
  }

  return (
    <main className="min-h-screen bg-background px-5 pb-24 pt-10 font-sans text-foreground sm:px-8 lg:px-12">

      <div className="mx-auto max-w-7xl">

        {/* BREADCRUMB */}

        <nav
          aria-label="Breadcrumb"
          className="mb-10 flex items-center gap-3 text-sm text-muted"
        >
          <Link
            href="/"
            className="transition-colors hover:text-champagne"
          >
            Home
          </Link>

          <span>/</span>

          <span className="text-foreground">
            Our Builders
          </span>
        </nav>

        {/* PAGE HEADER */}

        <header className="mb-14 text-center sm:mb-16">

          <p className="mb-4 text-xs font-medium uppercase tracking-[0.3em] text-champagne sm:text-sm">
            Our Developer Network
          </p>

          <h1 className="mb-6 font-serif text-4xl leading-tight sm:text-5xl lg:text-6xl">
            Builders & Developers
          </h1>

          <div className="mx-auto mb-6 h-px w-16 bg-champagne" />

          <p className="mx-auto max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
            Discover exceptional properties from our network
            of real estate developers across Goa, Hyderabad
            and Bangalore.
          </p>

          {!error && (
            <div className="mt-7 inline-flex items-center gap-2 rounded-full border border-champagne/30 bg-champagne/10 px-5 py-2.5 text-sm text-champagne">
              {builders.length} Developers
            </div>
          )}

        </header>

        {/* ERROR STATE */}

        {error ? (

          <div className="rounded-2xl border border-border-main bg-card p-12 text-center">

            <h2 className="mb-4 font-serif text-2xl">
              Unable to Load Builders
            </h2>

            <p className="mb-6 text-muted">
              Please refresh the page or contact our team
              for assistance.
            </p>

            <Link
              href="/contact"
              className="inline-flex rounded-lg bg-champagne px-6 py-3 text-sm font-semibold text-charcoal"
            >
              Contact Us
            </Link>

          </div>

        ) : builders.length === 0 ? (

          /* EMPTY STATE */

          <div className="rounded-2xl border border-border-main bg-card p-12 text-center">

            <h2 className="mb-4 font-serif text-2xl">
              More Developers Coming Soon
            </h2>

            <p className="mb-6 text-muted">
              Explore our available properties while we
              expand our developer network.
            </p>

            <Link
              href="/properties"
              className="inline-flex rounded-lg bg-champagne px-6 py-3 text-sm font-semibold text-charcoal"
            >
              Explore Properties
            </Link>

          </div>

        ) : (

          /* BUILDERS GRID */

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

            {builders.map((builder) => (

              <Link
                key={builder.id}
                href={`/properties?builder=${encodeURIComponent(builder.name)}`}
                className="group flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-border-main bg-card p-7 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-champagne hover:shadow-xl"
              >

                {/* BUILDING ICON */}

                <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-champagne/30 bg-champagne/10 text-champagne transition-colors duration-300 group-hover:bg-champagne group-hover:text-charcoal">

                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 21h18" />
                    <path d="M5 21V7l8-4v18" />
                    <path d="M13 9h6v12" />
                    <path d="M9 9v1" />
                    <path d="M9 13v1" />
                    <path d="M9 17v1" />
                    <path d="M16 13h1" />
                    <path d="M16 17h1" />
                  </svg>

                </div>

                {/* BUILDER NAME */}

                <h2 className="break-words font-serif text-xl leading-snug transition-colors group-hover:text-champagne sm:text-2xl">

                  {builder.name}

                </h2>

                <div className="my-5 h-px w-10 bg-champagne/60 transition-all duration-300 group-hover:w-16" />

                {/* EXPLORE PROJECTS */}

                <span className="mt-auto inline-flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-champagne">

                  Explore Projects

                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  >
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>

                </span>

              </Link>

            ))}

          </div>

        )}

        {/* CONTACT SECTION */}

        <section className="mt-20 overflow-hidden rounded-2xl bg-charcoal px-6 py-14 text-center text-warm-white sm:px-12 sm:py-16">

          <p className="mb-4 text-xs uppercase tracking-[0.25em] text-champagne">
            Personalised Property Assistance
          </p>

          <h2 className="mb-5 font-serif text-3xl leading-tight sm:text-4xl lg:text-5xl">
            Find the Right Project for You
          </h2>

          <p className="mx-auto mb-8 max-w-xl text-sm leading-relaxed text-white/60 sm:text-base">

            Looking for a particular developer or project?
            Connect with our team for property recommendations,
            pricing, availability and site visits.

          </p>

          <div className="flex flex-col justify-center gap-4 sm:flex-row">

            <Link
              href="/properties"
              className="inline-flex items-center justify-center rounded-lg bg-champagne px-8 py-4 text-sm font-semibold text-charcoal transition-colors hover:bg-white"
            >
              Explore All Properties
            </Link>

            <Link
              href="/contact"
              className="inline-flex items-center justify-center rounded-lg border border-white/30 px-8 py-4 text-sm font-medium text-white transition-colors hover:border-champagne hover:text-champagne"
            >
              Contact Our Team
            </Link>

          </div>

        </section>

        {/* BACK TO HOME */}

        <div className="mt-10 text-center">

          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-champagne"
          >
            ← Back to Home
          </Link>

        </div>

      </div>

    </main>
  );
}
