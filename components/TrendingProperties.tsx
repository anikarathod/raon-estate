"use client";

import PropertyCard, { type Property } from "./PropertyCard";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type TrendingProperty = {
  id: string | number;
  slug: string;
  title: string;
  description?: string | null;
  category?: string | null;
  price_label?: string | null;
  location_city?: string | null;
  location_area?: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  status?: string | null;
  property_type?: string | null;
  possession_status?: string | null;
  builder_id?: string | null;
  builder_name?: string | null;
  rera_number?: string | null;
  builders?: Property["builders"];
  area_sqft?: number | null;
  configuration?: string | null;
  min_area_sqft?: number | null;
  max_area_sqft?: number | null;
  images?: string[] | null;
};

type Props = {
  properties: TrendingProperty[];
};

const cities = [
  { name: "Hyderabad", value: "Hyderabad", aliases: ["Hyderabad", "hyderabad"] },
  { name: "Goa", value: "Goa", aliases: ["Goa", "goa"] },
  {
    name: "Bangalore",
    value: "Bengaluru",
    aliases: ["Bengaluru", "Bangalore", "bengaluru", "bangalore"],
  },
];

function matchesCity(propertyCity: string | null | undefined, activeCity: string): boolean {
  if (!propertyCity) return false;
  const cityObj = cities.find((c) => c.value === activeCity);
  if (!cityObj) return propertyCity === activeCity;
  const normalized = propertyCity.trim().toLowerCase();
  return cityObj.aliases.some((alias) => alias.toLowerCase() === normalized);
}

