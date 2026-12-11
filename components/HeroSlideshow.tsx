
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

const slides = [
  {
    image: "/locations/hyderabad.webp",
    city: "Hyderabad",
  },
  {
    image: "/locations/goa.webp",
    city: "Goa",
  },
  {
    image: "/locations/bangalore.webp",
    city: "Bangalore",
  },
];

export default function HeroSlideshow() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;

    const motion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    if (motion.matches) return;

    const interval = window.setInterval(() => {
      setActiveIndex(
        (previous) => (previous + 1) % slides.length
      );
    }, 5000);

    return () => window.clearInterval(interval);
  }, [isPaused]);

  return (
    <div className="absolute inset-0 overflow-hidden">

      {/* BACKGROUND IMAGES */}

      {slides.map((slide, index) => (
        <div
          key={slide.city}
          aria-hidden="true"
          className={`absolute inset-0 transition-opacity duration-[1500ms] ease-in-out motion-reduce:transition-none ${
            activeIndex === index
              ? "opacity-100"
              : "opacity-0"
          }`}
        >
          <Image
            src={slide.image}
            alt={`${slide.city} luxury real estate`}
            fill
            priority={index === 0}
            sizes="100vw"
            className={`object-cover object-center ${
              activeIndex === index
                ? "raon-hero-zoom"
                : ""
            }`}
          />
        </div>
      ))}

      {/* PREMIUM DARK OVERLAY */}

      <div className="pointer-events-none absolute inset-0 bg-[#101020]/40" />

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101020]/65 via-transparent to-[#101020]/15" />

      {/* SLIDESHOW CONTROLS */}

      <div className="absolute bottom-7 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/20 bg-black/25 px-4 py-3 backdrop-blur-md">

        {slides.map((slide, index) => (
          <button
            key={slide.city}
            type="button"
            onClick={() => setActiveIndex(index)}
            aria-label={`Show ${slide.city}`}
            aria-pressed={activeIndex === index}
            className={`h-2.5 rounded-full transition-all duration-500 ${
              activeIndex === index
                ? "w-9 bg-[#F2D927]"
                : "w-2.5 bg-white/60 hover:bg-white"
            }`}
          />
        ))}

        <button
          type="button"
          onClick={() => setIsPaused((previous) => !previous)}
          aria-label={isPaused ? "Play slideshow" : "Pause slideshow"}
          className="ml-1 flex h-6 w-6 items-center justify-center text-white"
        >
          {isPaused ? (
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="h-4 w-4"
            >
              <path d="M8 5v14l11-7z" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="h-4 w-4"
            >
              <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
            </svg>
          )}
        </button>

      </div>

    </div>
  );
}
