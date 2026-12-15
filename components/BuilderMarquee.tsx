
"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { PointerEvent, MouseEvent } from "react";

export type MarqueeBuilder = {
  name: string;
  logo_url?: string | null;
};

type BuilderMarqueeProps = {
  builders: (string | MarqueeBuilder)[];
};

function safeLogo(value?: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

function BuilderLogo({ name, url }: { name: string; url: string | null }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="relative mb-3 flex h-16 w-full max-w-[180px] items-center justify-center rounded-lg bg-white sm:h-20">
      {url && !failed ? (
        <Image src={url} alt={`${name} logo`} fill unoptimized
          sizes="(max-width: 639px) 150px, 180px" draggable={false}
          className="pointer-events-none object-contain p-2"
          onError={() => setFailed(true)} />
      ) : (
        <span aria-hidden="true" className="font-serif text-3xl font-semibold text-[#1D1945]">{name.charAt(0).toUpperCase()}</span>
      )}
    </div>
  );
}

export default function BuilderMarquee({
  builders,
}: BuilderMarqueeProps) {
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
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
    new Map(builders.map((builder) => {
      const name = (typeof builder === "string" ? builder : builder.name).trim();
      return [name, { name, logo_url: safeLogo(typeof builder === "string" ? null : builder.logo_url) }] as const;
    }).filter(([name]) => Boolean(name))).values()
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
        !pausedRef.current &&
        !isDragging.current &&
        !isHovering.current &&
        !isTouching.current &&
        !isFocused.current &&
        !reducedMotion.matches &&
        time > pauseUntil.current &&
        !document.hidden;

      if (canScroll && width > 0) {
        if (
          Math.abs(
            viewport.scrollLeft - lastWritten
          ) > 1
        ) {
          position = viewport.scrollLeft;
        }

        // Automatic right-to-left scrolling speed
        position += delta * (window.innerWidth < 640 ? 0.022 : 0.035);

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
          key={`${copy}-${index}-${builder.name}`}
          className="w-[clamp(148px,46vw,190px)] shrink-0 sm:w-[220px] lg:w-[250px]"
        >

          <Link
            href={`/properties?builder=${encodeURIComponent(builder.name)}`}
            tabIndex={copy === 1 ? 0 : -1}
            draggable={false}
            className="group relative flex min-h-[165px] w-full cursor-grab select-none flex-col items-center justify-center overflow-hidden rounded-2xl border border-[#E5DFD3] bg-white px-3 py-4 text-center sm:px-5 sm:py-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#087D23] hover:shadow-lg active:cursor-grabbing sm:min-h-[210px]"
          >

            {/* Decorative top line */}

            <span
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-[2px] origin-center scale-x-0 bg-[#087D23] transition-transform duration-300 group-hover:scale-x-100"
            />

            <BuilderLogo key={builder.logo_url ?? "no-logo"} name={builder.name} url={builder.logo_url} />

            {/* Builder Name */}

            <h3 className="flex min-h-[44px] w-full items-center justify-center [overflow-wrap:anywhere] font-serif text-base font-semibold leading-tight text-[#1D1945] transition-colors group-hover:text-[#087D23] sm:text-xl">

              {builder.name}

            </h3>

            {/* Gold Divider */}

            <span
              aria-hidden="true"
              className="my-2 h-px w-8 bg-champagne transition-all duration-300 group-hover:w-14"
            />

            {/* Explore Projects */}

            <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#087D23]">

              Explore Projects

            </span>

          </Link>

        </li>

      )
    );
  }

  return (
    <section className="relative w-full overflow-hidden bg-background py-10 sm:py-20">

      {/* ========================================
          SECTION HEADING
      ======================================== */}

      <div className="mx-auto mb-6 max-w-7xl px-4 sm:mb-10 sm:px-5 text-center">

        {/* Decorative Heading */}

        <div className="mb-5 flex items-center justify-center gap-3">

          <span className="h-px w-10 bg-champagne/60" />

          <span className="h-2 w-2 rotate-45 bg-champagne" />

          <span className="h-px w-10 bg-champagne/60" />

        </div>

        <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.3em] text-champagne">

          Our Trusted Partners

        </p>

        <h2 className="font-serif text-[clamp(1.65rem,5vw,1.875rem)] leading-tight text-foreground sm:text-4xl lg:text-5xl">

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
            touchAction: "pan-x pan-y pinch-zoom",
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

          onScroll={() => {
            if (isTouching.current || performance.now() < pauseUntil.current) {
              pauseUntil.current = performance.now() + 2500;
            }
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
              className="flex min-w-[100vw] shrink-0 list-none items-stretch justify-around gap-3 pr-3 sm:gap-6 sm:pr-6"
              aria-hidden="true"
            >
              {renderBuilders(0)}
            </ul>

            <ul
              ref={listRef}
              className="flex min-w-[100vw] shrink-0 list-none items-stretch justify-around gap-3 pr-3 sm:gap-6 sm:pr-6"
            >
              {renderBuilders(1)}
            </ul>

            <ul
              className="flex min-w-[100vw] shrink-0 list-none items-stretch justify-around gap-3 pr-3 sm:gap-6 sm:pr-6"
              aria-hidden="true"
            >
              {renderBuilders(2)}
            </ul>

          </div>

        </div>

        {/* Soft Fade on Both Edges */}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-3 bg-gradient-to-r from-background to-transparent sm:w-16"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-3 bg-gradient-to-l from-background to-transparent sm:w-16"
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

      <div className="mt-3 text-center">
        <button type="button" aria-pressed={paused} onClick={() => {
          pausedRef.current = !pausedRef.current;
          setPaused(pausedRef.current);
        }} className="min-h-11 rounded-lg px-4 text-xs font-semibold text-champagne">
          {paused ? "Resume automatic scrolling" : "Pause automatic scrolling"}
        </button>
      </div>

      {/* ========================================
          VIEW ALL BUILDERS BUTTON
      ======================================== */}

      <div className="mt-6 px-4 text-center sm:mt-9">

        <Link
          href="/builders"
          className="inline-flex min-h-12 w-full max-w-xs items-center justify-center rounded-lg sm:w-auto border border-charcoal bg-charcoal px-9 py-3.5 text-sm font-medium tracking-wide text-warm-white shadow-sm transition-all duration-300 hover:border-brand-yellow hover:bg-brand-yellow hover:text-brand-navy"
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
