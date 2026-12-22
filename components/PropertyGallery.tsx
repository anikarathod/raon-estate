"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

type PropertyGalleryProps = {
  images: string[];
  title: string;
};

// Match the existing Next.js remote image configuration. Other URLs
// retain native image loading so previously uploaded photos still work.
function canOptimiseGalleryImage(value: string): boolean {
  if (value.startsWith("/") && !value.startsWith("//")) return true;

  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) {
      return false;
    }

    if (url.hostname === "images.unsplash.com" &&
        url.pathname.startsWith("/photo-")) {
      return true;
    }

    const configured = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!configured) return false;

    return url.host === new URL(configured).host &&
      url.pathname.startsWith("/storage/v1/object/public/") &&
      url.search === "";
  } catch {
    return false;
  }
}

function GalleryPreview({
  source,
  alt,
  thumbnail = false,
  highPriority = false,
}: {
  source: string;
  alt: string;
  thumbnail?: boolean;
  highPriority?: boolean;
}) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const loading = thumbnail ? "lazy" : "eager";
  const fetchPriority = highPriority ? "high" : thumbnail ? "low" : "auto";

  if (canOptimiseGalleryImage(source) && failedSource !== source) {
    return (
      <Image
        src={source}
        alt={alt}
        fill
        sizes={thumbnail
          ? "(min-width: 640px) 144px, 112px"
          : "(min-width: 1280px) 1216px, (min-width: 640px) calc(100vw - 64px), calc(100vw - 32px)"}
        quality={thumbnail ? 60 : 75}
        loading={loading}
        fetchPriority={fetchPriority}
        draggable={false}
        className="object-cover"
        onError={() => setFailedSource(source)}
      />
    );
  }

  // A signed/external URL or optimisation error must not break the gallery.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={source}
      alt={alt}
      loading={loading}
      fetchPriority={fetchPriority}
      className="h-full w-full object-cover"
      draggable={false}
    />
  );
}

