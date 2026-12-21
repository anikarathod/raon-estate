"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";

type WhoWeAreProps = {
  imageSrc?: string;
  imageAlt?: string;
};

export default function WhoWeAre({
  imageSrc = "/images/about-company.webp",
  imageAlt = "Contemporary premium residential architecture",
}: WhoWeAreProps) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (
      !section ||
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const animations: Animation[] = [];
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        section.querySelectorAll<HTMLElement>("[data-reveal]").forEach(
          (element, index) => {
            if (typeof element.animate !== "function") return;
            animations.push(
              element.animate(
                [
                  { opacity: 0, transform: "translateY(18px)" },
                  { opacity: 1, transform: "translateY(0)" },
                ],
                {
                  duration: 650,
                  delay: index * 120,
                  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                  fill: "backwards",
                }
              )
            );
          }
        );
      },
      { threshold: 0.15 }
    );

    observer.observe(section);
    return () => {
      observer.disconnect();
      animations.forEach((animation) => animation.cancel());
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="who-we-are-heading"
      className="bg-[#F5F2EA] px-5 py-14 text-[#1C1B40] dark:bg-[#15152B] dark:text-white sm:px-8 sm:py-20 lg:py-24"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div data-reveal className="relative mx-auto w-full max-w-xl lg:mx-0">
          <div aria-hidden="true" className="absolute bottom-0 left-0 right-4 top-4 rounded-sm border border-[#C5A572] sm:right-6 sm:top-6" />
          <div className="relative ml-3 aspect-[5/4] overflow-hidden rounded-sm bg-[#DDD6C8] sm:ml-5">
            <Image
              src={imageSrc}
              alt={imageAlt}
              fill
              sizes="(max-width: 1023px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>

        <div data-reveal className="max-w-xl">
          <div className="mb-5 flex items-center gap-3">
            <span aria-hidden="true" className="h-px w-9 bg-[#AD945E]" />
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#80683C] dark:text-[#E2C58F]">
              Who We Are
            </p>
          </div>

          <h2
            id="who-we-are-heading"
            className="font-serif text-4xl font-medium leading-tight tracking-tight sm:text-5xl"
          >
            Beyond Properties.
            <span className="block italic text-[#80683C] dark:text-[#E2C58F]">
              Building Relationships.
            </span>
          </h2>

          <div className="mt-6 space-y-4 text-base leading-relaxed text-[#4D4C5A] dark:text-[#D9D8E0] sm:text-lg">
            <p>
              At RAON ESTATE, we believe finding the right property is about
              more than buying a home — it&apos;s about shaping your future.
            </p>
            <p>
              We connect homebuyers and investors with premium properties
              across Hyderabad, Goa and Bangalore, offering personalised
              guidance, market knowledge and transparent communication.
            </p>
          </div>

          <p className="mt-7 border-l-2 border-[#AD945E] pl-4 font-serif text-xl italic text-[#1C1B40] dark:text-white">
            A Dream Home With Us For You.
          </p>

          <Link
            href="/properties"
            className="mt-8 inline-flex min-h-12 items-center gap-4 rounded-sm bg-[#1C1B40] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#373559] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#AD945E] dark:bg-[#E2C58F] dark:text-[#1C1B40] dark:hover:bg-[#F1D9AF]"
          >
            Explore Properties <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
