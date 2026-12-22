"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";

type Builder = {
  id: string;
  name: string;
  logo: string | null;
  optimizeLogo: boolean;
  href: string;
};

type Props = {
  city: string;
  selectedName: string;
  allHref: string;
  builders: Builder[];
};

const SPEED = 22; // pixels per second
const RESUME_DELAY = 2200;

export default function BuilderFilter({
  city, selectedName, allHref, builders,
}: Props) {
  const viewport = useRef<HTMLDivElement>(null);
  const firstRow = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const hovered = useRef(false);
  const focused = useRef(false);
  const pauseUntil = useRef(0);
  const suppressClick = useRef(false);
  const drag = useRef<{
    id: number; x: number; left: number; moved: boolean;
  } | null>(null);
  const inventoryKey = JSON.stringify(builders.map(b => [b.id, b.name]));

  const looping = overflow && !reducedMotion && !selectedName;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const el = viewport.current;
    const row = firstRow.current;
    if (!el || !row) return;
    const update = () => setOverflow(row.scrollWidth > el.clientWidth + 1);
    const observer = new ResizeObserver(update);
    observer.observe(el);
    observer.observe(row);
    update();
    return () => observer.disconnect();
  }, [inventoryKey]);

  // Keep the selected developer visible without scrolling the entire page.
  useEffect(() => {
    const el = viewport.current;
    const row = firstRow.current;
    if (!el || !row) return;
    const selected = row.querySelector<HTMLElement>('[aria-current="page"]');
    el.scrollLeft = selected
      ? Math.max(0, selected.getBoundingClientRect().left -
          row.getBoundingClientRect().left - (el.clientWidth - selected.offsetWidth) / 2)
      : 0;
  }, [city, selectedName, inventoryKey]);

  useEffect(() => {
    if (!looping) return;
    let frame = 0;
    let previous = 0;
    let fractional = 0;

    const tick = (now: number) => {
      const el = viewport.current;
      const row = firstRow.current;
      const dt = previous ? Math.min(now - previous, 50) : 0;
      previous = now;
      if (
        el && row && !hovered.current && !focused.current &&
        !drag.current && now >= pauseUntil.current && !document.hidden
      ) {
        fractional += SPEED * dt / 1000;
        const step = Math.floor(fractional);
        fractional -= step;
        const period = row.offsetWidth;
        if (period > el.clientWidth && step > 0) {
          let next = el.scrollLeft + step;
          if (next >= period) next %= period;
          el.scrollLeft = next;
        }
      } else {
        fractional = 0;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [looping]);

  useEffect(() => {
    const el = viewport.current;
    const row = firstRow.current;
    if (!el || !row) return;
    if (looping && el.scrollLeft >= row.offsetWidth) {
      el.scrollLeft %= row.offsetWidth;
    }
  }, [looping, inventoryKey]);

  const pause = () => {
    pauseUntil.current = performance.now() + RESUME_DELAY;
  };

  function pointerDown(e: PointerEvent<HTMLDivElement>) {
    pause();
    suppressClick.current = false;
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    drag.current = { id: e.pointerId, x: e.clientX, left: e.currentTarget.scrollLeft, moved: false };
  }

  function pointerMove(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const delta = e.clientX - d.x;
    if (!d.moved && Math.abs(delta) < 6) return;
    if (!d.moved) {
      d.moved = true;
      suppressClick.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.style.cursor = "grabbing";
    }
    e.preventDefault();
    e.currentTarget.scrollLeft = d.left - delta;
    pause();
  }

  function endDrag(e: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id === e.pointerId) {
      drag.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      e.currentTarget.style.cursor = "";
    }
    pause();
  }

  function renderCard(builder: Builder, duplicate = false) {
    const selected = selectedName === builder.name;
    return (
      <Link
        key={builder.id}
        href={builder.href}
        prefetch={false}
        aria-current={selected ? "page" : undefined}
        tabIndex={duplicate ? -1 : undefined}
        draggable={false}
        className={`group flex h-[72px] w-[104px] shrink-0 select-none flex-col items-center
          justify-center gap-1 rounded-xl border px-1.5 py-1.5 text-center transition-colors
          focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2
          focus-visible:outline-[#CBAA6C] sm:h-[112px] sm:w-[152px] sm:gap-2 sm:px-3 sm:py-2.5
          ${selected
            ? "border-[#CBAA6C] bg-[#102238] text-white ring-1 ring-[#CBAA6C]"
            : "border-border-main bg-white text-[#102238] hover:border-[#CBAA6C] hover:bg-[#F9F5EC]"}`}
      >
        <div className="relative flex h-8 w-full shrink-0 items-center justify-center overflow-hidden rounded-md bg-white sm:h-12">
          {builder.logo ? (
            <Image
              src={builder.logo}
              alt=""
              fill
              sizes="128px"
              unoptimized={!builder.optimizeLogo}
              loading="lazy"
              draggable={false}
              className="pointer-events-none object-contain p-1.5"
            />
          ) : (
            <span className="font-serif text-2xl font-semibold text-[#102238]">
              {builder.name.charAt(0).toUpperCase()}
            </span>
          )}
        </div>
        <span className="line-clamp-2 text-[10px] font-semibold leading-4 [overflow-wrap:anywhere] sm:text-xs">
          {builder.name}
        </span>
      </Link>
    );
  }

  return (
    <nav aria-label="Filter properties by builder" className="mt-4 min-w-0 rounded-2xl border border-border-main bg-card p-3 sm:mt-6 sm:p-6">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 sm:mb-4">
        <h2 className="font-serif text-base font-semibold sm:text-2xl">
          {city ? `Explore Builders in ${city}` : "Explore Builders"}
        </h2>
        <Link
          href={allHref}
          prefetch={false}
          className={`shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#CBAA6C] sm:text-sm ${
            !selectedName ? "text-[#102238]" : "text-brand-green-dark"
          }`}
        >
          All Builders
        </Link>
      </div>
      {overflow && (
        <p className="mb-2 text-[10px] text-foreground/60 sm:text-xs">Swipe or drag to explore</p>
      )}

      <div className="flex min-w-0 items-stretch">
        {builders.length ? (
          <div
            ref={viewport}
            tabIndex={0}
            aria-label="Scrollable builder list"
            className="min-w-0 flex-1 overflow-x-auto overscroll-x-contain cursor-grab select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#CBAA6C]"
            style={{ touchAction: "pan-x pan-y", WebkitOverflowScrolling: "touch" }}
            onMouseEnter={() => { hovered.current = true; }}
            onMouseLeave={() => {
              hovered.current = false;
              if (drag.current && !drag.current.moved) drag.current = null;
              pause();
            }}
            onFocusCapture={() => { focused.current = true; }}
            onBlurCapture={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                focused.current = false;
                pause();
              }
            }}
            onPointerDown={pointerDown}
            onPointerMove={pointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onLostPointerCapture={endDrag}
            onWheel={pause}
            onTouchStart={pause}
            onTouchMove={pause}
            onTouchEnd={pause}
            onDragStart={(e) => e.preventDefault()}
            onClickCapture={(e) => {
              if (suppressClick.current && e.detail > 0) {
                e.preventDefault();
                e.stopPropagation();
                suppressClick.current = false;
              }
            }}
          >
            <div className="flex w-max">
              <div ref={firstRow} className="flex shrink-0 gap-2 py-1 pr-2 sm:gap-3 sm:pr-3">
                {builders.map((builder) => renderCard(builder))}
              </div>
              {looping && (
                <div aria-hidden="true" className="flex shrink-0 gap-2 py-1 pr-2 sm:gap-3 sm:pr-3">
                  {builders.map((builder) => renderCard(builder, true))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="flex flex-1 items-center text-sm text-foreground/60">
            No builders with listed projects{city ? ` in ${city}` : ""} yet.
          </p>
        )}
      </div>
    </nav>
  );
}
