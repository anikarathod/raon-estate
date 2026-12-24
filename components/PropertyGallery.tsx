"use client";

import { useEffect, useRef, useState, type PointerEvent, type MouseEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import Image from "next/image";

type PropertyGalleryProps = {
  images: string[];
  title: string;
  compact?: boolean;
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
  compact = false,
}: {
  source: string;
  alt: string;
  thumbnail?: boolean;
  highPriority?: boolean;
  compact?: boolean;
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
          ? "(min-width: 640px) 144px, 84px"
          : compact
            ? "(min-width: 1280px) 824px, (min-width: 640px) calc(100vw - 64px), calc(100vw - 24px)"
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
  compact = false,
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

  const fullscreenThumbnailRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const suppressImageClick = useRef(false);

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
  // MANUAL PHOTO SWIPE / MOUSE DRAG
  // ========================================

  function handlePointerDown(e: PointerEvent<HTMLElement>) {
    if (!e.isPrimary) {
      gesture.current = null;
      suppressImageClick.current = true;
      return;
    }
    if (e.button !== 0) return;

    suppressImageClick.current = false;
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: PointerEvent<HTMLElement>) {
    const start = gesture.current;
    if (!start || start.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) {
      start.moved = true;
      suppressImageClick.current = true;
    }
  }

  function handlePointerUp(e: PointerEvent<HTMLElement>) {
    const start = gesture.current;
    if (!start || start.id !== e.pointerId) return;
    gesture.current = null;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const threshold = Math.max(35, Math.min(64, e.currentTarget.clientWidth * 0.12));

    if (start.moved || Math.hypot(dx, dy) > 10) {
      suppressImageClick.current = true;
    }
    if (Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) nextImage();
      else previousImage();
    }
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }

  function cancelGesture(e: PointerEvent<HTMLElement>) {
    if (gesture.current?.id !== e.pointerId) return;
    gesture.current = null;
    suppressImageClick.current = true;
  }

  function handleImageClick(e: MouseEvent<HTMLButtonElement>) {
    // A completed drag should change the photo, not open the viewer.
    if (e.detail !== 0 && suppressImageClick.current) {
      suppressImageClick.current = false;
      return;
    }
    openFullscreen();
  }

  function handlePreviewKeyDown(e: ReactKeyboardEvent<HTMLButtonElement>) {
    if (totalImages < 2) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      if (e.key === "ArrowRight") nextImage();
      else previousImage();
    }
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
      if (e.key === "ArrowRight" && totalImages > 1) {
        e.preventDefault();

        setActiveIndex((previous) =>
          (previous + 1) % totalImages
        );
      }

      if (e.key === "ArrowLeft" && totalImages > 1) {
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
    const container = fullscreen ? fullscreenThumbnailRef.current : thumbnailRef.current;
    const thumbnail = container?.children[currentIndex] as HTMLElement | undefined;

    if (!container || !thumbnail) return;

    const containerRect = container.getBoundingClientRect();
    const thumbnailRect = thumbnail.getBoundingClientRect();

    if (thumbnailRect.left < containerRect.left) {
      container.scrollLeft += thumbnailRect.left - containerRect.left;
    } else if (thumbnailRect.right > containerRect.right) {
      container.scrollLeft += thumbnailRect.right - containerRect.right;
    }
  }, [currentIndex, fullscreen]);

  // ========================================
  // NO IMAGES AVAILABLE
  // ========================================

  if (totalImages === 0) {
    return (
      <div className="flex min-h-[200px] flex-col items-center justify-center rounded-xl border border-border-main bg-card text-foreground/50 sm:min-h-[300px]">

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
      className="min-w-0 w-full space-y-2.5 sm:space-y-4"
    >

      {/* ========================================
          MAIN PROPERTY IMAGE
      ======================================== */}

      <div
        className={`relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-card sm:aspect-auto sm:h-[450px] ${compact ? "xl:h-[430px]" : "lg:h-[580px]"}`}
      >

        {/* Main Image */}

        <button
          type="button"
          onClick={handleImageClick}
          onKeyDown={handlePreviewKeyDown}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={cancelGesture}
          onLostPointerCapture={cancelGesture}
          aria-label="Open full-screen property gallery. Swipe, drag or use keyboard arrow keys to change photos."
          className="absolute inset-0 block h-full w-full select-none [touch-action:pan-y_pinch-zoom] focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-white [@media(pointer:fine)]:cursor-grab [@media(pointer:fine)]:active:cursor-grabbing"
        >

          <GalleryPreview
            source={gallery[mainIndex]}
            alt={`${title} - Image ${mainIndex + 1}`}
            highPriority={mainIndex === 0}
            compact={compact}
          />

        </button>

        {/* Gradient Overlay */}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

        {/* Image Counter */}

        <div
          aria-live="polite"
          className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1.5 text-xs text-white backdrop-blur-sm sm:bottom-4 sm:left-4 sm:px-4 sm:py-2 sm:text-sm"
        >
          {currentIndex + 1} / {totalImages}
        </div>

        {/* Fullscreen Button */}

        <button
          type="button"
          onClick={openFullscreen}
          className="absolute bottom-3 right-3 flex min-h-11 items-center gap-1.5 rounded-lg bg-white px-2.5 py-2 text-[11px] font-semibold text-charcoal shadow-md transition-colors hover:bg-champagne sm:bottom-4 sm:right-4 sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm"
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

      {totalImages > 1 && (
        <p className="text-xs text-foreground/60">
          <span className="sm:hidden">Swipe to explore photos</span>
          <span className="hidden sm:inline">Swipe or drag to explore photos</span>
        </p>
      )}

      {/* ========================================
          IMAGE THUMBNAILS
      ======================================== */}

      {totalImages > 1 && (

        <div
          ref={thumbnailRef}
          className="flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain pb-2 sm:gap-3"
          style={{ scrollbarWidth: "thin" }}
        >

          {gallery.map((image, index) => (

            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`View image ${index + 1}`}
              aria-pressed={currentIndex === index}
              className={`relative h-[60px] w-[84px] shrink-0 overflow-hidden rounded-lg border-2 transition-all sm:h-24 sm:w-36 ${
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
        className="fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none bg-black p-0 text-white backdrop:bg-black"
      >

        {fullscreen && (

          <div className="flex h-full flex-col">

            {/* Fullscreen Header */}

            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-3 pt-[calc(12px+env(safe-area-inset-top,0px))] pb-3 sm:gap-4 sm:px-5 sm:py-4">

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
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-3xl hover:bg-white/20"
              >
                ×
              </button>

            </div>

            {/* Fullscreen Main Image */}

            <div
              className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden select-none [touch-action:pan-y_pinch-zoom] [@media(pointer:fine)]:cursor-grab [@media(pointer:fine)]:active:cursor-grabbing"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={cancelGesture}
              onLostPointerCapture={cancelGesture}
            >

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={gallery[currentIndex]}
                alt={`${title} - Photo ${currentIndex + 1}`}
                className="h-full w-full object-contain"
                draggable={false}
              />

            </div>

            {/* Fullscreen Thumbnails */}

            {totalImages > 1 && (

              <div ref={fullscreenThumbnailRef} className="flex min-w-0 shrink-0 gap-2 overflow-x-auto overscroll-x-contain border-t border-white/10 px-3 pt-3 pb-[calc(12px+env(safe-area-inset-bottom,0px))] sm:gap-3 sm:px-4 sm:py-4">

                {gallery.map((image, index) => (

                  <button
                    key={`fullscreen-${index}`}
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    aria-label={`View photo ${index + 1}`}
                    aria-pressed={currentIndex === index}
                    className={`relative h-12 w-[72px] shrink-0 overflow-hidden rounded-md border-2 sm:h-20 sm:w-28 ${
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
