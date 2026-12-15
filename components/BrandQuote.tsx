
import { supabase } from "@/lib/supabase";

// DEFAULT BRAND CONTENT

const defaultQuote = {
  heading: "Every dream deserves an address.",
  description:
    "At RAON ESTATE, we connect your aspirations with exceptional spaces, turning the vision of your perfect home into reality.",
  background: "/quote-background.webp",
};

// VALIDATE BACKGROUND IMAGE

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

// FETCH BRAND QUOTE FROM SUPABASE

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

// BRAND QUOTE COMPONENT

export default async function BrandQuote() {
  const quote = await getBrandQuote();

  return (
    <section
      aria-label="RAON ESTATE philosophy"
      className="
        relative isolate flex w-full min-w-0
        min-h-[420px] items-center justify-center
        overflow-hidden bg-[#1D1945]
        bg-cover bg-center bg-no-repeat bg-scroll
        px-4 py-14
        sm:min-h-[520px] sm:px-8 sm:py-20
        lg:min-h-[700px] lg:px-12 lg:py-28
        [@media(min-width:1024px)_and_(hover:hover)_and_(pointer:fine)_and_(prefers-reduced-motion:no-preference)]:bg-fixed
      "
      style={{
        backgroundImage: `url("${quote.background}")`,
      }}
    >
      {/* LIGHT BACKGROUND OVERLAY */}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[#101020]/25"
      />

      {/* RESPONSIVE GLASS QUOTE CARD */}

      <div
        className="
          relative mx-auto w-full min-w-0 max-w-5xl
          rounded-2xl border border-white/30
          bg-[#1D1945]/65
          px-5 py-12 text-center
          shadow-2xl backdrop-blur-[2px]
          sm:rounded-3xl sm:px-10 sm:py-16
          lg:bg-[#1D1945]/55 lg:px-20 lg:py-24
        "
      >
        {/* OPENING QUOTATION MARK */}

        <span
          aria-hidden="true"
          className="
            pointer-events-none absolute
            left-3 top-1
            font-serif text-6xl leading-none
            text-[#F2D927]/70
            sm:left-6 sm:top-3 sm:text-8xl
            lg:text-9xl
          "
        >
          &ldquo;
        </span>

        {/* BRAND QUOTE */}

        <blockquote className="relative min-w-0">
          <p
            className="
              whitespace-pre-line
              [overflow-wrap:anywhere]
              font-serif
              text-[clamp(1.65rem,5vw,3.75rem)]
              font-bold leading-tight
              text-white drop-shadow-lg
            "
          >
            {quote.heading}
          </p>

          <p
            className="
              mx-auto mt-5 max-w-3xl
              whitespace-pre-line
              [overflow-wrap:anywhere]
              text-sm font-medium leading-relaxed
              text-white
              sm:mt-7 sm:text-lg
              lg:text-xl
            "
          >
            {quote.description}
          </p>
        </blockquote>

        {/* BRAND COLOUR DIVIDER */}

        <div
          aria-hidden="true"
          className="
            mx-auto mb-5 mt-7 flex h-1 w-20
            overflow-hidden rounded-full
            sm:mb-7 sm:mt-10 sm:w-24
          "
        >
          <span className="w-1/4 bg-[#FF0808]" />

          <span className="w-2/4 bg-[#12B51C]" />

          <span className="w-1/4 bg-[#F2D927]" />
        </div>

        {/* BRAND NAME */}

        <p
          className="
            text-xs font-bold tracking-[0.22em]
            text-[#F2D927]
            sm:text-sm lg:text-base
          "
        >
          RAON ESTATE
        </p>

        {/* BRAND TAGLINE */}

        <p
          className="
            mx-auto mt-3 max-w-full
            text-[10px] font-medium
            leading-relaxed tracking-widest
            text-white/90 sm:text-xs
          "
        >
          A DREAM HOME WITH US FOR YOU
        </p>

        {/* CLOSING QUOTATION MARK */}

        <span
          aria-hidden="true"
          className="
            pointer-events-none absolute
            bottom-0 right-3
            font-serif text-6xl leading-none
            text-[#F2D927]/70
            sm:right-6 sm:text-8xl
            lg:text-9xl
          "
        >
          &rdquo;
        </span>
      </div>
    </section>
  );
}
