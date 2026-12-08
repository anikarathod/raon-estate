
import PropertyEnquiryButton from "@/components/PropertyEnquiryButton";

type Props = {
  propertyName: string;
  brochureUrl?: string | null;
};

export default function PropertyBrochure({
  propertyName,
  brochureUrl,
}: Props) {

  const validUrl =
    brochureUrl &&
    (
      brochureUrl.startsWith("https://") ||
      (
        brochureUrl.startsWith("/") &&
        !brochureUrl.startsWith("//")
      )
    )
      ? brochureUrl
      : null;

  return (
    <section
      id="brochure"
      className="relative isolate scroll-mt-32 overflow-hidden rounded-2xl border border-[#343831] bg-[#141613] p-7 text-[#F5F3EE] sm:p-10"
    >

      <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full border border-[#D4B47C]/10" />

      <div className="pointer-events-none absolute -right-8 -top-8 h-48 w-48 rounded-full border border-[#D4B47C]/10" />

      <div className="relative flex flex-col items-start gap-7 sm:flex-row sm:items-center">

        <div className="flex h-24 w-20 shrink-0 flex-col items-center justify-center rounded-lg border border-[#D4B47C]/40 bg-[#D4B47C]/10 text-[#D4B47C]">

          <svg
            width="36"
            height="36"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
            <path d="M14 2v6h6M8 13h8M8 17h8" />
          </svg>

          <span className="mt-2 text-xs font-semibold tracking-widest">
            PDF
          </span>

        </div>

        <div className="flex-1">

          <p className="mb-3 text-xs uppercase tracking-[0.25em] text-[#D4B47C]">
            Discover More
          </p>

          <h2 className="mb-4 font-serif text-3xl sm:text-4xl">
            Project Brochure
          </h2>

          <p className="mb-6 text-sm leading-relaxed text-white/65">
            Explore the detailed project information,
            specifications and lifestyle offerings
            for {propertyName}.
          </p>

          <div className="flex flex-wrap gap-3">

            {validUrl ? (

              <a
                href={validUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-3 rounded-lg bg-[#D4B47C] px-6 py-3.5 text-sm font-semibold text-[#141613] transition-colors hover:bg-[#F0DFC0]"
              >

                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />
                </svg>

                View Brochure

              </a>

            ) : (

              <PropertyEnquiryButton
                label="Request Brochure"
              />

            )}

          </div>

        </div>

      </div>

    </section>
  );
}
