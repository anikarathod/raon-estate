
"use client";

import Image from "next/image";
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
  area_sqft?: number | null;
  images?: string[] | null;
};

type Props = {
  properties: TrendingProperty[];
};

const cities = [
  { name: "Hyderabad", value: "Hyderabad" },
  { name: "Goa", value: "Goa" },
  { name: "Bangalore", value: "Bengaluru" },
];

const categoryLabels: Record<string, string> = {
  apartment: "Apartments",
  villa: "Luxury Villas",
  plot: "Residential Plots",
  independent_house: "Independent House",
  commercial: "Commercial Property",
  new_project: "New Project",
};

export default function TrendingProperties({
  properties,
}: Props) {
  const [activeCity, setActiveCity] = useState(
    "Hyderabad"
  );

  const [paused, setPaused] = useState(false);

  const galleryRef = useRef<HTMLDivElement>(null);

  const dragRef = useRef({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  const filteredProperties = properties.filter(
    (property) =>
      property.location_city === activeCity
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
    if (paused || filteredProperties.length < 2) {
      return;
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    if (reducedMotion.matches) return;

    const interval = window.setInterval(() => {
      const gallery = galleryRef.current;

      if (!gallery || dragRef.current.active) return;

      const maxScroll =
        gallery.scrollWidth - gallery.clientWidth;

      if (maxScroll <= 0) return;

      if (gallery.scrollLeft >= maxScroll - 5) {
        gallery.scrollTo({
          left: 0,
          behavior: "smooth",
        });
      } else {
        const card =
          gallery.firstElementChild as HTMLElement | null;

        gallery.scrollBy({
          left: (card?.offsetWidth || 280) + 24,
          behavior: "smooth",
        });
      }
    }, 4000);

    return () => window.clearInterval(interval);
  }, [paused, activeCity, filteredProperties.length]);

  function scrollGallery(direction: number) {
    const gallery = galleryRef.current;

    if (!gallery) return;

    const card =
      gallery.firstElementChild as HTMLElement | null;

    gallery.scrollBy({
      left: direction * ((card?.offsetWidth || 280) + 24),
      behavior: "smooth",
    });
  }

  return (
    <section
      id="trending-properties"
      className="border-y border-[#DCE1EB] bg-[#FAFBFD] px-5 py-16 sm:px-8 lg:py-24"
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
            Discover some of our most exciting
            property opportunities across India.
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
                  : "border-[#DCE1EB] bg-white text-[#1D1945] hover:border-[#087D23] hover:text-[#087D23]"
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
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              onFocusCapture={() => setPaused(true)}
              onBlurCapture={(event) => {
                if (
                  !event.currentTarget.contains(
                    event.relatedTarget
                  )
                ) {
                  setPaused(false);
                }
              }}
            >

              <div
                ref={galleryRef}
                className="flex cursor-grab gap-6 overflow-x-auto pb-5 active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                onPointerDown={(event) => {
                  if (
                    event.pointerType !== "mouse" ||
                    event.button !== 0
                  ) {
                    return;
                  }

                  dragRef.current = {
                    active: true,
                    startX: event.clientX,
                    scrollLeft:
                      event.currentTarget.scrollLeft,
                    moved: false,
                  };
                }}
                onPointerMove={(event) => {
                  if (!dragRef.current.active) return;

                  if (event.buttons !== 1) {
                    dragRef.current.active = false;
                    return;
                  }

                  const distance =
                    event.clientX -
                    dragRef.current.startX;

                  if (Math.abs(distance) > 6) {
                    dragRef.current.moved = true;

                    event.currentTarget.scrollLeft =
                      dragRef.current.scrollLeft -
                      distance;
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
                onDragStart={(event) =>
                  event.preventDefault()
                }
              >

                {filteredProperties.map((property) => {
                  const image = property.images?.find(
                    (url) =>
                      typeof url === "string" &&
                      url.trim().length > 0
                  );

                  const href =
                    `/properties/${encodeURIComponent(property.slug)}`;

                  const category =
                    categoryLabels[
                      property.category || ""
                    ] || "Premium Property";

                  const city =
                    property.location_city === "Bengaluru"
                      ? "Bangalore"
                      : property.location_city;

                  return (
                    <article
                      key={property.id}
                      className="group flex w-[85%] shrink-0 select-none flex-col overflow-hidden rounded-2xl border border-[#DCE1EB] bg-white shadow-sm transition-shadow duration-300 hover:border-[#087D23]/40 hover:shadow-xl sm:w-[calc((100%_-_24px)/2)] lg:w-[calc((100%_-_48px)/3)] xl:w-[calc((100%_-_72px)/4)] 2xl:w-[calc((100%_-_96px)/5)]"
                    >

                      {/* PROPERTY IMAGE */}

                      <Link
                        href={href}
                        className="relative block aspect-[4/3] overflow-hidden bg-[#EEF1F6]"
                      >

                        {image ? (
                          <Image
                            src={image}
                            alt={property.title}
                            fill
                            unoptimized
                            draggable={false}
                            sizes="(min-width: 1536px) 20vw, (min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 85vw"
                            className="object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-sm text-[#687085]">
                            Property image coming soon
                          </div>
                        )}

                        <div className="absolute left-3 top-3 rounded-full bg-[#F2D927] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#1D1945]">
                          Trending
                        </div>

                      </Link>

                      {/* PROPERTY INFORMATION */}

                      <div className="flex flex-1 flex-col p-5">

                        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.15em] text-[#087D23]">
                          {category}
                        </p>

                        <Link href={href}>
                          <h3 className="mb-3 line-clamp-2 min-h-[52px] text-xl font-bold leading-snug text-[#1D1945] transition-colors hover:text-[#087D23]">
                            {property.title}
                          </h3>
                        </Link>

                        {/* LOCATION */}

                        <div className="mb-4 flex items-start gap-2 text-xs text-[#687085]">

                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            className="shrink-0 text-[#087D23]"
                            aria-hidden="true"
                          >
                            <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
                            <circle
                              cx="12"
                              cy="10"
                              r="2.5"
                            />
                          </svg>

                          <span>
                            {[
                              property.location_area,
                              city,
                            ]
                              .filter(Boolean)
                              .join(", ")}
                          </span>

                        </div>

                        {/* SHORT DESCRIPTION */}

                        <p className="mb-4 line-clamp-2 min-h-[44px] text-sm leading-relaxed text-[#687085]">
                          {property.description ||
                            "Explore this property and discover all the project details."}
                        </p>

                        {/* SPECIFICATIONS */}

                        <div className="mb-4 flex flex-wrap gap-2">

                          {Number(property.bedrooms) > 0 && (
                            <span className="rounded-md bg-[#EEF1F6] px-2.5 py-1.5 text-xs font-medium text-[#1D1945]">
                              {property.bedrooms} BHK
                            </span>
                          )}

                          {Number(property.area_sqft) > 0 && (
                            <span className="rounded-md bg-[#EEF1F6] px-2.5 py-1.5 text-xs font-medium text-[#1D1945]">
                              {Number(
                                property.area_sqft
                              ).toLocaleString("en-IN")}{" "}
                              Sq. Ft.
                            </span>
                          )}

                        </div>

                        {/* PRICE */}

                        <div className="mt-auto border-t border-[#DCE1EB] pt-4">

                          <p className="mb-1 text-xs text-[#687085]">
                            Price
                          </p>

                          <p className="mb-4 font-serif text-xl font-bold text-[#1D1945]">
                            {property.price_label ||
                              "Price on Request"}
                          </p>

                          {/* READ MORE */}

                          <Link
                            href={href}
                            className="flex items-center justify-between border-t border-[#DCE1EB] pt-4 text-sm font-bold text-[#087D23] transition-colors hover:text-[#1D1945]"
                          >
                            Read More

                            <svg
                              width="19"
                              height="19"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="transition-transform group-hover:translate-x-1"
                              aria-hidden="true"
                            >
                              <path d="M5 12h14" />
                              <path d="m12 5 7 7-7 7" />
                            </svg>

                          </Link>

                        </div>

                      </div>

                    </article>
                  );
                })}

              </div>

              {/* GALLERY CONTROLS */}

              <div className="mt-4 flex items-center justify-center gap-3">

                <button
                  type="button"
                  onClick={() => scrollGallery(-1)}
                  aria-label="Previous properties"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[#DCE1EB] bg-white text-xl text-[#1D1945] transition-colors hover:border-[#087D23] hover:bg-[#087D23] hover:text-white"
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
                  className="rounded-full border border-[#DCE1EB] bg-white px-4 py-3 text-xs font-semibold text-[#1D1945]"
                >
                  {paused ? "Play" : "Pause"}
                </button>

                <button
                  type="button"
                  onClick={() => scrollGallery(1)}
                  aria-label="Next properties"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[#DCE1EB] bg-white text-xl text-[#1D1945] transition-colors hover:border-[#087D23] hover:bg-[#087D23] hover:text-white"
                >
                  →
                </button>

              </div>

            </div>

          </>

        ) : (

          /* EMPTY STATE */

          <div className="rounded-2xl border border-[#DCE1EB] bg-white px-6 py-16 text-center">

            <h3 className="mb-3 font-serif text-2xl font-semibold text-[#1D1945]">
              More Properties Coming Soon
            </h3>

            <p className="mb-6 text-sm text-[#687085]">
              Explore available properties or contact
              our team for upcoming projects.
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
