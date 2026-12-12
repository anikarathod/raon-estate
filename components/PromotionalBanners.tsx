
import Image from "next/image";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type PromotionalBanner = {
  id: string;
  image: string;
  title: string;
  href: string;
  active: boolean;
};

// Validate image URLs and destination links
function isSafeUrl(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) {
    return false;
  }

  if (/[\s\\]/.test(value)) {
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

// Validate banner data
function isValidBanner(
  value: unknown
): value is PromotionalBanner {
  if (!value || typeof value !== "object") {
    return false;
  }

  const banner = value as Partial<PromotionalBanner>;

  return (
    typeof banner.id === "string" &&
    typeof banner.title === "string" &&
    typeof banner.href === "string" &&
    banner.active === true &&
    isSafeUrl(banner.image)
  );
}

export default async function PromotionalBanners() {
  const { data, error } = await supabase
    .from("homepage_settings")
    .select("promotional_banners")
    .eq("id", 1)
    .maybeSingle();

  if (
    error ||
    !data ||
    !Array.isArray(data.promotional_banners)
  ) {
    return null;
  }

  const banners = data.promotional_banners.filter(
    isValidBanner
  );

  if (banners.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="promotional-banners-heading"
      className="bg-background px-5 py-12 sm:px-8 lg:py-16"
    >
      <div className="mx-auto max-w-7xl">

        {/* Section Heading */}

        <div className="mb-10 text-center">

          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-brand-green-dark">
            Discover More
          </p>

          <h2
            id="promotional-banners-heading"
            className="font-serif text-3xl text-brand-navy sm:text-4xl lg:text-5xl"
          >
            Latest Launches &amp; Offers
          </h2>

          <div className="mx-auto my-5 h-[3px] w-16 rounded-full bg-brand-green-dark" />

          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            Explore exclusive property opportunities,
            exciting new developments and premium
            residential launches.
          </p>

        </div>

        {/* Promotional Banner Grid */}

        <div
          className={`grid gap-6 ${
            banners.length === 1
              ? "mx-auto max-w-4xl grid-cols-1"
              : banners.length === 2
              ? "grid-cols-1 md:grid-cols-2"
              : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
          }`}
        >
          {banners.map((banner) => {
            const hasLink = isSafeUrl(banner.href);

            const bannerContent = (
              <>
                <div className="relative aspect-[16/10] overflow-hidden bg-[#EEF1F6]">

                  <Image
                    src={banner.image}
                    alt={
                      banner.title.trim() ||
                      "RAON ESTATE property promotion"
                    }
                    fill
                    unoptimized
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    className="object-contain transition-transform duration-500 motion-safe:group-hover:scale-[1.02]"
                  />

                </div>

                {(banner.title.trim() || hasLink) && (
                  <div className="flex items-center justify-between gap-4 border-t border-border-main bg-white px-5 py-4">

                    <h3 className="font-serif text-lg font-medium text-brand-navy">
                      {banner.title.trim() ||
                        "Discover More"}
                    </h3>

                    {hasLink && (
                      <span className="flex shrink-0 items-center gap-2 text-xs font-semibold text-brand-green-dark">

                        Explore

                        <svg
                          width="17"
                          height="17"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M4 12h16" />
                          <path d="m13 5 7 7-7 7" />
                        </svg>

                      </span>
                    )}

                  </div>
                )}
              </>
            );

            const cardClass =
              "group block overflow-hidden rounded-2xl border border-border-main bg-white shadow-sm transition-all duration-300 hover:border-brand-green-dark/40 hover:shadow-lg";

            if (hasLink) {
              return (
                <Link
                  key={banner.id}
                  href={banner.href}
                  target={
                    banner.href.startsWith("https://")
                      ? "_blank"
                      : undefined
                  }
                  rel={
                    banner.href.startsWith("https://")
                      ? "noopener noreferrer"
                      : undefined
                  }
                  className={cardClass}
                >
                  {bannerContent}
                </Link>
              );
            }

            return (
              <article
                key={banner.id}
                className={cardClass}
              >
                {bannerContent}
              </article>
            );
          })}
        </div>

      </div>
    </section>
  );
}
