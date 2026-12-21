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

function canOptimiseHeroImage(value: string) {
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const source = new URL(value);
    if (source.protocol !== "https:" || source.username || source.password || source.port) return false;
    if (source.hostname === "images.unsplash.com" && source.pathname.startsWith("/photo-")) {
      return true;
    }
    const configured = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!configured) return false;
    return source.host === new URL(configured).host &&
      source.pathname.startsWith("/storage/v1/object/public/") &&
      source.search === "";
  } catch {
    return false;
  }
}

function slideKey(slide: HeroSlide, index: number) {
  return `${slide.type}-${slide.url}-${index}`;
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
  const [inView, setInView] = useState(true);
  const [layers, setLayers] = useState<{ current: number; outgoing: number | null }>({ current: 0, outgoing: null });
  const [readyKey, setReadyKey] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [playingVideoKey, setPlayingVideoKey] = useState<string | null>(null);
  const heroRef = useRef<HTMLDivElement>(null);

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
            setLayers({ current: 0, outgoing: null });
            setVideoFailed(false);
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

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting);
    }, { threshold: 0 });
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (layers.outgoing === null) return;
    const timer = window.setTimeout(() => {
      setLayers(previous => ({ ...previous, outgoing: null }));
    }, reducedMotion ? 0 : 1550);
    return () => window.clearTimeout(timer);
  }, [layers.outgoing, layers.current, reducedMotion]);

  const activeSlide = slides[activeIndex] ?? slides[0];
  const activeKey = activeSlide ? slideKey(activeSlide, activeIndex) : null;
  const activeReady = readyKey === activeKey;


  const canAutoplay =
    autoplay &&
    !reducedMotion &&
    !isFocused &&
    !isHovered &&
    !pageHidden &&
    inView;

  // ========================================
  // AUTOMATIC IMAGE SLIDESHOW
  // ========================================

  useEffect(() => {
    if (!canAutoplay || !activeReady || slides.length <= 1) return;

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
      setPlayingVideoKey(null);

      setActiveIndex(
        (previous) => (previous + 1) % slides.length
      );
    }, slideDuration);

    return () => window.clearTimeout(timer);
  }, [
    activeIndex,
    activeSlide?.type,
    activeReady,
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

    if (!video || activeSlide?.type !== "video" || layers.current !== activeIndex) {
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
    layers.current,
    canAutoplay,
  ]);

  // ========================================
  // SLIDE NAVIGATION
  // ========================================

  function goToSlide(index: number) {
    if (index === activeIndex) return;
    setVideoFailed(false);
    setPlayingVideoKey(null);
    setActiveIndex(index);
  }

  function markSlideReady(index: number, key: string) {
    if (index !== activeIndex || key !== activeKey) return;
    setReadyKey(key);
    setLayers(previous => previous.current === index
      ? previous
      : { current: index, outgoing: reducedMotion ? null : previous.current }
    );
  }

  function handleVideoEnded() {
    if (!canAutoplay || slides.length <= 1) return;

    setVideoFailed(false);
    setPlayingVideoKey(null);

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

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || !activeKey) return;
    const images = Array.from(hero.querySelectorAll<HTMLImageElement>("img[data-hero-key]"));
    const image = images.find(element => element.dataset.heroKey === activeKey);
    if (image?.complete && image.naturalWidth > 0) {
      setReadyKey(activeKey);
      setLayers(previous => previous.current === activeIndex ? previous : {
        current: activeIndex,
        outgoing: reducedMotion ? null : previous.current,
      });
    }
  }, [activeIndex, activeKey, reducedMotion]);

  // ========================================
  // HERO DESIGN
  // ========================================

  return (
    <div ref={heroRef} className="absolute inset-0 overflow-hidden">

      {/* BACKGROUND MEDIA */}

      {slides.map((slide, index) => {
        const selected = activeIndex === index;
        const visible = layers.current === index;
        const outgoing = layers.outgoing === index;

        // Unmount all other media. Hidden full-screen images must not
        // compete with the first visible hero for bandwidth.
        if (!selected && !visible && !outgoing) return null;

        const key = slideKey(slide, index);
        const fallback = getFallbackImage(slide.city);
        const source = slide.type === "video" || failedImages[key] ? fallback : slide.url;

        return (
          <div
            key={key}
            aria-hidden="true"
            className={`absolute inset-0 transition-opacity duration-[1500ms] ease-in-out motion-reduce:transition-none ${visible ? "opacity-100" : "opacity-0"}`}
            style={{ zIndex: visible ? 1 : 0 }}
          >
            <Image
              key={source}
              src={source}
              alt=""
              fill
              data-hero-key={key}
              unoptimized={!canOptimiseHeroImage(source)}
              sizes="100vw"
              quality={60}
              loading={selected ? "eager" : "lazy"}
              fetchPriority={selected && index === 0 ? "high" : "auto"}
              onLoad={() => markSlideReady(index, key)}
              onError={() => {
                if (source !== fallback) {
                  setFailedImages(previous => ({ ...previous, [key]: true }));
                } else {
                  markSlideReady(index, key);
                }
              }}
              className={`object-cover object-center ${visible && canAutoplay && slide.type === "image" ? "raon-hero-zoom" : ""}`}
            />

            {slide.type === "video" && selected &&
              !reducedMotion && !videoFailed && (
                <video
                  key={key}
                  ref={videoRef}
                  src={slide.url}
                  muted
                  playsInline
                  loop={slides.length === 1}
                  preload="metadata"
                  onPlaying={() => setPlayingVideoKey(key)}
                  onEnded={handleVideoEnded}
                  onError={() => setVideoFailed(true)}
                  className={`absolute inset-0 h-full w-full object-cover object-center ${playingVideoKey === key ? "opacity-100" : "opacity-0"}`}
                />
              )}
          </div>
        );
      })}

      {/* PREMIUM DARK OVERLAY */}

      <div className="pointer-events-none absolute inset-0 z-10 bg-[#101020]/40" />

      <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#101020]/65 via-transparent to-[#101020]/15" />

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
