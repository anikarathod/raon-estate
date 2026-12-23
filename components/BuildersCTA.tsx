import Image from "next/image";
import Link from "next/link";

export default function BuildersCTA() {
  return (
    <section
      aria-labelledby="builders-cta-title"
      className="relative isolate mt-8 overflow-hidden rounded-2xl bg-charcoal px-5 py-9 text-center text-white sm:mt-10 sm:px-8 sm:py-12 lg:py-14"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <Image
          src="/images/builders-background.png"
          alt=""
          fill
          sizes="(min-width: 1280px) 1200px, 100vw"
          className="object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(110deg, rgba(22,20,59,.82), rgba(22,20,59,.73) 50%, rgba(22,20,59,.82))",
          }}
        />
      </div>

      <div className="mx-auto max-w-2xl">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-brand-yellow">
          Personalised Property Assistance
        </p>

        <h2
          id="builders-cta-title"
          className="font-serif text-3xl leading-tight sm:text-4xl lg:text-5xl"
        >
          Find the Right Project for You
        </h2>

        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/90 sm:text-base">
          Get personalised property recommendations, pricing, availability and site
          visits from our team.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/properties"
            className="inline-flex min-h-11 flex-auto items-center justify-center rounded-lg bg-brand-green-dark px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-green-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:flex-none"
          >
            Explore All Properties
          </Link>
          <Link
            href="/contact"
            className="inline-flex min-h-11 flex-auto items-center justify-center rounded-lg border border-white/60 bg-black/10 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:flex-none"
          >
            Contact Our Team
          </Link>
        </div>
      </div>
    </section>
  );
}
