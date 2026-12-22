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
      if (saved === "grid" || saved === "list") setView(saved);
    } catch {
      // Browsers can block storage; the filter still works.
    }
  }, []);

  function choose(next: View) {
    setView(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The in-memory preference remains active.
    }
  }

  return (
    <div className="raon-mobile-view min-w-0" data-view={view}>
      {showControls && (
        <div className="mt-3 flex items-center justify-between gap-3 sm:hidden">
          <span className="text-xs font-medium text-foreground/65">View properties as</span>
          <div
            role="group"
            aria-label="Property display layout"
            className="inline-flex rounded-xl border border-border-main bg-card p-1"
          >
            <button
              type="button"
              aria-label="Grid view"
              aria-pressed={view === "grid"}
              title="Grid view"
              onClick={() => choose("grid")}
              className={`flex h-11 w-11 items-center justify-center rounded-lg transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#CBAA6C] ${view === "grid" ? "bg-[#102238] text-[#E4C477]" : "text-foreground"}`}
            >
              <LayoutGrid size={19} strokeWidth={1.8} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="List view"
              aria-pressed={view === "list"}
              title="List view"
              onClick={() => choose("list")}
              className={`flex h-11 w-11 items-center justify-center rounded-lg transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#CBAA6C] ${view === "list" ? "bg-[#102238] text-[#E4C477]" : "text-foreground"}`}
            >
              <List size={21} strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {children}

      {/* Match the existing Tailwind sm breakpoint; desktop cards are untouched.
          Layout hooks belong to PropertyCard, and all overrides are scoped here. */}
      <style>{`
        @media (max-width: 639px) {
          .raon-mobile-view .raon-filter-results {
            margin-top: 14px;
          }
          .raon-mobile-view .raon-filter-results > * + * {
            margin-top: 20px;
          }
          .raon-mobile-view .raon-property-group {
            padding-top: 12px;
          }
          .raon-mobile-view .raon-group-header {
            margin-bottom: 12px;
            gap: 8px;
            padding: 10px;
            border-radius: 12px;
          }
          .raon-mobile-view .raon-group-header > div {
            gap: 10px;
          }
          .raon-mobile-view .raon-group-header h3 {
            font-size: 17px;
          }
          .raon-mobile-view .raon-group-kicker {
            display: none;
          }
          .raon-mobile-view .raon-group-header > a {
            min-height: 44px;
            padding: 6px 10px;
            width: auto;
          }

          .raon-mobile-view .raon-property-grid {
            gap: 10px;
            align-items: stretch;
          }
          .raon-mobile-view[data-view="grid"] .raon-property-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .raon-mobile-view[data-view="list"] .raon-property-grid {
            grid-template-columns: minmax(0, 1fr);
          }

          /* Shared compact card treatment */
          .raon-mobile-view .raon-property-card {
            min-width: 0;
            border-radius: 12px;
          }
          .raon-mobile-view .raon-card-cover {
            aspect-ratio: 4 / 3;
          }
          .raon-mobile-view .raon-card-ribbon {
            padding: 5px 8px;
            min-height: 30px;
            font-size: 10px;
            line-height: 1.25;
            gap: 3px 5px;
          }
          .raon-mobile-view .raon-card-body {
            padding: 9px;
            gap: 7px;
          }
          .raon-mobile-view .raon-card-status {
            gap: 3px;
            font-size: 10px;
            line-height: 1.25;
          }
          .raon-mobile-view .raon-card-status > span:first-child {
            padding: 3px 5px;
          }
          .raon-mobile-view .raon-card-status .raon-card-sale {
            display: none;
          }
          .raon-mobile-view .raon-card-title {
            font-size: 15px;
            line-height: 1.3;
          }
          .raon-mobile-view .raon-card-location {
            margin-top: 4px;
            font-size: 11px;
            line-height: 1.4;
            gap: 3px;
          }
          .raon-mobile-view .raon-card-location svg {
            width: 12px;
            height: 12px;
          }
          .raon-mobile-view .raon-card-bottom {
            gap: 7px;
            padding-top: 0;
          }
          .raon-mobile-view .raon-card-pricing {
            padding: 0;
            background: transparent;
            border: 0;
            border-radius: 0;
          }
          .raon-mobile-view .raon-card-price-label,
          .raon-mobile-view .raon-card-spec-label {
            display: none;
          }
          .raon-mobile-view .raon-card-price {
            font-size: 15px;
            margin-top: 0;
          }
          .raon-mobile-view .raon-card-specs {
            display: flex;
            flex-wrap: wrap;
            gap: 4px 8px;
            margin-top: 5px;
            padding-top: 5px;
          }
          .raon-mobile-view .raon-card-specs > div {
            gap: 3px;
          }
          .raon-mobile-view .raon-card-specs svg {
            width: 13px;
            height: 13px;
          }
          .raon-mobile-view .raon-card-specs p:not(.raon-card-spec-label) {
            font-size: 10px;
            margin-top: 0;
          }
          .raon-mobile-view .raon-card-rera {
            font-size: 9px;
            line-height: 1.4;
          }
          .raon-mobile-view .raon-card-actions {
            grid-template-columns: minmax(0, 1fr);
            gap: 5px;
          }
          .raon-mobile-view .raon-card-actions > a,
          .raon-mobile-view .raon-card-actions > button,
          .raon-mobile-view .raon-card-actions > div > button {
            width: 100%;
            min-width: 0;
            min-height: 44px;
            padding: 5px 6px;
            font-size: 11px;
            line-height: 1.2;
            white-space: normal;
            overflow-wrap: anywhere;
          }
          .raon-mobile-view .raon-card-actions > a > svg {
            display: none;
          }

          /* Horizontal phone list: one card per row, cover on the left. */
          .raon-mobile-view[data-view="list"] .raon-property-card {
            display: grid;
            grid-template-columns: minmax(0, 35%) minmax(0, 1fr);
            grid-template-rows: auto 1fr;
          }
          .raon-mobile-view[data-view="list"] .raon-card-cover {
            grid-column: 1;
            grid-row: 1 / 3;
            aspect-ratio: auto;
            min-height: 160px;
          }
          .raon-mobile-view[data-view="list"] .raon-card-ribbon {
            grid-column: 2;
            grid-row: 1;
            align-self: stretch;
          }
          .raon-mobile-view[data-view="list"] .raon-card-body {
            grid-column: 2;
            grid-row: 2;
          }
          .raon-mobile-view[data-view="list"] .raon-card-title {
            font-size: 16px;
          }
        }

        @media (min-width: 390px) and (max-width: 639px) {
          .raon-mobile-view[data-view="list"] .raon-card-actions {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        /* Extremely narrow devices: keep information legible rather than
           squeezing two cards below a usable width. */
        @media (max-width: 319px) {
          .raon-mobile-view[data-view="grid"] .raon-property-grid {
            grid-template-columns: minmax(0, 1fr);
          }
        }
      `}</style>
    </div>
  );
}