export default function PropertyGallery({
  images,
  title,
}: PropertyGalleryProps) {
  const gallery = images.filter(
    (image) =>
      typeof image === "string" &&
      image.trim().length > 0
  ).map((image) => image.trim());

  const [activeIndex, setActiveIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [backgroundIndex, setBackgroundIndex] = useState(0);

  const thumbnailRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const touchStart = useRef<number | null>(null);

  const totalImages = gallery.length;

  const currentIndex =
    totalImages > 0
      ? activeIndex % totalImages
      : 0;

  // Keep the background preview stable while the full-resolution modal
  // is open, so navigating inside it does not download a second large
  // preview for every selected photo.
  const mainIndex = fullscreen && totalImages > 0
    ? backgroundIndex % totalImages
    : currentIndex;

  function openFullscreen() {
    setBackgroundIndex(currentIndex);
    setFullscreen(true);
  }

  // ========================================
  // NEXT IMAGE
  // ========================================

  function nextImage() {
    if (totalImages < 2) return;

    setActiveIndex(
      (previous) => (previous + 1) % totalImages
    );
  }

  // ========================================
  // PREVIOUS IMAGE
  // ========================================

  function previousImage() {
    if (totalImages < 2) return;

    setActiveIndex(
      (previous) =>
        (previous - 1 + totalImages) % totalImages
    );
  }

  // ========================================
  // MOBILE SWIPE
  // ========================================

  function handleTouchStart(
    e: React.TouchEvent
  ) {
    touchStart.current = e.touches[0].clientX;
  }

  function handleTouchEnd(
    e: React.TouchEvent
  ) {
    if (touchStart.current === null) return;

    const distance =
      touchStart.current -
      e.changedTouches[0].clientX;

    if (distance > 50) {
      nextImage();
    } else if (distance < -50) {
      previousImage();
    }

    touchStart.current = null;
  }

  // ========================================
  // FULLSCREEN DIALOG
  // ========================================

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (fullscreen && !dialog.open) {
      dialog.showModal();
    }

    if (!fullscreen && dialog.open) {
      dialog.close();
    }
  }, [fullscreen]);

  // ========================================
  // KEYBOARD NAVIGATION
  // ========================================

  useEffect(() => {
    if (!fullscreen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowRight") {
        e.preventDefault();

        setActiveIndex((previous) =>
          (previous + 1) % totalImages
        );
      }

      if (e.key === "ArrowLeft") {
        e.preventDefault();

        setActiveIndex((previous) =>
          (previous - 1 + totalImages) % totalImages
        );
      }

      if (e.key === "Escape") {
        setFullscreen(false);
      }
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [fullscreen, totalImages]);

  // ========================================
  // KEEP SELECTED THUMBNAIL VISIBLE
  // ========================================

  useEffect(() => {
    const container = thumbnailRef.current;

    const thumbnail = container?.children[
      currentIndex
    ] as HTMLElement | undefined;

    if (!container || !thumbnail) return;

    const containerRect =
      container.getBoundingClientRect();

    const thumbnailRect =
      thumbnail.getBoundingClientRect();

    if (thumbnailRect.left < containerRect.left) {
      container.scrollLeft +=
        thumbnailRect.left - containerRect.left;
    }

    if (thumbnailRect.right > containerRect.right) {
      container.scrollLeft +=
        thumbnailRect.right - containerRect.right;
    }
  }, [currentIndex]);

  const arrowClass =
    "absolute top-1/2 z-10 flex h-10 w-10 " +
    "-translate-y-1/2 items-center justify-center " +
    "rounded-full bg-black/50 text-white " +
    "backdrop-blur-sm transition-colors " +
    "hover:bg-champagne hover:text-charcoal " +
    "sm:h-12 sm:w-12";

  // ========================================
  // NO IMAGES AVAILABLE
  // ========================================

  if (totalImages === 0) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-border-main bg-card text-foreground/50">

        <svg
          width="56"
          height="56"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          aria-hidden="true"
        >
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="2"
          />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="m21 15-5-5L5 21" />
        </svg>

        <p className="mt-4 text-sm">
          Property images coming soon
        </p>

      </div>
    );
  }

  return (
    <section
      aria-label={`${title} photo gallery`}
      className="space-y-4"
    >

      {/* ========================================
          MAIN PROPERTY IMAGE
      ======================================== */}

      <div
        className="relative h-[320px] overflow-hidden rounded-xl bg-card sm:h-[450px] lg:h-[580px]"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={() => {
          touchStart.current = null;
        }}
      >

        {/* Main Image */}

        <button
          type="button"
          onClick={openFullscreen}
          aria-label="Open full-screen property gallery"
          className="absolute inset-0 block h-full w-full cursor-zoom-in"
        >

          <GalleryPreview
            source={gallery[mainIndex]}
            alt={`${title} - Image ${mainIndex + 1}`}
            highPriority={mainIndex === 0}
          />

        </button>

        {/* Gradient Overlay */}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

        {/* Previous Image */}

        {totalImages > 1 && (

          <button
            type="button"
            onClick={previousImage}
            aria-label="Previous image"
            className={`${arrowClass} left-3 sm:left-5`}
          >

            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>

          </button>

        )}

        {/* Next Image */}

        {totalImages > 1 && (

          <button
            type="button"
            onClick={nextImage}
            aria-label="Next image"
            className={`${arrowClass} right-3 sm:right-5`}
          >

            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m9 18 6-6-6-6" />
            </svg>

          </button>

        )}

        {/* Image Counter */}

        <div
          aria-live="polite"
          className="absolute bottom-4 left-4 rounded-full bg-black/60 px-4 py-2 text-sm text-white backdrop-blur-sm"
        >
          {currentIndex + 1} / {totalImages}
        </div>

        {/* Fullscreen Button */}

        <button
          type="button"
          onClick={openFullscreen}
          className="absolute bottom-4 right-4 flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-charcoal shadow-md transition-colors hover:bg-champagne sm:text-sm"
        >

          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          >
            <rect
              x="3"
              y="3"
              width="18"
              height="18"
              rx="2"
            />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <path d="m21 15-5-5L5 21" />
          </svg>

          View All {totalImages} Photos

        </button>

      </div>

      {/* ========================================
          IMAGE THUMBNAILS
      ======================================== */}

      {totalImages > 1 && (

        <div
          ref={thumbnailRef}
          className="flex gap-3 overflow-x-auto pb-2"
          style={{ scrollbarWidth: "thin" }}
        >

          {gallery.map((image, index) => (

            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`View image ${index + 1}`}
              aria-pressed={currentIndex === index}
              className={`relative h-20 w-28 shrink-0 overflow-hidden rounded-lg border-2 transition-all sm:h-24 sm:w-36 ${
                currentIndex === index
                  ? "border-champagne opacity-100"
                  : "border-transparent opacity-65 hover:opacity-100"
              }`}
            >

              <GalleryPreview
                source={image}
                alt={`${title} thumbnail ${index + 1}`}
                thumbnail
              />

              {index === 0 && (

                <span className="absolute bottom-1 left-1 rounded bg-black/60 px-2 py-1 text-[9px] uppercase text-white">
                  Cover
                </span>

              )}

            </button>

          ))}

        </div>

      )}

      {/* ========================================
          FULLSCREEN IMAGE VIEWER
      ======================================== */}

      <dialog
        ref={dialogRef}
        onCancel={() => setFullscreen(false)}
        onClose={() => setFullscreen(false)}
        aria-label={`${title} full-screen photo gallery`}
        className="fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none bg-black p-0 text-white backdrop:bg-black"
      >

        {fullscreen && (

          <div className="flex h-full flex-col">

            {/* Fullscreen Header */}

            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4">

              <div className="min-w-0">

                <h2 className="truncate text-lg font-medium">
                  {title}
                </h2>

                <p className="mt-1 text-xs text-white/60">
                  Photo {currentIndex + 1} of {totalImages}
                </p>

              </div>

              <button
                type="button"
                autoFocus
                onClick={() => setFullscreen(false)}
                aria-label="Close gallery"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-3xl hover:bg-white/20"
              >
                ×
              </button>

            </div>

            {/* Fullscreen Main Image */}

            <div
              className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={() => {
                touchStart.current = null;
              }}
            >

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={gallery[currentIndex]}
                alt={`${title} - Photo ${currentIndex + 1}`}
                className="h-full w-full object-contain"
                draggable={false}
              />

              {totalImages > 1 && (

                <>

                  <button
                    type="button"
                    onClick={previousImage}
                    aria-label="Previous photo"
                    className={`${arrowClass} left-3`}
                  >
                    <svg
                      width="28"
                      height="28"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="m15 18-6-6 6-6" />
                    </svg>
                  </button>

                  <button
                    type="button"
                    onClick={nextImage}
                    aria-label="Next photo"
                    className={`${arrowClass} right-3`}
                  >
                    <svg
                      width="28"
                      height="28"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                  </button>

                </>

              )}

            </div>

            {/* Fullscreen Thumbnails */}

            {totalImages > 1 && (

              <div className="flex shrink-0 gap-3 overflow-x-auto border-t border-white/10 px-4 py-4">

                {gallery.map((image, index) => (

                  <button
                    key={`fullscreen-${index}`}
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    aria-label={`View photo ${index + 1}`}
                    aria-pressed={currentIndex === index}
                    className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-md border-2 sm:h-20 sm:w-28 ${
                      currentIndex === index
                        ? "border-champagne"
                        : "border-transparent opacity-60 hover:opacity-100"
                    }`}
                  >

                    <GalleryPreview
                      source={image}
                      alt={`Photo ${index + 1}`}
                      thumbnail
                    />

                  </button>

                ))}

              </div>

            )}

          </div>

        )}

      </dialog>

    </section>
  );
}
