"use client";

import Image from "next/image";
import Link from "next/link";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react";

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

const SPEED = 22;
const RESUME_DELAY = 2200;

export default function CompactBuilderFilter({
  city,
  selectedName,
  allHref,
  builders,
}: Props) {

  const viewport = useRef<HTMLDivElement>(null);
  const firstRow = useRef<HTMLDivElement>(null);

  const [overflow, setOverflow] = useState(false);

  const [reducedMotion, setReducedMotion] =
    useState(true);

  const hovered = useRef(false);
  const focused = useRef(false);
  const pauseUntil = useRef(0);
  const suppressClick = useRef(false);

  const drag = useRef<{
    id: number;
    x: number;
    left: number;
    moved: boolean;
  } | null>(null);

  const inventoryKey = JSON.stringify(
    builders.map((b) => [b.id, b.name])
  );

  const autoScroll = overflow && !reducedMotion;

  const direction = useRef(1);

  // RESPECT REDUCED MOTION

  useEffect(() => {

    const media = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const update = () =>
      setReducedMotion(media.matches);

    update();

    media.addEventListener("change", update);

    return () =>
      media.removeEventListener(
        "change",
        update
      );

  }, []);

  // DETECT HORIZONTAL OVERFLOW

  useEffect(() => {

    const el = viewport.current;
    const row = firstRow.current;

    if (!el || !row) return;

    const update = () =>
      setOverflow(
        row.scrollWidth > el.clientWidth + 1
      );

    const observer = new ResizeObserver(update);

    observer.observe(el);
    observer.observe(row);

    update();

    return () => observer.disconnect();

  }, [inventoryKey]);

  // KEEP SELECTED BUILDER VISIBLE

  useEffect(() => {

    const el = viewport.current;
    const row = firstRow.current;

    if (!el || !row) return;

    const selected =
      row.querySelector<HTMLElement>(
        '[aria-current="page"]'
      );

    el.scrollLeft = selected
      ? Math.max(
          0,
          selected.getBoundingClientRect().left -
            row.getBoundingClientRect().left -
            (el.clientWidth -
              selected.offsetWidth) /
              2
        )
      : 0;

  }, [city, selectedName, inventoryKey]);

  // AUTOMATIC SMOOTH SCROLLING

  useEffect(() => {

    if (!autoScroll) return;

    let frame = 0;
    let previous = 0;
    let fractional = 0;

    const tick = (now: number) => {

      const el = viewport.current;

      const dt = previous
        ? Math.min(now - previous, 50)
        : 0;

      previous = now;

      if (
        el &&
        !hovered.current &&
        !focused.current &&
        !drag.current &&
        now >= pauseUntil.current &&
        !document.hidden
      ) {

        const max = Math.max(
          0,
          el.scrollWidth - el.clientWidth
        );

        if (max > 0) {

          fractional += SPEED * dt / 1000;

          const step = Math.floor(fractional);

          fractional -= step;

          if (step) {

            const next = Math.max(
              0,
              Math.min(
                max,
                el.scrollLeft +
                  step * direction.current
              )
            );

            el.scrollLeft = next;

            if (next >= max - 1) {
              direction.current = -1;
            } else if (next <= 1) {
              direction.current = 1;
            }

          }
        }

      } else {
        fractional = 0;
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);

  }, [autoScroll]);

  // PAUSE DURING INTERACTION

  const pause = () => {
    pauseUntil.current =
      performance.now() + RESUME_DELAY;
  };

  // MANUAL MOUSE DRAG

  function pointerDown(
    e: PointerEvent<HTMLDivElement>
  ) {

    pause();

    suppressClick.current = false;

    if (
      e.pointerType !== "mouse" ||
      e.button !== 0
    ) {
      return;
    }

    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      left: e.currentTarget.scrollLeft,
      moved: false,
    };
  }

  function pointerMove(
    e: PointerEvent<HTMLDivElement>
  ) {

    const d = drag.current;

    if (!d || d.id !== e.pointerId) return;

    const delta = e.clientX - d.x;

    if (!d.moved && Math.abs(delta) < 6) {
      return;
    }

    if (!d.moved) {

      d.moved = true;

      suppressClick.current = true;

      e.currentTarget.setPointerCapture(
        e.pointerId
      );

      e.currentTarget.style.cursor = "grabbing";
    }

    e.preventDefault();

    e.currentTarget.scrollLeft =
      d.left - delta;

    pause();
  }

  function endDrag(
    e: PointerEvent<HTMLDivElement>
  ) {

    if (drag.current?.id === e.pointerId) {

      drag.current = null;

      if (
        e.currentTarget.hasPointerCapture(
          e.pointerId
        )
      ) {
        e.currentTarget.releasePointerCapture(
          e.pointerId
        );
      }

      e.currentTarget.style.cursor = "";
    }

    pause();
  }

  // FULL LOGO BUILDER CARD

  function renderCard(builder: Builder) {

    const selected =
      selectedName === builder.name;

    return (

      <Link
        key={builder.id}
        href={builder.href}
        prefetch={false}
        aria-current={
          selected ? "page" : undefined
        }
        draggable={false}
        title={builder.name}
        className={`flex w-[116px] shrink-0 select-none flex-col items-center justify-start gap-1 rounded-xl border p-2 text-center transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CBAA6C] sm:w-[136px] ${
          selected
            ? "border-[#CBAA6C] bg-[#102238] text-white"
            : "border-border-main bg-white text-[#102238] hover:border-[#CBAA6C]"
        }`}
      >

        {/* FULL ORIGINAL BUILDER LOGO */}

        <div className="relative h-[50px] w-full shrink-0 rounded-md bg-white sm:h-[58px]">

          {builder.logo ? (

            <Image
              src={builder.logo}
              alt={`${builder.name} logo`}
              fill
              sizes="(min-width: 640px) 118px, 98px"
              unoptimized={!builder.optimizeLogo}
              loading="lazy"
              draggable={false}
              style={{
                objectFit: "contain",
                objectPosition: "center",
              }}
              className="pointer-events-none p-0"
            />

          ) : (

            <div className="flex h-full w-full items-center justify-center">

              <span className="font-serif text-2xl font-semibold text-[#102238]">

                {builder.name
                  .charAt(0)
                  .toUpperCase()}

              </span>

            </div>

          )}

        </div>

        {/* COMPLETE BUILDER NAME */}

        <span className="w-full text-[10px] font-semibold leading-[13px] [overflow-wrap:anywhere] sm:text-[11px]">

          {builder.name}

        </span>

      </Link>
    );
  }

  return (

    <nav
      aria-label="Filter properties by builder"
      className="mt-4 min-w-0 sm:mt-5"
    >

      {/* SECTION HEADER */}

      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 sm:mb-2">

        <h2 className="font-serif text-base font-semibold sm:text-lg">

          {city
            ? `Developers in ${city}`
            : "Top Developers"}

        </h2>

        <Link
          href={allHref}
          prefetch={false}
          className={`shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#CBAA6C] sm:text-sm ${
            !selectedName
              ? "text-foreground"
              : "text-brand-green-dark"
          }`}
        >

          All Builders

        </Link>

      </div>

      {/* SCROLLABLE BUILDER LOGOS */}

      <div className="flex min-w-0 items-stretch">

        {builders.length ? (

          <div
            ref={viewport}
            tabIndex={0}
            aria-label="Scrollable builder list"
            className="min-w-0 flex-1 cursor-grab select-none overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#CBAA6C]"

            style={{
              touchAction: "pan-x pan-y",
              WebkitOverflowScrolling: "touch",
            }}

            onMouseEnter={() => {
              hovered.current = true;
            }}

            onMouseLeave={() => {

              hovered.current = false;

              if (
                drag.current &&
                !drag.current.moved
              ) {
                drag.current = null;
              }

              pause();
            }}

            onFocusCapture={() => {
              focused.current = true;
            }}

            onBlurCapture={(e) => {

              if (
                !e.currentTarget.contains(
                  e.relatedTarget as Node | null
                )
              ) {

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

            onDragStart={(e) =>
              e.preventDefault()
            }

            onClickCapture={(e) => {

              if (
                suppressClick.current &&
                e.detail > 0
              ) {

                e.preventDefault();

                e.stopPropagation();

                suppressClick.current = false;
              }

            }}
          >

            <div className="flex w-max">

              <div
                ref={firstRow}
                className="flex shrink-0 gap-2 py-1 pr-2 sm:gap-3 sm:pr-3"
              >

                {builders.map((builder) =>
                  renderCard(builder)
                )}

              </div>

            </div>

          </div>

        ) : (

          <p className="flex flex-1 items-center text-sm text-foreground/80">

            No builders with listed projects
            {city ? ` in ${city}` : ""} yet.

          </p>

        )}

      </div>

    </nav>

  );
}
