
"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export default function BuilderMarquee({
  builders,
}: {
  builders: string[];
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const pauseUntil = useRef(0);
  const hovering = useRef(false);
  const focused = useRef(false);
  const touching = useRef(false);
  const dragging = useRef(false);
  const hasDragged = useRef(false);

  const startX = useRef(0);
  const startScroll = useRef(0);

  const [paused, setPaused] = useState(false);

  const uniqueBuilders = Array.from(
    new Set(
      builders
        .map((builder) => builder.trim())
        .filter(Boolean)
    )
  );

  // Pause automatic scrolling for 3 seconds.

  function pauseTemporarily() {
    pauseUntil.current = Date.now() + 3000;
  }

  // Maintain continuous scrolling in both directions.

  function normalizeScroll() {
    const viewport = viewportRef.current;
    const list = listRef.current;

    if (!viewport || !list) return;

    const width = list.getBoundingClientRect().width;

    if (width <= 0) return;

    if (viewport.scrollLeft >= width * 2) {
      viewport.scrollLeft -= width;
    } else if (viewport.scrollLeft <= 0) {
      viewport.scrollLeft += width;
    }
  }

  // Automatic scrolling.

  useEffect(() => {
    const viewport = viewportRef.current;
    const list = listRef.current;

    if (!viewport || !list) return;

    const width = list.getBoundingClientRect().width;

    viewport.scrollLeft = width;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    let frame: number;
    let previousTime = 0;
    let distance = 0;

    function animate(time: number) {
      const elapsed = previousTime
        ? Math.min(time - previousTime, 50)
        : 0;

      previousTime = time;

      const element = viewportRef.current;

      if (
        element &&
        !paused &&
        !hovering.current &&
        !focused.current &&
        !touching.current &&
        !dragging.current &&
        !reducedMotion.matches &&
        Date.now() > pauseUntil.current
      ) {
        // Scrolling speed: 35 pixels per second.

        distance += (elapsed * 35) / 1000;

        const pixels = Math.floor(distance);

        if (pixels > 0) {
          element.scrollLeft += pixels;
          distance -= pixels;

          normalizeScroll();
        }
      }

      frame = requestAnimationFrame(animate);
    }

    frame = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(frame);

  }, [paused, uniqueBuilders.length]);

  // Left and right navigation arrows.

  function scrollBuilders(direction: "left" | "right") {
    const viewport = viewportRef.current;

    if (!viewport) return;

    pauseTemporarily();
    normalizeScroll();

    viewport.scrollBy({
      left: direction === "left" ? -360 : 360,
      behavior: window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
        ? "instant"
        : "smooth",
    });
  }

  // Mouse drag functionality.

  function handlePointerDown(
    event: React.PointerEvent<HTMLDivElement>
  ) {
    pauseTemporarily();

    hasDragged.current = false;

    if (event.pointerType !== "mouse") {
      touching.current = true;
      return;
    }

    if (event.button !== 0) return;

    dragging.current = true;

    startX.current = event.clientX;

    startScroll.current =
      viewportRef.current?.scrollLeft ?? 0;
  }

  function handlePointerMove(
    event: React.PointerEvent<HTMLDivElement>
  ) {
    if (!dragging.current) return;

    const viewport = viewportRef.current;

    if (!viewport) return;

    const distance = event.clientX - startX.current;

    if (Math.abs(distance) > 5) {
      hasDragged.current = true;

      viewport.classList.add("is-dragging");

      viewport.scrollLeft =
        startScroll.current - distance;
    }
  }

  function stopDragging() {
    dragging.current = false;
    touching.current = false;

    viewportRef.current?.classList.remove(
      "is-dragging"
    );

    normalizeScroll();
    pauseTemporarily();
  }

  if (uniqueBuilders.length === 0) {
    return null;
  }

  // Render each builder card.

  function renderBuilders(copy: number) {
    return uniqueBuilders.map((builder) => (
      <li
        key={`${copy}-${builder}`}
        className="builder-marquee__card"
      >
        <Link
          href={`/properties?builder=${encodeURIComponent(builder)}`}
          tabIndex={copy === 1 ? 0 : -1}
          draggable={false}
          onClick={(event) => {
            if (hasDragged.current) {
              event.preventDefault();
              hasDragged.current = false;
            }
          }}
          className="flex h-full w-full items-center justify-center gap-3"
        >
          <span>{builder}</span>

          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M7 17 17 7" />
            <path d="M7 7h10v10" />
          </svg>
        </Link>
      </li>
    ));
  }

  return (
    <section className="builder-marquee">

      {/* Section heading */}

      <div className="builder-marquee__header">

        <h2>Explore Our Builders</h2>

        <p className="mt-3 text-sm text-foreground/60">
          Discover exceptional projects from leading
          real estate developers.
        </p>

      </div>

      {/* Flexible builder slider */}

      <div className="builder-slider">

        {/* Left arrow */}

        <button
          type="button"
          className="builder-slider__arrow"
          onClick={() => scrollBuilders("left")}
          aria-label="Scroll builders left"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>

        {/* Scrollable viewport */}

        <div
          ref={viewportRef}
          className="builder-marquee__viewport"
          onMouseEnter={() => {
            hovering.current = true;
          }}
          onMouseLeave={() => {
            hovering.current = false;
            stopDragging();
          }}
          onFocusCapture={() => {
            focused.current = true;
          }}
          onBlurCapture={(event) => {
            if (
              !event.currentTarget.contains(
                event.relatedTarget
              )
            ) {
              focused.current = false;
              pauseTemporarily();
            }
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={stopDragging}
          onPointerCancel={stopDragging}
          onWheel={pauseTemporarily}
          onDragStart={(event) => {
            event.preventDefault();
          }}
        >

          <div className="builder-marquee__track">

            {/* Left duplicate */}

            <ul
              className="builder-marquee__list"
              aria-hidden="true"
            >
              {renderBuilders(0)}
            </ul>

            {/* Main accessible list */}

            <ul
              ref={listRef}
              className="builder-marquee__list"
            >
              {renderBuilders(1)}
            </ul>

            {/* Right duplicate */}

            <ul
              className="builder-marquee__list"
              aria-hidden="true"
            >
              {renderBuilders(2)}
            </ul>

          </div>

        </div>

        {/* Right arrow */}

        <button
          type="button"
          className="builder-slider__arrow"
          onClick={() => scrollBuilders("right")}
          aria-label="Scroll builders right"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>

      </div>

      {/* Manual scrolling instruction */}

      <p className="mt-4 text-center text-xs tracking-wide text-foreground/50">
        ← Drag or swipe to explore builders →
      </p>

      {/* Pause and play control */}

      <div className="mt-3 flex justify-center">

        <button
          type="button"
          onClick={() => {
            pauseTemporarily();
            setPaused((previous) => !previous);
          }}
          className="flex items-center gap-2 text-xs text-foreground/60 transition-colors hover:text-champagne"
        >
          <span aria-hidden="true">
            {paused ? "▶" : "Ⅱ"}
          </span>

          {paused
            ? "Resume scrolling"
            : "Pause scrolling"}
        </button>

      </div>

      {/* View All Builders */}

      <div className="mt-8 flex flex-col items-center gap-3 pb-6">

        <Link
          href="/builders"
          className="group inline-flex items-center justify-center gap-3 rounded-md border border-champagne px-8 py-4 text-sm font-semibold uppercase tracking-widest text-champagne transition-all duration-300 hover:bg-champagne hover:text-charcoal"
        >

          View All Builders

          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-transform duration-300 group-hover:translate-x-1"
            aria-hidden="true"
          >
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>

        </Link>

        <p className="text-xs tracking-wide text-foreground/50">
          Explore {uniqueBuilders.length} builders
        </p>

      </div>

    </section>
  );
}
