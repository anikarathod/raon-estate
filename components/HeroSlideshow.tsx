
"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const images = [
  "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=2000&q=80",
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=2000&q=80",
  "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=2000&q=80",
];

export default function HeroSlideshow() {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;

    const timer = window.setInterval(() => {
      setCurrent((prev) => (prev + 1) % images.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [paused]);

  return (
    <>
      {/* Background images */}
      <div className="absolute inset-0 overflow-hidden">
        {images.map((src, index) => (
          <div
            key={src}
            className={`absolute inset-0 transition-opacity duration-[1200ms] ease-in-out motion-reduce:transition-none ${
              current === index
                ? "opacity-100"
                : "opacity-0"
            }`}
          >
            <Image
              src={src}
              alt=""
              fill
              unoptimized
              priority={index === 0}
              loading={index === 0 ? undefined : "eager"}
              sizes="100vw"
              className="object-cover object-center"
            />
          </div>
        ))}
      </div>

      {/* Dark overlay */}
      <div className="absolute inset-0 bg-black/50" />

      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

      {/* Slideshow controls */}
      <div className="absolute bottom-8 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3">
        {images.map((_, index) => (
          <button
            key={index}
            type="button"
            onClick={() => setCurrent(index)}
            aria-label={`Show slide ${index + 1}`}
            aria-pressed={current === index}
            className={`h-2 rounded-full transition-all duration-500 ${
              current === index
                ? "w-8 bg-champagne"
                : "w-2 bg-white/60 hover:bg-white"
            }`}
          />
        ))}

        <button
          type="button"
          onClick={() => setPaused((prev) => !prev)}
          aria-label={paused ? "Play slideshow" : "Pause slideshow"}
          className="ml-2 text-sm text-white"
        >
          {paused ? "▶" : "Ⅱ"}
        </button>
      </div>
    </>
  );
}
