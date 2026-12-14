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

  // Automatic gallery scrolling.
  useEffect(() => {
    if (paused || hovered || focused || filteredProperties.length < 2) {
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (reducedMotion.matches) return;

    const interval = window.setInterval(() => {
      const gallery = galleryRef.current;

      if (!gallery || dragRef.current.active) return;

      const maxScroll = gallery.scrollWidth - gallery.clientWidth;

      if (maxScroll <= 0) return;

      if (gallery.scrollLeft >= maxScroll - 5) {
        gallery.scrollTo({
          left: 0,
          behavior: "smooth",
        });
      } else {
        const card = gallery.firstElementChild as HTMLElement | null;

        gallery.scrollBy({
          left: (card?.offsetWidth || 280) + 24,
          behavior: "smooth",
        });
      }
    }, 4000);

    return () => window.clearInterval(interval);
  }, [paused, hovered, focused, activeCity, filteredProperties.length]);

  function scrollGallery(direction: number) {
    const gallery = galleryRef.current;

    if (!gallery) return;

    const card = gallery.firstElementChild as HTMLElement | null;

    gallery.scrollBy({
      left: direction * ((card?.offsetWidth || 280) + 24),
      behavior: "smooth",
    });
  }

  return (
    <section
      id="trending-properties"
      className="border-y border-border-main bg-background px-5 py-16 sm:px-8 lg:py-24"
    >
      <div className="mx-auto max-w-[1600px]">
        {/* SECTION HEADING */}
        <div className="mb-10 text-center">
          <h2 className="font-serif text-4xl font-bold text-[#1D1945] sm:text-5xl">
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
        <div className="mb-10 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          {cities.map((city) => (
            <button
              key={city.value}
              type="button"
              aria-pressed={activeCity === city.value}
              onClick={() => setActiveCity(city.value)}
              className={`min-w-[100px] rounded-full border px-5 py-3 text-sm font-semibold transition-all sm:min-w-[145px] sm:px-8 ${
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
              onMouseEnter={() => setHovered(true)}
              onMouseLeave={() => setHovered(false)}
              onFocusCapture={() => setFocused(true)}
              onBlurCapture={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                  setFocused(false);
                }
              }}
            >
              <div
                ref={galleryRef}
                className="flex cursor-grab gap-6 overflow-x-auto pb-5 active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                onPointerDown={(event) => {
                  if (event.pointerType !== "mouse" || event.button !== 0) {
                    return;
                  }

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
                }}
                onPointerLeave={() => {
                  dragRef.current.active = false;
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
                    className="relative flex w-[85%] shrink-0 select-none flex-col sm:w-[calc((100%_-_24px)/2)] lg:w-[calc((100%_-_48px)/3)] xl:w-[calc((100%_-_72px)/4)]"
                  >
                    <div className="mb-2 self-start rounded-full bg-brand-yellow px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-brand-navy">
                      Trending
                    </div>
                    <div className="flex-1">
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
                  className="rounded-full border border-border-main bg-white px-4 py-3 text-xs font-semibold text-[#1D1945]"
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
          <div className="rounded-2xl border border-border-main bg-white px-6 py-16 text-center">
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
        <div className="mt-10 text-center">
          <Link
            href={`/properties?city=${encodeURIComponent(activeCity)}`}
            className="inline-flex items-center justify-center gap-3 rounded-lg bg-[#1D1945] px-8 py-4 text-sm font-semibold text-white transition-colors hover:bg-[#087D23]"
          >
            View All Properties
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}