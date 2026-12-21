"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { PointerEvent, MouseEvent } from "react";

export type MarqueeBuilder = {
  name: string;
  logo_url?: string | null;
  logo_scale?: number | null;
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

// Only URLs matching the public Supabase remotePatterns in next.config.ts
// go through Next.js optimisation. Other HTTPS logo sources keep their existing
// direct-loading behaviour instead of triggering an invalid-host error.
function canOptimiseLogo(value: string): boolean {
  const configured = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!configured) return false;

  try {
    const source = new URL(value);
    const supabase = new URL(configured);
    return (
      source.protocol === "https:" &&
      source.host === supabase.host &&
      source.port === "" &&
      source.pathname.startsWith("/storage/v1/object/public/") &&
      source.search === ""
    );
  } catch {
    return false;
  }
}

function BuilderLogo({ name, url, scale }: { name: string; url: string | null; scale: number }) {
  const [failed, setFailed] = useState(false);
  const size = `${scale / 2}%`;
  const mobileWidth = Math.ceil(156 * scale / 200);
  const desktopWidth = Math.ceil(216 * scale / 200);
  const sizes = `(max-width: 639px) ${mobileWidth}px, ${desktopWidth}px`;

  return (
    <div className="flex h-[104px] w-full max-w-[216px] items-center justify-center sm:h-[120px]">
      {url && !failed ? (
        <div className="relative transition-transform duration-300 motion-safe:group-hover:scale-105 motion-safe:group-focus-visible:scale-105"
          style={{ width: size, height: size }}>
          <Image src={url} alt="" fill
            unoptimized={!canOptimiseLogo(url)}
            sizes={sizes}
            quality={75}
            loading="lazy"
            draggable={false}
            className="pointer-events-none object-contain"
            style={{ filter: "none", opacity: 1 }}
            onError={() => setFailed(true)} />
        </div>
      ) : (
        <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F7F4ED] font-serif text-2xl font-semibold text-[#1D1945]">
          {name.charAt(0).toUpperCase()}
        </span>
      )}
    </div>
  );
}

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
    new Map(builders.map((builder) => {
      const name = (typeof builder === "string" ? builder : builder.name).trim();
      const scale = typeof builder === "string" ? 100 : builder.logo_scale ?? 100;
      return [name, {
        name,
        logo_url: safeLogo(typeof builder === "string" ? null : builder.logo_url),
        logo_scale: Number.isFinite(scale) ? Math.max(50, Math.min(200, scale)) : 100,
      }] as const;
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
    let inView = false;
    let lastTime = 0;
    let position = list.offsetWidth;
    let lastWritten = 0;

    viewport.scrollLeft = position;
    lastWritten = viewport.scrollLeft;

    function animate(time: number) {
      animationFrame = 0;
      if (!viewport || !list || !inView || document.hidden || reducedMotion.matches) return;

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

    function syncAnimation() {
      if (!inView || document.hidden || reducedMotion.matches) {
        if (animationFrame) cancelAnimationFrame(animationFrame);
        animationFrame = 0;
        lastTime = 0;
        return;
      }

      if (!animationFrame) {
        lastTime = 0;
        position = viewport!.scrollLeft;
        lastWritten = position;
        animationFrame = requestAnimationFrame(animate);
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncAnimation();
    }, { threshold: 0 });

    observer.observe(viewport);
    document.addEventListener("visibilitychange", syncAnimation);
    reducedMotion.addEventListener("change", syncAnimation);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncAnimation);
      reducedMotion.removeEventListener("change", syncAnimation);
      if (animationFrame) cancelAnimationFrame(animationFrame);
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

    if (hasDragged.current) normalizeScroll();

    pauseUntil.current =
      performance.now() + 2000;
  }

  function handleClickCapture(
    e: MouseEvent<HTMLDivElement>
  ) {
    // Prevent navigation after dragging.

    if (hasDragged.current && e.detail !== 0) {
      e.preventDefault();
      e.stopPropagation();

      hasDragged.current = false;
    }
  }

  if (uniqueBuilders.length === 0) {
    return null;
  }

  // ========================================
  // BORDERLESS BUILDER LOGOS
  // ========================================

  function renderBuilders(copy: number) {
    return uniqueBuilders.map((builder, index) => (
      <li key={`${copy}-${index}-${builder.name}`}
        className="w-[180px] shrink-0 sm:w-[240px]">
        <Link
          href={`/properties?builder=${encodeURIComponent(builder.name)}`}
          prefetch={false}
          aria-label={`Explore projects by ${builder.name}`}
          title={builder.name}
          tabIndex={copy === 1 ? 0 : -1}
          draggable={false}
          className="group flex h-full w-full cursor-grab select-none flex-col items-center justify-start gap-2 px-3 py-2 text-center focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#087D23] active:cursor-grabbing"
        >
          <BuilderLogo key={builder.logo_url ?? "no-logo"} name={builder.name} url={builder.logo_url} scale={builder.logo_scale} />
          <div className="flex min-h-[54px] w-full flex-col items-center justify-start gap-2">
            <span className="w-full break-words text-sm font-semibold leading-snug text-[#1D1945] transition-colors group-hover:text-[#087D23] group-focus-visible:text-[#087D23] sm:text-base">
              {builder.name}
            </span>
            <span aria-hidden="true" className="h-0.5 w-10 origin-center scale-x-0 rounded-full bg-[#087D23] transition-transform duration-300 group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none" />
          </div>
        </Link>
      </li>
    ));
  }

  return (
    <section aria-label="Leading builders and developers" className="relative w-full overflow-hidden bg-white py-9 sm:py-12">
      <div className="mx-auto mb-5 max-w-7xl px-4 text-center sm:mb-7">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#657184] sm:text-sm">
          Our Developer Network
        </h2>
      </div>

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
              className="flex min-w-[100vw] shrink-0 list-none items-stretch justify-around gap-5 pr-5 sm:gap-10 sm:pr-10"
              aria-hidden="true"
            >
              {renderBuilders(0)}
            </ul>

            <ul
              ref={listRef}
              className="flex min-w-[100vw] shrink-0 list-none items-stretch justify-around gap-5 pr-5 sm:gap-10 sm:pr-10"
            >
              {renderBuilders(1)}
            </ul>

            <ul
              className="flex min-w-[100vw] shrink-0 list-none items-stretch justify-around gap-5 pr-5 sm:gap-10 sm:pr-10"
              aria-hidden="true"
            >
              {renderBuilders(2)}
            </ul>

          </div>

        </div>

        {/* Soft Fade on Both Edges */}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-3 bg-gradient-to-r from-white to-transparent sm:w-24"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-3 bg-gradient-to-l from-white to-transparent sm:w-24"
        />

      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-1 px-4 text-center">
        <p className="hidden text-xs text-[#657184] sm:block">Drag to explore</p>
        <p className="text-xs text-[#657184] sm:hidden">Swipe to explore</p>
        <Link href="/builders" className="inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-[#087D23] hover:underline focus-visible:outline-2 focus-visible:outline-[#087D23]">
          View All Developers <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
