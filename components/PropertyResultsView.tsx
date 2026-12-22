
"use client";

import { LayoutGrid, List } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

type View = "grid" | "list";

const STORAGE_KEY = "raon-properties-mobile-view";

export default function PropertyResultsView({
  children,
  showControls = true,
}: {
  children: ReactNode;
  showControls?: boolean;
}) {
  const [view, setView] = useState<View>("grid");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);

      if (saved === "grid" || saved === "list") {
        setView(saved);
      }
    } catch {
      // Storage may be unavailable.
    }
  }, []);

  function choose(next: View) {
    setView(next);

    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Keep the selected view in memory.
    }
  }

  return (
    <div
      className="raon-mobile-view min-w-0 w-full"
      data-view={view}
    >
      {showControls && (
        <div className="mt-4 flex items-center justify-between gap-3 sm:hidden">
          <span className="text-xs font-medium text-foreground/65">
            View properties as
          </span>

          <div
            role="group"
            aria-label="Property display layout"
            className="inline-flex shrink-0 rounded-xl border border-border-main bg-card p-1"
          >
            <button
              type="button"
              aria-label="Grid view"
              aria-pressed={view === "grid"}
              onClick={() => choose("grid")}
              className={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#CBAA6C] ${
                view === "grid"
                  ? "bg-[#102238] text-[#E4C477]"
                  : "text-foreground"
              }`}
            >
              <LayoutGrid size={19} strokeWidth={1.8} />
            </button>

            <button
              type="button"
              aria-label="List view"
              aria-pressed={view === "list"}
              onClick={() => choose("list")}
              className={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#CBAA6C] ${
                view === "list"
                  ? "bg-[#102238] text-[#E4C477]"
                  : "text-foreground"
              }`}
            >
              <List size={20} strokeWidth={1.8} />
            </button>
          </div>
        </div>
      )}

      {children}

      <style>{`
        /* MOBILE ONLY — desktop styles remain unchanged */
        @media (max-width: 639px) {

          .raon-mobile-view {
            width: 100%;
            min-width: 0;
          }

          .raon-mobile-view .raon-filter-results {
            margin-top: 16px;
          }

          .raon-mobile-view .raon-filter-results > * + * {
            margin-top: 24px;
          }

          .raon-mobile-view .raon-property-group {
            width: 100%;
            min-width: 0;
            padding-top: 14px;
          }

          /* COMPACT BUILDER HEADER */

          .raon-mobile-view .raon-group-header {
            margin-bottom: 14px;
            gap: 10px;
            padding: 12px;
            border-radius: 14px;
          }

          .raon-mobile-view .raon-group-header > div {
            min-width: 0;
            gap: 12px;
          }

          .raon-mobile-view .raon-group-header h3 {
            font-size: 18px;
            line-height: 1.3;
          }

          .raon-mobile-view .raon-group-kicker {
            display: none;
          }

          .raon-mobile-view .raon-group-header > a {
            min-height: 40px;
            padding: 8px 12px;
            font-size: 12px;
          }

          /* FULL-WIDTH MOBILE PROPERTY CARDS */

          .raon-mobile-view .raon-property-grid,
          .raon-mobile-view[data-view="grid"] .raon-property-grid,
          .raon-mobile-view[data-view="list"] .raon-property-grid {
            display: grid;
            grid-template-columns: minmax(0, 1fr);
            gap: 16px;
            width: 100%;
            min-width: 0;
            align-items: stretch;
          }

          .raon-mobile-view .raon-property-grid > li {
            width: 100%;
            min-width: 0;
            max-width: none;
          }

          /* PROPERTY CARD */

          .raon-mobile-view .raon-property-card {
            display: flex;
            flex-direction: column;
            width: 100%;
            max-width: none;
            min-width: 0;
            height: 100%;
            overflow: hidden;
            border-radius: 16px;
          }

          /* PROPERTY IMAGE */

          .raon-mobile-view .raon-card-cover {
            display: block;
            width: 100%;
            height: auto;
            aspect-ratio: 16 / 10;
            min-height: 0;
            flex-shrink: 0;
          }

          /* IMAGE LABEL */

          .raon-mobile-view .raon-card-ribbon {
            min-height: 32px;
            padding: 7px 12px;
            gap: 6px;
            font-size: 11px;
            line-height: 1.3;
          }

          /* CARD CONTENT */

          .raon-mobile-view .raon-card-body {
            display: flex;
            flex-direction: column;
            flex: 1;
            min-width: 0;
            padding: 14px;
            gap: 10px;
          }

          /* STATUS */

          .raon-mobile-view .raon-card-status {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 6px;
            font-size: 11px;
          }

          .raon-mobile-view .raon-card-status > span:first-child {
            padding: 5px 8px;
          }

          .raon-mobile-view .raon-card-status .raon-card-sale {
            display: none;
          }

          /* PROPERTY TITLE */

          .raon-mobile-view .raon-card-title {
            font-size: 21px;
            line-height: 1.3;
            overflow-wrap: anywhere;
          }

          /* LOCATION */

          .raon-mobile-view .raon-card-location {
            margin-top: 5px;
            gap: 5px;
            font-size: 13px;
            line-height: 1.5;
          }

          .raon-mobile-view .raon-card-location svg {
            width: 15px;
            height: 15px;
            flex-shrink: 0;
          }

          /* BOTTOM INFORMATION */

          .raon-mobile-view .raon-card-bottom {
            display: flex;
            flex-direction: column;
            gap: 12px;
            padding-top: 0;
            margin-top: auto;
          }

          /* PRICE */

          .raon-mobile-view .raon-card-pricing {
            padding: 12px;
            border-radius: 12px;
          }

          .raon-mobile-view .raon-card-price-label {
            font-size: 10px;
          }

          .raon-mobile-view .raon-card-price {
            margin-top: 3px;
            font-size: 23px;
            line-height: 1.3;
            overflow-wrap: anywhere;
          }

          /* PROPERTY SPECIFICATIONS */

          .raon-mobile-view .raon-card-specs {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
            margin-top: 10px;
            padding-top: 10px;
          }

          .raon-mobile-view .raon-card-specs > div {
            min-width: 0;
            gap: 5px;
          }

          .raon-mobile-view .raon-card-specs svg {
            width: 15px;
            height: 15px;
          }

          .raon-mobile-view .raon-card-spec-label {
            font-size: 10px;
          }

          .raon-mobile-view .raon-card-specs p:not(.raon-card-spec-label) {
            font-size: 12px;
            line-height: 1.4;
            overflow-wrap: anywhere;
          }

          /* RERA */

          .raon-mobile-view .raon-card-rera {
            font-size: 11px;
            line-height: 1.4;
            overflow-wrap: anywhere;
          }

          /* ACTION BUTTONS */

          .raon-mobile-view .raon-card-actions {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
            width: 100%;
          }

          .raon-mobile-view .raon-card-actions > a,
          .raon-mobile-view .raon-card-actions > button,
          .raon-mobile-view .raon-card-actions > div > button {
            width: 100%;
            min-width: 0;
            min-height: 46px;
            padding: 10px 8px;
            font-size: 12px;
            line-height: 1.3;
            white-space: normal;
            overflow-wrap: anywhere;
          }

          /* GRID VIEW — NORMAL FULL-WIDTH CARDS */

          .raon-mobile-view[data-view="grid"] .raon-property-card {
            display: flex;
            flex-direction: column;
          }

          /* LIST VIEW — COMPACT FULL-WIDTH CARDS */

          .raon-mobile-view[data-view="list"] .raon-property-card {
            display: flex;
            flex-direction: column;
          }

          .raon-mobile-view[data-view="list"] .raon-card-cover {
            aspect-ratio: 16 / 8;
          }

          .raon-mobile-view[data-view="list"] .raon-card-body {
            padding: 12px 14px;
            gap: 8px;
          }

          .raon-mobile-view[data-view="list"] .raon-card-title {
            font-size: 19px;
          }

          .raon-mobile-view[data-view="list"] .raon-card-pricing {
            padding: 10px;
          }

          .raon-mobile-view[data-view="list"] .raon-card-price {
            font-size: 20px;
          }

          .raon-mobile-view[data-view="list"] .raon-card-actions {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        /* EXTRA SMALL PHONES */

        @media (max-width: 359px) {
          .raon-mobile-view .raon-card-body {
            padding: 11px;
          }

          .raon-mobile-view .raon-card-title {
            font-size: 19px;
          }

          .raon-mobile-view .raon-card-price {
            font-size: 20px;
          }

          .raon-mobile-view .raon-card-actions {
            gap: 7px;
          }

          .raon-mobile-view .raon-card-actions > a,
          .raon-mobile-view .raon-card-actions > button,
          .raon-mobile-view .raon-card-actions > div > button {
            font-size: 11px;
          }
        }
      `}</style>
    </div>
  );
}
