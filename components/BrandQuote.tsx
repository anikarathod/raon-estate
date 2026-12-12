
import { supabase } from "@/lib/supabase";

// Default brand content
const defaultQuote = {
  heading: "Every dream deserves an address.",
  description:
    "At RAON ESTATE, we connect your aspirations with exceptional spaces, turning the vision of your perfect home into reality.",
  background: "/quote-background.webp",
};

// Validate background image URL
function isValidBackground(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) {
    return false;
  }

  if (/[\s\\'"()]/.test(value)) {
    return false;
  }

  if (value.startsWith("/") && !value.startsWith("//")) {
    return true;
  }

  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

// Fetch brand quote from Supabase
async function getBrandQuote() {
  try {
    const { data, error } = await supabase
      .from("homepage_settings")
      .select(
        "quote_heading, quote_description, quote_background"
      )
      .eq("id", 1)
      .maybeSingle();

    if (error || !data) {
      return defaultQuote;
    }

    return {
      heading:
        data.quote_heading?.trim() ||
        defaultQuote.heading,

      description:
        data.quote_description?.trim() ||
        defaultQuote.description,

      background: isValidBackground(data.quote_background)
        ? data.quote_background
        : defaultQuote.background,
    };
  } catch {
    return defaultQuote;
  }
}

export default async function BrandQuote() {
  const quote = await getBrandQuote();

  return (
    <section
      aria-label="RAON ESTATE philosophy"
      className="raon-parallax relative isolate flex min-h-[650px] items-center justify-center px-5 py-28 sm:px-8 lg:min-h-[850px] lg:py-40"
      style={{
        backgroundImage: `url("${quote.background}")`,
      }}
    >

      {/* BACKGROUND OVERLAY */}

      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[#101020]/50"
      />

      {/* SCROLLING GLASS QUOTE CARD */}

      <div className="relative mx-auto w-full max-w-5xl rounded-[30px] border border-white/30 bg-[#1D1945]/35 px-6 py-14 text-center shadow-2xl backdrop-blur-xl sm:px-12 sm:py-20 lg:px-20 lg:py-24">

        {/* OPENING QUOTATION MARK */}

        <span
          aria-hidden="true"
          className="absolute left-5 top-3 font-serif text-8xl leading-none text-[#F2D927]/70 sm:left-8 sm:top-5 sm:text-9xl"
        >
          &ldquo;
        </span>

        {/* BRAND QUOTE */}

        <blockquote className="relative">

          <p className="whitespace-pre-line break-words font-serif text-3xl font-bold leading-tight text-white drop-shadow-lg sm:text-5xl lg:text-6xl">
            {quote.heading}
          </p>

          <p className="mx-auto mt-8 max-w-3xl whitespace-pre-line break-words text-base font-medium leading-relaxed text-white/95 sm:text-xl lg:text-2xl">
            {quote.description}
          </p>

        </blockquote>

        {/* BRAND COLOUR DIVIDER */}

        <div className="mx-auto mb-7 mt-10 flex h-1 w-24 overflow-hidden rounded-full">

          <span className="w-1/4 bg-[#FF0808]" />

          <span className="w-2/4 bg-[#12B51C]" />

          <span className="w-1/4 bg-[#F2D927]" />

        </div>

        {/* BRAND NAME */}

        <p className="text-sm font-bold tracking-[0.25em] text-[#F2D927] sm:text-base">
          RAON ESTATE
        </p>

        <p className="mt-3 text-[10px] font-medium tracking-widest text-white/85 sm:text-xs">
          A DREAM HOME WITH US FOR YOU
        </p>

        {/* CLOSING QUOTATION MARK */}

        <span
          aria-hidden="true"
          className="absolute bottom-0 right-5 font-serif text-8xl leading-none text-[#F2D927]/70 sm:right-8 sm:text-9xl"
        >
          &rdquo;
        </span>

      </div>

    </section>
  );
}
