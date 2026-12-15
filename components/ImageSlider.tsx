
"use client";

import { useState } from "react";
import Image from "next/image";

export default function ImageSlider({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const [currentIndex, setCurrentIndex] = useState(0);

  // Fallback if no images are provided
  const safeImages =
    images && images.length > 0
      ? images
      : [
          "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80",
        ];

  const activeIndex = currentIndex % safeImages.length;

  const nextSlide = () => {
    setCurrentIndex(
      (prevIndex) => (prevIndex + 1) % safeImages.length
    );
  };

  const prevSlide = () => {
    setCurrentIndex(
      (prevIndex) =>
        ((prevIndex % safeImages.length) +
          safeImages.length -
          1) %
        safeImages.length
    );
  };

  return (
    <div className="group relative h-full w-full overflow-hidden">

      {/* Image */}

      <Image
        src={safeImages[activeIndex]}
        alt={`${title} - Image ${activeIndex + 1}`}
        fill
        unoptimized
        sizes="100vw"
        className="object-cover transition-all duration-500"
      />

      {/* Dark Gradient Overlay */}

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-charcoal/60 via-transparent to-transparent" />

      {/* Left Arrow */}

      {safeImages.length > 1 && (
        <button
          type="button"
          onClick={prevSlide}
          className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-warm-white/70 p-3 text-charcoal backdrop-blur-sm transition-all hover:bg-warm-white lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100"
          aria-label="Previous image"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            className="h-6 w-6"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 19.5L8.25 12l7.5-7.5"
            />
          </svg>
        </button>
      )}

      {/* Right Arrow */}

      {safeImages.length > 1 && (
        <button
          type="button"
          onClick={nextSlide}
          className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-warm-white/70 p-3 text-charcoal backdrop-blur-sm transition-all hover:bg-warm-white lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100"
          aria-label="Next image"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            className="h-6 w-6"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8.25 4.5l7.5 7.5-7.5 7.5"
            />
          </svg>
        </button>
      )}

      {/* Image Counter Dots */}

      {safeImages.length > 1 && (
        <div className="absolute bottom-4 left-1/2 flex max-w-[90%] -translate-x-1/2 flex-wrap items-center justify-center gap-1 sm:bottom-6">
          {safeImages.map((_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => setCurrentIndex(index)}
              className="flex h-8 min-w-6 items-center justify-center"
              aria-label={`Go to image ${index + 1}`}
              aria-current={
                index === activeIndex ? "true" : undefined
              }
            >
              <span
                className={`h-2 rounded-full transition-all ${
                  index === activeIndex
                    ? "w-6 bg-champagne"
                    : "w-2 bg-warm-white/50 hover:bg-warm-white"
                }`}
              />
            </button>
          ))}
        </div>
      )}

    </div>
  );
}
