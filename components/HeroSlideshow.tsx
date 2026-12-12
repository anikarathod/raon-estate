
"use client";

import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import { supabase } from "@/lib/supabase";

type HeroSlide = {
  city: string;
  type: "image" | "video";
  url: string;
};

const defaultSlides: HeroSlide[] = [
  {
    city: "Hyderabad",
    type: "image",
    url: "/locations/hyderabad.webp",
  },
  {
    city: "Goa",
    type: "image",
    url: "/locations/goa.webp",
  },
  {
    city: "Bengaluru",
    type: "image",
    url: "/locations/bangalore.webp",
  },
];

function isValidSlide(value: unknown): value is HeroSlide {
  if (!value || typeof value !== "object") return false;

  const slide = value as Partial<HeroSlide>;

  return (
    typeof slide.city === "string" &&
    (slide.type === "image" || slide.type === "video") &&
    typeof slide.url === "string" &&
    (
      slide.url.startsWith("https://") ||
      (slide.url.startsWith("/") && !slide.url.startsWith("//"))
    )
  );
}

export default function HeroSlideshow() {
  const [slides, setSlides] =
    useState<HeroSlide[]>(defaultSlides);

  const [activeIndex, setActiveIndex] = useState(0);
  const [slideDuration, setSlideDuration] = useState(5000);
  const [autoplay, setAutoplay] = useState(true);
  const [showIndicators, setShowIndicators] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [isFocused, setIsFocused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [pageHidden, setPageHidden] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);

  // ========================================
  // LOAD HERO SETTINGS FROM SUPABASE
  // ========================================

  useEffect(() => {
    let cancelled = false;

    async function loadHeroSettings() {
      try {
        const { data, error } = await supabase
          .from("homepage_settings")
          .select(`
            hero_images,
            hero_slide_duration,
            hero_autoplay,
            hero_show_indicators
          `)
          .eq("id", 1)
          .single();

        if (cancelled) return;

        if (error) throw error;

        if (!data) return;

        if (Array.isArray(data.hero_images)) {
          const validSlides =
            data.hero_images.filter(isValidSlide);

          if (validSlides.length > 0) {
            setSlides(validSlides);
            setActiveIndex(0);
          }
        }

        if (
          typeof data.hero_slide_duration === "number" &&
          data.hero_slide_duration >= 2000 &&
          data.hero_slide_duration <= 30000
        ) {
          setSlideDuration(data.hero_slide_duration);
        }

        setAutoplay(data.hero_autoplay !== false);
        setShowIndicators(
          data.hero_show_indicators !== false
        );
      } catch (error) {
        console.error(
          "Unable to load hero settings:",
          error
        );
      }
    }

    void loadHeroSettings();

    return () => {
      cancelled = true;
    };
  }, []);

  // ========================================
  // ACCESSIBILITY AND PAGE VISIBILITY
  // ========================================

  useEffect(() => {
    const motion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    function updateMotion() {
      setReducedMotion(motion.matches);
    }

    function updateVisibility() {
      setPageHidden(document.hidden);
    }

    updateMotion();
    updateVisibility();

    motion.addEventListener("change", updateMotion);

    document.addEventListener(
      "visibilitychange",
      updateVisibility
    );

    return () => {
      motion.removeEventListener(
        "change",
        updateMotion
      );

      document.removeEventListener(
        "visibilitychange",
        updateVisibility
      );
    };
  }, []);

  const activeSlide = slides[activeIndex] ?? slides[0];

  const canAutoplay =
    autoplay &&
    !reducedMotion &&
    !isFocused &&
    !isHovered &&
    !pageHidden;

  // ========================================
  // AUTOMATIC IMAGE SLIDESHOW
  // ========================================

  useEffect(() => {
    if (!canAutoplay || slides.length <= 1) return;

    // Videos advance when playback finishes.
    // Failed videos use the normal slide timer.

    if (
      activeSlide?.type === "video" &&
      !videoFailed
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      setVideoFailed(false);

      setActiveIndex(
        (previous) => (previous + 1) % slides.length
      );
    }, slideDuration);

    return () => window.clearTimeout(timer);
  }, [
    activeIndex,
    activeSlide?.type,
    canAutoplay,
    slideDuration,
    slides.length,
    videoFailed,
  ]);

  // ========================================
  // VIDEO PLAYBACK
  // ========================================

  useEffect(() => {
    const video = videoRef.current;

    if (!video || activeSlide?.type !== "video") {
      return;
    }

    let cancelled = false;

    if (!canAutoplay) {
      video.pause();
      return;
    }

    video.play().catch(() => {
      if (!cancelled) {
        setVideoFailed(true);
      }
    });

    return () => {
      cancelled = true;
      video.pause();
    };
  }, [
    activeIndex,
    activeSlide?.url,
    activeSlide?.type,
    canAutoplay,
  ]);

  // ========================================
  // SLIDE NAVIGATION
  // ========================================

  function goToSlide(index: number) {
    setVideoFailed(false);
    setActiveIndex(index);
  }

  function handleVideoEnded() {
    if (!canAutoplay || slides.length <= 1) return;

    setVideoFailed(false);

    setActiveIndex(
      (previous) => (previous + 1) % slides.length
    );
  }

  function getFallbackImage(city: string) {
    return (
      defaultSlides.find(
        (slide) =>
          slide.city.toLowerCase() === city.toLowerCase()
      )?.url ?? defaultSlides[0].url
    );
  }

  // ========================================
  // HERO DESIGN
  // ========================================

  return (
    <div className="absolute inset-0 overflow-hidden">

      {/* BACKGROUND MEDIA */}

      {slides.map((slide, index) => {
        const isActive = activeIndex === index;

        return (
          <div
            key={`${slide.url}-${index}`}
            aria-hidden="true"
            className={`absolute inset-0 transition-opacity duration-[1500ms] ease-in-out motion-reduce:transition-none ${
              isActive
                ? "opacity-100"
                : "opacity-0"
            }`}
          >

            {/* IMAGE SLIDES */}

            {slide.type === "image" && (
              <Image
                src={slide.url}
                alt=""
                fill
                priority={index === 0}
                unoptimized={slide.url.startsWith("https://")}
                sizes="100vw"
                className={`object-cover object-center ${
                  isActive && canAutoplay
                    ? "raon-hero-zoom"
                    : ""
                }`}
              />
            )}

            {/* VIDEO SLIDES */}

            {slide.type === "video" && (
              <>
                <Image
                  src={getFallbackImage(slide.city)}
                  alt=""
                  fill
                  sizes="100vw"
                  className="object-cover object-center"
                />

                {isActive &&
                  !reducedMotion &&
                  !videoFailed && (
                    <video
                      key={`${slide.url}-${index}`}
                      ref={videoRef}
                      src={slide.url}
                      poster={getFallbackImage(slide.city)}
                      muted
                      playsInline
                      loop={slides.length === 1}
                      preload="metadata"
                      onEnded={handleVideoEnded}
                      onError={() => setVideoFailed(true)}
                      className="absolute inset-0 h-full w-full object-cover object-center"
                    />
                  )}
              </>
            )}

          </div>
        );
      })}

      {/* PREMIUM DARK OVERLAY */}

      <div className="pointer-events-none absolute inset-0 bg-[#101020]/40" />

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101020]/65 via-transparent to-[#101020]/15" />

      {/* SLIDE INDICATORS — NO PAUSE BUTTON */}

      {showIndicators && slides.length > 1 && (
        <div
          role="group"
          aria-label="Hero slideshow navigation"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onFocusCapture={() => setIsFocused(true)}
          onBlurCapture={(event) => {
            if (
              !event.currentTarget.contains(
                event.relatedTarget as Node | null
              )
            ) {
              setIsFocused(false);
            }
          }}
          className="absolute bottom-7 left-1/2 z-20 flex max-w-[90%] -translate-x-1/2 flex-wrap items-center justify-center gap-3 rounded-full border border-white/20 bg-black/25 px-4 py-3 backdrop-blur-md"
        >

          {slides.map((slide, index) => (
            <button
              key={`${slide.url}-${index}`}
              type="button"
              onClick={() => goToSlide(index)}
              aria-label={`Show slide ${index + 1}: ${
                slide.city === "Bengaluru"
                  ? "Bangalore"
                  : slide.city
              }`}
              aria-pressed={activeIndex === index}
              className="flex min-h-6 min-w-6 items-center justify-center"
            >
              <span
                className={`block h-2.5 rounded-full transition-all duration-500 motion-reduce:transition-none ${
                  activeIndex === index
                    ? "w-9 bg-[#F2D927]"
                    : "w-2.5 bg-white/60 hover:bg-white"
                }`}
              />
            </button>
          ))}

        </div>
      )}

    </div>
  );
}