export default function TrendingProperties({ properties }: Props) {
  // Default to Hyderabad if it has properties; otherwise pick the first city that has properties
  const initialCity = (() => {
    const hasHyderabad = properties.some((p) => matchesCity(p.location_city, "Hyderabad"));
    if (hasHyderabad) return "Hyderabad";
    const firstAvailable = cities.find((city) =>
      properties.some((p) => matchesCity(p.location_city, city.value))
    );
    return firstAvailable ? firstAvailable.value : "Hyderabad";
  })();

  const [activeCity, setActiveCity] = useState(initialCity);

  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const lastInteraction = useRef(0);
  const touching = useRef(false);

  const galleryRef = useRef<HTMLDivElement>(null);

  const dragRef = useRef({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  const filteredProperties = properties.filter((property) =>
    matchesCity(property.location_city, activeCity)
  );

  // Reset gallery when city changes.
  useEffect(() => {
    galleryRef.current?.scrollTo({
      left: 0,
      behavior: "instant",
    });
  }, [activeCity]);

  function cardStep(gallery: HTMLDivElement) {
    const card = gallery.firstElementChild as HTMLElement | null;
    const gap = parseFloat(getComputedStyle(gallery).columnGap) || 0;
    return (card?.offsetWidth || gallery.clientWidth) + gap;
  }

  // Automatic gallery scrolling.
  useEffect(() => {
    if (paused || hovered || focused || filteredProperties.length < 2) {
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (reducedMotion.matches) return;

    const interval = window.setInterval(() => {
      const gallery = galleryRef.current;

      if (!gallery || dragRef.current.active || touching.current || document.hidden || reducedMotion.matches || Date.now() - lastInteraction.current < 8000) return;

      const maxScroll = gallery.scrollWidth - gallery.clientWidth;

      if (maxScroll <= 0) return;

      if (gallery.scrollLeft >= maxScroll - 5) {
        gallery.scrollTo({
          left: 0,
          behavior: "smooth",
        });
      } else {
        gallery.scrollBy({
          left: cardStep(gallery),
          behavior: "smooth",
        });
      }
    }, 6000);

    return () => window.clearInterval(interval);
  }, [paused, hovered, focused, activeCity, filteredProperties.length]);

  function scrollGallery(direction: number) {
    const gallery = galleryRef.current;

    if (!gallery) return;

    lastInteraction.current = Date.now();
    gallery.scrollBy({
      left: direction * cardStep(gallery),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  return (
    <section
      id="trending-properties"
      className="border-y border-border-main bg-background px-3 py-10 min-[375px]:px-4 sm:px-8 sm:py-16 lg:py-24"
    >
      <div className="mx-auto w-full min-w-0 max-w-[1600px]">
        {/* SECTION HEADING */}
        <div className="mb-6 text-center sm:mb-10">
          <h2 className="font-serif text-3xl font-bold min-[375px]:text-4xl text-[#1D1945] sm:text-5xl">
            Trending Properties
          </h2>

          <div className="mx-auto my-5 flex h-1 w-24 overflow-hidden rounded-full">
            <span className="w-1/4 bg-[#FF0808]" />
            <span className="w-2/4 bg-[#12B51C]" />
            <span className="w-1/4 bg-[#F2D927]" />
          </div>

          <p className="mx-auto max-w-xl text-sm leading-relaxed text-[#687085] sm:text-base">
            Discover some of our most exciting property opportunities across India.
          </p>
        </div>

        {/* CITY FILTER BUTTONS */}
        <div className="mb-6 grid grid-cols-3 gap-1.5 sm:mb-10 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-4">
          {cities.map((city) => (
            <button
              key={city.value}
              type="button"
              aria-pressed={activeCity === city.value}
              onClick={() => setActiveCity(city.value)}
              className={`min-h-11 min-w-0 rounded-full border px-1 py-3 text-xs min-[375px]:text-sm font-semibold transition-all sm:min-w-[145px] sm:px-8 ${
                activeCity === city.value
                  ? "border-[#087D23] bg-[#087D23] text-white shadow-lg"
                  : "border-border-main bg-white text-[#1D1945] hover:border-[#087D23] hover:text-[#087D23]"
              }`}
            >
              {city.name}
            </button>
          ))}
        </div>

        {filteredProperties.length > 0 ? (
          <>
            {/* GALLERY */}
            <div
              onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true); }}
              onPointerLeave={() => setHovered(false)}
              onFocusCapture={() => setFocused(true)}
              onBlurCapture={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                  setFocused(false);
                }
              }}
            >
              <div
                ref={galleryRef}
                className="flex min-w-0 snap-x snap-proximity gap-3 overflow-x-auto overscroll-x-contain pb-4 sm:gap-6 sm:pb-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [@media(pointer:fine)]:cursor-grab [@media(pointer:fine)]:active:cursor-grabbing"
                onTouchStart={() => { touching.current = true; lastInteraction.current = Date.now(); }}
                onTouchEnd={() => { touching.current = false; lastInteraction.current = Date.now(); }}
                onTouchCancel={() => { touching.current = false; lastInteraction.current = Date.now(); }}
                onPointerDown={(event) => {
                  if (event.pointerType !== "mouse" || event.button !== 0) {
                    return;
                  }

                  lastInteraction.current = Date.now();
                  dragRef.current = {
                    active: true,
                    startX: event.clientX,
                    scrollLeft: event.currentTarget.scrollLeft,
                    moved: false,
                  };
                }}
                onPointerMove={(event) => {
                  if (!dragRef.current.active) return;

                  if (event.buttons !== 1) {
                    dragRef.current.active = false;
                    return;
                  }

                  const distance = event.clientX - dragRef.current.startX;

                  if (Math.abs(distance) > 6) {
                    dragRef.current.moved = true;

                    event.currentTarget.scrollLeft =
                      dragRef.current.scrollLeft - distance;
                  }
                }}
                onPointerUp={() => {
                  dragRef.current.active = false;
                  lastInteraction.current = Date.now();
                }}
                onPointerLeave={() => {
                  dragRef.current.active = false;
                  lastInteraction.current = Date.now();
                }}
                onPointerCancel={() => {
                  dragRef.current.active = false;
                  dragRef.current.moved = false;
                }}
                onClickCapture={(event) => {
                  if (dragRef.current.moved) {
                    event.preventDefault();
                    event.stopPropagation();
                    dragRef.current.moved = false;
                  }
                }}
                onDragStart={(event) => event.preventDefault()}
              >
                {filteredProperties.map((property) => (
                  <div
                    key={property.id}
                    className="relative flex w-[92%] min-w-0 shrink-0 snap-start flex-col min-[375px]:w-[88%] sm:w-[calc((100%_-_24px)/2)] lg:w-[calc((100%_-_48px)/3)] xl:w-[calc((100%_-_72px)/4)]"
                  >
                    <div className="mb-2 self-start rounded-full bg-brand-yellow px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-brand-navy">
                      Trending
                    </div>
                    <div className="min-w-0 flex-1">
                      <PropertyCard
                        property={{
                          ...property,
                          id: String(property.id),
                          location_city: property.location_city ?? "",
                          location_area: property.location_area ?? "",
                          price_label: property.price_label ?? "",
                          bedrooms: property.bedrooms ?? 0,
                          bathrooms: property.bathrooms ?? 0,
                          area_sqft: property.area_sqft ?? 0,
                          images: property.images ?? [],
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <p className="mt-1 text-center text-xs text-muted sm:hidden">Swipe to explore more properties</p>

              {/* GALLERY CONTROLS */}
              <div className="mt-4 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollGallery(-1)}
                  aria-label="Previous properties"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-border-main bg-white text-xl text-[#1D1945] transition-colors hover:border-[#087D23] hover:bg-[#087D23] hover:text-white"
                >
                  ←
                </button>

                <button
                  type="button"
                  onClick={() => setPaused((value) => !value)}
                  aria-label={
                    paused
                      ? "Resume automatic scrolling"
                      : "Pause automatic scrolling"
                  }
                  className="min-h-11 rounded-full border border-border-main bg-white px-4 py-3 text-xs font-semibold text-[#1D1945]"
                >
                  {paused ? "Play" : "Pause"}
                </button>

                <button
                  type="button"
                  onClick={() => scrollGallery(1)}
                  aria-label="Next properties"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-border-main bg-white text-xl text-[#1D1945] transition-colors hover:border-[#087D23] hover:bg-[#087D23] hover:text-white"
                >
                  →
                </button>
              </div>
            </div>
          </>
        ) : (
          /* EMPTY STATE */
          <div className="rounded-2xl border border-border-main bg-white px-4 py-10 text-center sm:px-6 sm:py-16">
            <h3 className="mb-3 font-serif text-2xl font-semibold text-[#1D1945]">
              More Properties Coming Soon
            </h3>

            <p className="mb-6 text-sm text-[#687085]">
              Explore available properties or contact our team for upcoming
              projects.
            </p>

            <Link
              href={`/properties?city=${encodeURIComponent(activeCity)}`}
              className="font-semibold text-[#087D23]"
            >
              Explore Available Properties →
            </Link>
          </div>
        )}

        {/* VIEW ALL PROPERTIES */}
        <div className="mt-7 text-center sm:mt-10">
          <Link
            href={`/properties?city=${encodeURIComponent(activeCity)}`}
            className="inline-flex min-h-11 w-full max-w-xs items-center justify-center gap-3 rounded-lg sm:w-auto bg-[#1D1945] px-8 py-4 text-sm font-semibold text-white transition-colors hover:bg-[#087D23]"
          >
            View All Properties
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}