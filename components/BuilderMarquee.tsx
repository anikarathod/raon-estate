"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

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
  const startScroll = useRef(0);
  const pauseUntil = useRef(0);

  const uniqueBuilders = Array.from(
    new Set(
      builders.map((builder) => builder.trim()).filter(Boolean)
    )
  );

  const builderKey = JSON.stringify(uniqueBuilders);

  // Automatic continuous scrolling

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

    viewport.scrollLeft = position;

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
        // Automatic scrolling speed
        position += delta * 0.035;

        if (position >= width * 2) {
          position -= width;
        }

        viewport.scrollLeft = position;
      } else {
        position = viewport.scrollLeft;
      }

      animationFrame = requestAnimationFrame(animate);
    }

    animationFrame = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationFrame);
    };
  }, [builderKey]);

  // Keep the slider inside the repeating area

  function normalizeScroll() {
    const viewport = viewportRef.current;
    const list = listRef.current;

    if (!viewport || !list) return;

    const width = list.offsetWidth;

    if (width <= 0) return;

    if (viewport.scrollLeft >= width * 2) {
      viewport.scrollLeft -= width;
    } else if (viewport.scrollLeft <= 1) {
      viewport.scrollLeft += width;
    }
  }

  // Mouse drag

  function handlePointerDown(
    e: React.PointerEvent<HTMLDivElement>
  ) {
    if (e.pointerType !== "mouse" || e.button !== 0) {
      return;
    }

    const viewport = viewportRef.current;

    if (!viewport) return;

    isDragging.current = true;
    hasDragged.current = false;

    startX.current = e.clientX;
    startScroll.current = viewport.scrollLeft;
  }

  function handlePointerMove(
    e: React.PointerEvent<HTMLDivElement>
  ) {
    if (!isDragging.current) return;

    const viewport = viewportRef.current;

    if (!viewport) return;

    const distance = e.clientX - startX.current;

    if (Math.abs(distance) > 5) {
      hasDragged.current = true;

      viewport.classList.add("is-dragging");

      if (!viewport.hasPointerCapture(e.pointerId)) {
        viewport.setPointerCapture(e.pointerId);
      }
    }

    if (hasDragged.current) {
      e.preventDefault();

      viewport.scrollLeft =
        startScroll.current - distance;
    }
  }

  function stopDragging(
    e: React.PointerEvent<HTMLDivElement>
  ) {
    const viewport = viewportRef.current;

    if (!isDragging.current) return;

    isDragging.current = false;

    viewport?.classList.remove("is-dragging");

    if (viewport?.hasPointerCapture(e.pointerId)) {
      viewport.releasePointerCapture(e.pointerId);
    }

    normalizeScroll();

    pauseUntil.current = performance.now() + 2000;
  }

  function handleClickCapture(
    e: React.MouseEvent<HTMLDivElement>
  ) {
    if (hasDragged.current) {
      e.preventDefault();
      e.stopPropagation();

      hasDragged.current = false;
    }
  }

  if (uniqueBuilders.length === 0) {
    return null;
  }

  function renderBuilders(copy: number) {
    return uniqueBuilders.map((builder, index) => (
      <li
        key={`${copy}-${index}-${builder}`}
        className="builder-marquee__item"
      >
        <Link
          href={`/properties?builder=${encodeURIComponent(builder)}`}
          className="builder-marquee__link"
          tabIndex={copy === 1 ? 0 : -1}
          draggable={false}
        >
          {builder}
        </Link>
      </li>
    ));
  }

  return (
    <section className="builder-marquee">

      {/* Section Heading */}

      <div className="mx-auto mb-8 max-w-7xl px-5 text-center">

        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-champagne">
          Our Trusted Partners
        </p>

        <h2 className="font-serif text-3xl text-foreground md:text-4xl">
          Leading Builders & Developers
        </h2>

        <p className="mt-3 text-sm text-foreground/60">
          Discover exceptional properties from trusted developers.
        </p>

      </div>

      {/* Draggable Builder Slider */}

      <div
        ref={viewportRef}
        className="builder-marquee__viewport"

        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={stopDragging}
        onPointerCancel={stopDragging}

        onLostPointerCapture={stopDragging}

        onPointerEnter={() => {
          isHovering.current = true;
        }}

        onPointerLeave={(e) => {
          isHovering.current = false;

          if (!hasDragged.current) {
            stopDragging(e);
          }
        }}

        onFocusCapture={() => {
          isFocused.current = true;
        }}

        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            isFocused.current = false;
          }
        }}

        onTouchStart={() => {
          isTouching.current = true;
          hasDragged.current = false;
        }}

        onTouchEnd={() => {
          isTouching.current = false;
          pauseUntil.current = performance.now() + 2500;
        }}

        onTouchCancel={() => {
          isTouching.current = false;
          pauseUntil.current = performance.now() + 2500;
        }}

        onClickCapture={handleClickCapture}

        onDragStart={(e) => e.preventDefault()}
      >

        <div className="builder-marquee__track">

          <ul
            className="builder-marquee__list"
            aria-hidden="true"
          >
            {renderBuilders(0)}
          </ul>

          <ul
            ref={listRef}
            className="builder-marquee__list"
          >
            {renderBuilders(1)}
          </ul>

          <ul
            className="builder-marquee__list"
            aria-hidden="true"
          >
            {renderBuilders(2)}
          </ul>

        </div>

      </div>

      {/* View All Builders */}

      <div className="mt-8 text-center">

        <Link
          href="/builders"
          className="inline-block rounded-md border border-champagne px-6 py-3 text-sm font-medium text-champagne transition-colors hover:bg-champagne hover:text-charcoal"
        >
          View All Builders
        </Link>

      </div>

    </section>
  );
}