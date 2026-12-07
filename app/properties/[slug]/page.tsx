
import { supabase } from "@/lib/supabase";
import { notFound } from "next/navigation";
import Link from "next/link";

import LeadForm from "@/components/LeadForm";
import PropertyGallery from "@/components/PropertyGallery";

export const dynamic = "force-dynamic";

type PropertyDetailPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

const categoryLabels: Record<string, string> = {
  apartment: "Apartment",
  villa: "Luxury Villa",
  independent_house: "Independent House",
  plot: "Residential Plot",
  commercial: "Commercial Property",
  new_project: "New Project",
};

export default async function PropertyDetailPage({
  params,
}: PropertyDetailPageProps) {
  const { slug } = await params;

  // ========================================
  // FETCH PROPERTY DETAILS
  // ========================================

  const { data: property, error } = await supabase
    .from("properties")
    .select("*")
    .eq("slug", slug)
    .eq("listing_type", "buy")
    .single();

  if (error || !property) {
    notFound();
  }

  // ========================================
  // FETCH BUILDER INFORMATION
  // ========================================

  let builder: {
    id: string;
    name: string;
  } | null = null;

  if (property.builder_id) {
    const {
      data: builderData,
      error: builderError,
    } = await supabase
      .from("builders")
      .select("id, name")
      .eq("id", property.builder_id)
      .eq("is_active", true)
      .maybeSingle();

    if (!builderError && builderData) {
      builder = builderData;
    }
  }

  // ========================================
  // PROPERTY IMAGES
  // ========================================

  const images: string[] = Array.isArray(property.images)
    ? property.images.filter(
        (image: unknown): image is string =>
          typeof image === "string" &&
          image.trim().length > 0
      )
    : [];

  const city =
    property.location_city === "Bengaluru"
      ? "Bangalore"
      : property.location_city;

  const category =
    categoryLabels[property.category] ||
    "Property";

  const location = [
    property.location_area,
    city,
  ]
    .filter(Boolean)
    .join(", ");

  const builderHref = builder
    ? `/properties?builder=${encodeURIComponent(builder.name)}`
    : "/properties";

  const whatsappMessage = encodeURIComponent(
    `Hi Raon Estate, I am interested in ${property.title} in ${location}. Please share more details and arrange a site visit.`
  );

  const whatsappHref =
    `https://wa.me/916305370324?text=${whatsappMessage}`;

  const specs = [
    {
      label: "Bedrooms",
      value: property.bedrooms,
      icon: "bed",
    },
    {
      label: "Bathrooms",
      value: property.bathrooms,
      icon: "bath",
    },
    {
      label: "Sq. Ft.",
      value: property.area_sqft,
      icon: "area",
    },
  ].filter(
    (spec) =>
      spec.value !== null &&
      spec.value !== undefined &&
      Number(spec.value) > 0
  );

  // ========================================
  // PROPERTY DETAIL PAGE
  // ========================================

  return (
    <main className="min-h-screen bg-background pb-24 font-sans text-foreground">

      {/*
        GLOBAL NAVBAR

        Navbar is already included in app/layout.tsx.
        No additional Navbar is required here.
      */}

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-8 sm:pt-10">

        {/* ========================================
            BREADCRUMB
        ======================================== */}

        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 text-xs text-foreground/60 sm:text-sm"
        >

          <Link
            href="/"
            className="hover:text-champagne"
          >
            Home
          </Link>

          <span>/</span>

          <Link
            href="/properties"
            className="hover:text-champagne"
          >
            Properties
          </Link>

          {builder && (
            <>
              <span>/</span>

              <Link
                href={builderHref}
                className="hover:text-champagne"
              >
                {builder.name}
              </Link>
            </>
          )}

          <span>/</span>

          <span className="text-foreground">
            {property.title}
          </span>

        </nav>

        {/* ========================================
            PROPERTY TITLE
        ======================================== */}

        <header className="mb-7">

          <div className="mb-4 flex flex-wrap items-center gap-2">

            <span className="rounded-full bg-champagne px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal">
              For Sale
            </span>

            <span className="rounded-full border border-border-main px-4 py-1.5 text-xs font-medium">
              {category}
            </span>

            {property.is_featured && (
              <span className="rounded-full border border-champagne/50 px-4 py-1.5 text-xs font-medium text-champagne">
                Featured Property
              </span>
            )}

          </div>

          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">

            <div>

              <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-champagne">
                {location}
              </p>

              <h1 className="font-serif text-3xl leading-tight sm:text-4xl lg:text-5xl">
                {property.title}
              </h1>

              {builder && (

                <p className="mt-3 text-sm text-foreground/60">

                  Developed by{" "}

                  <Link
                    href={builderHref}
                    className="font-semibold text-champagne underline-offset-4 hover:underline"
                  >
                    {builder.name}
                  </Link>

                </p>

              )}

            </div>

            <div className="shrink-0 md:text-right">

              <p className="mb-1 text-xs uppercase tracking-widest text-foreground/50">
                Property Price
              </p>

              <p className="font-serif text-3xl text-champagne sm:text-4xl">
                {property.price_label || "Price on Request"}
              </p>

            </div>

          </div>

        </header>

        {/* ========================================
            MULTIPLE IMAGE GALLERY
        ======================================== */}

        <PropertyGallery
          key={property.id}
          images={images}
          title={property.title}
        />

        {/* ========================================
            PROPERTY INFORMATION
        ======================================== */}

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">

          {/* LEFT COLUMN */}

          <div className="min-w-0 space-y-8">

            {/* PROPERTY OVERVIEW */}

            <section className="rounded-xl border border-border-main bg-card p-5 shadow-sm sm:p-8">

              <p className="mb-2 text-xs uppercase tracking-[0.2em] text-champagne">
                Property Information
              </p>

              <h2 className="mb-6 font-serif text-2xl sm:text-3xl">
                Property Overview
              </h2>

              {/* PROPERTY SPECIFICATIONS */}

              {specs.length > 0 && (

                <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-3">

                  {specs.map((spec) => (

                    <div
                      key={spec.label}
                      className="flex flex-col items-center justify-center rounded-lg border border-border-main bg-background px-4 py-6 text-center"
                    >

                      <div className="mb-3 text-champagne">

                        {/* BEDROOM ICON */}

                        {spec.icon === "bed" && (

                          <svg
                            width="30"
                            height="30"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >

                            <path d="M3 18v-7m18 7v-7M3 14h18M5 14V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7M8 14v-3h8v3" />

                          </svg>

                        )}

                        {/* BATHROOM ICON */}

                        {spec.icon === "bath" && (

                          <svg
                            width="30"
                            height="30"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >

                            <path d="M3 12h18v3a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5v-3ZM5 12V5a2 2 0 0 1 4 0v1M8 20l-1 2m9-2 1 2" />

                          </svg>

                        )}

                        {/* AREA ICON */}

                        {spec.icon === "area" && (

                          <svg
                            width="30"
                            height="30"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >

                            <rect
                              x="3"
                              y="3"
                              width="18"
                              height="18"
                              rx="1"
                            />

                            <path d="m8 16 8-8M11 8h5v5" />

                          </svg>

                        )}

                      </div>

                      <p className="font-serif text-2xl">
                        {Number(spec.value).toLocaleString("en-IN")}
                      </p>

                      <p className="mt-2 text-xs uppercase tracking-widest text-foreground/50">
                        {spec.label}
                      </p>

                    </div>

                  ))}

                </div>

              )}

              {/* ========================================
                  PROPERTY DETAILS TABLE
              ======================================== */}

              <div className="divide-y divide-border-main">

                <div className="flex justify-between gap-5 py-4">

                  <span className="text-sm text-foreground/60">
                    Property Type
                  </span>

                  <span className="text-right text-sm font-medium">
                    {category}
                  </span>

                </div>

                <div className="flex justify-between gap-5 py-4">

                  <span className="text-sm text-foreground/60">
                    Listing Type
                  </span>

                  <span className="text-sm font-medium">
                    For Sale
                  </span>

                </div>

                <div className="flex justify-between gap-5 py-4">

                  <span className="text-sm text-foreground/60">
                    City
                  </span>

                  <span className="text-sm font-medium">
                    {city}
                  </span>

                </div>

                <div className="flex justify-between gap-5 py-4">

                  <span className="text-sm text-foreground/60">
                    Locality
                  </span>

                  <span className="text-right text-sm font-medium">
                    {property.location_area}
                  </span>

                </div>

                {builder && (

                  <div className="flex justify-between gap-5 py-4">

                    <span className="text-sm text-foreground/60">
                      Builder / Developer
                    </span>

                    <Link
                      href={builderHref}
                      className="text-right text-sm font-medium text-champagne hover:underline"
                    >
                      {builder.name}
                    </Link>

                  </div>

                )}

                {property.status && (

                  <div className="flex justify-between gap-5 py-4">

                    <span className="text-sm text-foreground/60">
                      Property Status
                    </span>

                    <span className="text-right text-sm font-medium capitalize">
                      {String(property.status).replace(/_/g, " ")}
                    </span>

                  </div>

                )}

              </div>

            </section>

            {/* ========================================
                PROPERTY DESCRIPTION
            ======================================== */}

            <section className="rounded-xl border border-border-main bg-card p-5 shadow-sm sm:p-8">

              <p className="mb-2 text-xs uppercase tracking-[0.2em] text-champagne">
                Discover Your Next Home
              </p>

              <h2 className="mb-5 font-serif text-2xl sm:text-3xl">
                About This Property
              </h2>

              <p className="whitespace-pre-wrap break-words text-sm leading-8 text-foreground/70 sm:text-base">

                {property.description ||
                  "Contact our team for more information about this property."}

              </p>

            </section>

            {/* ========================================
                MORE BUILDER PROJECTS
            ======================================== */}

            {builder && (

              <section className="rounded-xl border border-champagne/30 bg-card p-6 sm:p-8">

                <p className="mb-3 text-xs uppercase tracking-[0.2em] text-champagne">
                  Explore The Developer
                </p>

                <h2 className="font-serif text-2xl sm:text-3xl">
                  More Projects by {builder.name}
                </h2>

                <p className="mt-4 text-sm leading-relaxed text-foreground/60">

                  Discover other available properties
                  and projects from this developer
                  across our locations.

                </p>

                <Link
                  href={builderHref}
                  className="mt-6 inline-flex rounded-lg bg-charcoal px-6 py-3.5 text-sm font-medium text-warm-white transition-colors hover:bg-champagne hover:text-charcoal"
                >
                  View All {builder.name} Projects
                </Link>

              </section>

            )}

          </div>

          {/* ========================================
              RIGHT COLUMN - ENQUIRY FORM
          ======================================== */}

          <aside className="min-w-0">

            <div className="space-y-5 lg:sticky lg:top-24">

              <div className="rounded-xl bg-charcoal p-6 text-warm-white shadow-lg sm:p-8">

                <p className="mb-3 text-xs uppercase tracking-[0.2em] text-champagne">
                  Exclusive Property Assistance
                </p>

                <h3 className="font-serif text-2xl leading-tight sm:text-3xl">
                  Interested in This Property?
                </h3>

                <p className="mb-6 mt-3 text-sm leading-relaxed text-white/60">

                  Connect with our real estate specialists
                  for pricing, availability, floor plans
                  and a private site visit.

                </p>

                {/* EXISTING ENQUIRY FORM */}

                <LeadForm propertyId={property.id} />

              </div>

              {/* ========================================
                  DIRECT CONTACT DETAILS
              ======================================== */}

              <div className="rounded-xl border border-border-main bg-card p-5">

                <h3 className="mb-4 font-serif text-xl">
                  Speak to Our Team
                </h3>

                <div className="space-y-3">

                  {/* CALL BUTTON */}

                  <a
                    href="tel:+916305370324"
                    className="flex w-full items-center justify-center gap-3 rounded-lg bg-charcoal px-5 py-3.5 text-sm font-medium text-warm-white transition-colors hover:bg-champagne hover:text-charcoal"
                  >

                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >

                      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.6 3a2 2 0 0 1-.6 2.1l-1.3 1.3a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.6l3 .6a2 2 0 0 1 1.8 2.1Z" />

                    </svg>

                    Call +91 63053 70324

                  </a>

                  {/* WHATSAPP BUTTON */}

                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-3 rounded-lg bg-[#25D366] px-5 py-3.5 text-sm font-semibold text-[#102A19] transition-colors hover:bg-[#20BA5A]"
                  >

                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >

                      <path d="M21 11.5a9 9 0 0 1-9 9 9.5 9.5 0 0 1-4-.9L3 21l1.4-4.8a9 9 0 1 1 16.6-4.7Z" />

                      <path d="M8 8c0 4.4 3.6 8 8 8l1-2-3-1-1 1a7 7 0 0 1-3-3l1-1-1-3-2 1Z" />

                    </svg>

                    WhatsApp Enquiry

                  </a>

                  {/* EMAIL BUTTON */}

                  <a
                    href={`mailto:raonestate@gmail.com?subject=${encodeURIComponent(
                      `Property Enquiry - ${property.title}`
                    )}`}
                    className="block w-full break-all rounded-lg border border-border-main px-4 py-3 text-center text-sm transition-colors hover:border-champagne hover:text-champagne"
                  >

                    raonestate@gmail.com

                  </a>

                </div>

              </div>

            </div>

          </aside>

        </div>

        {/* ========================================
            BACK TO PROPERTIES
        ======================================== */}

        <div className="mt-12 flex flex-wrap items-center gap-4">

          <Link
            href="/properties"
            className="inline-flex items-center gap-2 rounded-lg border border-border-main px-6 py-3 text-sm font-medium transition-colors hover:border-champagne hover:text-champagne"
          >
            ← Back to All Properties
          </Link>

          {builder && (

            <Link
              href={builderHref}
              className="inline-flex items-center gap-2 rounded-lg border border-champagne px-6 py-3 text-sm font-medium text-champagne transition-colors hover:bg-champagne hover:text-charcoal"
            >
              View {builder.name} Projects
            </Link>

          )}

        </div>

      </div>

      {/* ========================================
          MOBILE FIXED CONTACT BAR
      ======================================== */}

      <div className="fixed inset-x-0 bottom-0 z-40 flex gap-3 border-t border-border-main bg-background p-3 shadow-lg lg:hidden">

        <a
          href="tel:+916305370324"
          className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-charcoal px-4 py-3.5 text-sm font-medium text-warm-white"
        >
          Call Now
        </a>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#25D366] px-4 py-3.5 text-sm font-semibold text-[#102A19]"
        >
          WhatsApp
        </a>

      </div>

    </main>
  );
}
