
"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { PointerEvent, MouseEvent } from "react";

type BuilderMarqueeProps = {
  builders: string[];
};

export default function BuilderMarquee({
  builders,
}: BuilderMarqueeProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const isDragging = useRef(false);
  const isHovering = useRef(false);
  const isTouching = useRef(false);
  const isFocused = useRef(false);
  const hasDragged = useRef(false);

  const startX = useRef(0);
  const lastX = useRef(0);
  const pauseUntil = useRef(0);

  const uniqueBuilders = Array.from(
    new Set(
      builders
        .map((builder) => builder.trim())
        .filter(Boolean)
    )
  );

  const builderKey = JSON.stringify(uniqueBuilders);

  // ========================================
  // AUTOMATIC CONTINUOUS SCROLLING
  // ========================================

  useEffect(() => {
    const viewport = viewportRef.current;
    const list = listRef.current;

    if (!viewport || !list) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    let animationFrame = 0;
    let lastTime = 0;
    let position = list.offsetWidth;
    let lastWritten = 0;

    viewport.scrollLeft = position;
    lastWritten = viewport.scrollLeft;

    function animate(time: number) {
      if (!viewport || !list) return;

      const width = list.offsetWidth;

      const delta = lastTime
        ? Math.min(time - lastTime, 50)
        : 0;

      lastTime = time;

      const canScroll =
        !isDragging.current &&
        !isHovering.current &&
        !isTouching.current &&
        !isFocused.current &&
        !reducedMotion.matches &&
        time > pauseUntil.current;

      if (canScroll && width > 0) {
        if (
          Math.abs(
            viewport.scrollLeft - lastWritten
          ) > 1
        ) {
          position = viewport.scrollLeft;
        }

        // Automatic right-to-left scrolling speed
        position += delta * 0.035;

        if (position >= width * 2) {
          position -= width;
        }

        if (position < width) {
          position += width;
        }

        viewport.scrollLeft = position;
        lastWritten = viewport.scrollLeft;

      } else {
        position = viewport.scrollLeft;
        lastWritten = position;
      }

      animationFrame =
        requestAnimationFrame(animate);
    }

    animationFrame =
      requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationFrame);
    };
  }, [builderKey]);

  // ========================================
  // INFINITE SCROLL NORMALIZATION
  // ========================================

  function normalizeScroll() {
    const viewport = viewportRef.current;
    const list = listRef.current;

    if (!viewport || !list) return;

    const width = list.offsetWidth;

    if (width <= 0) return;

    if (viewport.scrollLeft >= width * 2) {
      viewport.scrollLeft -= width;
    } else if (viewport.scrollLeft < width) {
      viewport.scrollLeft += width;
    }
  }

  // ========================================
  // MANUAL CURSOR DRAGGING
  // ========================================

  function handlePointerDown(
    e: PointerEvent<HTMLDivElement>
  ) {
    hasDragged.current = false;

    if (
      e.pointerType !== "mouse" ||
      e.button !== 0
    ) {
      return;
    }

    isDragging.current = true;
    startX.current = e.clientX;
    lastX.current = e.clientX;
  }

  function handlePointerMove(
    e: PointerEvent<HTMLDivElement>
  ) {
    if (!isDragging.current) return;

    const viewport = viewportRef.current;

    if (!viewport) return;

    const distance = e.clientX - startX.current;

    if (
      !hasDragged.current &&
      Math.abs(distance) > 5
    ) {
      hasDragged.current = true;

      viewport.style.cursor = "grabbing";

      if (!viewport.hasPointerCapture(e.pointerId)) {
        viewport.setPointerCapture(e.pointerId);
      }
    }

    if (hasDragged.current) {
      e.preventDefault();

      viewport.scrollLeft -=
        e.clientX - lastX.current;

      normalizeScroll();

      lastX.current = e.clientX;
    }
  }

  function stopDragging(
    e: PointerEvent<HTMLDivElement>
  ) {
    if (!isDragging.current) return;

    const viewport = viewportRef.current;

    isDragging.current = false;

    if (viewport) {
      viewport.style.cursor = "grab";

      if (
        viewport.hasPointerCapture(e.pointerId)
      ) {
        viewport.releasePointerCapture(
          e.pointerId
        );
      }
    }

    normalizeScroll();

    pauseUntil.current =
      performance.now() + 2000;
  }

  function handleClickCapture(
    e: MouseEvent<HTMLDivElement>
  ) {
    // Prevent navigation after dragging.

    if (hasDragged.current) {
      e.preventDefault();
      e.stopPropagation();

      hasDragged.current = false;
    }
  }

  if (uniqueBuilders.length === 0) {
    return null;
  }

  // ========================================
  // PREMIUM BUILDER CARDS
  // ========================================

  function renderBuilders(copy: number) {
    return uniqueBuilders.map(
      (builder, index) => (

        <li
          key={`${copy}-${index}-${builder}`}
          className="w-[190px] shrink-0 sm:w-[220px] lg:w-[250px]"
        >

          <Link
            href={`/properties?builder=${encodeURIComponent(builder)}`}
            tabIndex={copy === 1 ? 0 : -1}
            draggable={false}
            className="group relative flex h-[185px] w-full cursor-grab select-none flex-col items-center justify-center overflow-hidden rounded-2xl border border-border-main bg-card px-5 py-6 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-champagne hover:shadow-lg active:cursor-grabbing sm:h-[210px]"
          >

            {/* Decorative top line */}

            <span
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-[2px] origin-center scale-x-0 bg-champagne transition-transform duration-300 group-hover:scale-x-100"
            />

            {/* Builder Icon */}

            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-champagne/20 bg-champagne/10 text-champagne transition-all duration-300 group-hover:bg-champagne group-hover:text-white sm:h-14 sm:w-14">

              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect
                  x="3"
                  y="3"
                  width="12"
                  height="19"
                  rx="1"
                />

                <path d="M15 9h5a1 1 0 0 1 1 1v12H3" />
                <path d="M7 7h4M7 11h4M7 15h4M7 22v-3h4v3M18 13h.01M18 17h.01" />
              </svg>

            </div>

            {/* Builder Name */}

            <h3 className="flex min-h-[44px] items-center justify-center break-words font-serif text-lg font-semibold leading-tight text-foreground transition-colors group-hover:text-champagne sm:text-xl">

              {builder}

            </h3>

            {/* Gold Divider */}

            <span
              aria-hidden="true"
              className="my-3 h-px w-8 bg-champagne transition-all duration-300 group-hover:w-14"
            />

            {/* Explore Projects */}

            <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-champagne">

              Explore Projects

            </span>

          </Link>

        </li>

      )
    );
  }

  return (
    <section className="relative w-full overflow-hidden bg-background py-14 sm:py-20">

      {/* ========================================
          SECTION HEADING
      ======================================== */}

      <div className="mx-auto mb-10 max-w-7xl px-5 text-center">

        {/* Decorative Heading */}

        <div className="mb-5 flex items-center justify-center gap-3">

          <span className="h-px w-10 bg-champagne/60" />

          <span className="h-2 w-2 rotate-45 bg-champagne" />

          <span className="h-px w-10 bg-champagne/60" />

        </div>

        <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.3em] text-champagne">

          Our Trusted Partners

        </p>

        <h2 className="font-serif text-3xl leading-tight text-foreground sm:text-4xl lg:text-5xl">

          Leading Builders & Developers

        </h2>

        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-foreground/60 sm:text-base">

          Discover exceptional properties from
          renowned developers across our locations.

        </p>

      </div>

      {/* ========================================
          DRAGGABLE BUILDER SLIDER
      ======================================== */}

      <div className="relative">

        <div
          ref={viewportRef}
          className="w-full cursor-grab select-none overflow-x-auto overflow-y-hidden py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{
            scrollBehavior: "auto",
            touchAction: "pan-x pan-y",
          }}

          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={stopDragging}
          onPointerCancel={stopDragging}
          onLostPointerCapture={stopDragging}

          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") {
              isHovering.current = true;
            }
          }}

          onPointerLeave={(e) => {
            isHovering.current = false;

            if (!hasDragged.current) {
              stopDragging(e);
            }
          }}

          onFocusCapture={(e) => {
            isFocused.current =
              e.target.matches(":focus-visible");
          }}

          onBlurCapture={(e) => {
            if (
              !e.currentTarget.contains(
                e.relatedTarget
              )
            ) {
              isFocused.current = false;
            }
          }}

          onTouchStart={() => {
            isTouching.current = true;
            hasDragged.current = false;
          }}

          onTouchEnd={() => {
            isTouching.current = false;

            pauseUntil.current =
              performance.now() + 2500;
          }}

          onTouchCancel={() => {
            isTouching.current = false;

            pauseUntil.current =
              performance.now() + 2500;
          }}

          onWheel={() => {
            pauseUntil.current =
              performance.now() + 1500;
          }}

          onClickCapture={handleClickCapture}

          onDragStart={(e) => {
            e.preventDefault();
          }}
        >

          {/* Repeating Builder Track */}

          <div className="flex w-max">

            <ul
              className="flex min-w-[100vw] shrink-0 list-none items-stretch justify-around gap-5 pr-5 sm:gap-6 sm:pr-6"
              aria-hidden="true"
            >
              {renderBuilders(0)}
            </ul>

            <ul
              ref={listRef}
              className="flex min-w-[100vw] shrink-0 list-none items-stretch justify-around gap-5 pr-5 sm:gap-6 sm:pr-6"
            >
              {renderBuilders(1)}
            </ul>

            <ul
              className="flex min-w-[100vw] shrink-0 list-none items-stretch justify-around gap-5 pr-5 sm:gap-6 sm:pr-6"
              aria-hidden="true"
            >
              {renderBuilders(2)}
            </ul>

          </div>

        </div>

        {/* Soft Fade on Both Edges */}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-background to-transparent sm:w-16"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-gradient-to-l from-background to-transparent sm:w-16"
        />

      </div>

      {/* ========================================
          DRAG INSTRUCTION
      ======================================== */}

      <div className="mt-5 flex items-center justify-center gap-2 text-foreground/40">

        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect
            x="6"
            y="2"
            width="12"
            height="20"
            rx="6"
          />

          <path d="M12 6v4" />
        </svg>

        <p className="hidden text-xs tracking-wide sm:block">

          Click and drag to explore more builders

        </p>

        <p className="text-xs tracking-wide sm:hidden">

          Swipe to explore more builders

        </p>

      </div>

      {/* ========================================
          VIEW ALL BUILDERS BUTTON
      ======================================== */}

      <div className="mt-9 text-center">

        <Link
          href="/builders"
          className="inline-flex min-h-12 items-center justify-center rounded-lg border border-charcoal bg-charcoal px-9 py-3.5 text-sm font-medium tracking-wide text-warm-white shadow-sm transition-all duration-300 hover:border-brand-yellow hover:bg-brand-yellow hover:text-brand-navy"
        >

          View All Builders

        </Link>

        <p className="mt-4 text-xs text-foreground/50">

          Explore our network of {uniqueBuilders.length}{" "}
          {uniqueBuilders.length === 1
            ? "developer"
            : "developers"}

        </p>

      </div>

    </section>
  );
}
