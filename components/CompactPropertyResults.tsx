
"use client";

import { LayoutGrid, List } from "lucide-react";

import {
  useEffect,
  useState,
  useTransition,
  type ReactNode,
} from "react";

import { useRouter } from "next/navigation";

import {
  buildPropertyHref,
  type PropertyFilters,
} from "@/lib/propertyDiscoveryFilters";

type Props = {
  children: ReactNode;
  city: string;
  builder: string;
  filters: PropertyFilters;
  count: number;
};

export default function CompactPropertyResults({
  children,
  city,
  builder,
  filters,
  count,
}: Props) {

  const [view, setView] = useState<
    "grid" | "list"
  >("grid");

  const [pending, start] = useTransition();

  const router = useRouter();

  // RESTORE SAVED VIEW PREFERENCE

  useEffect(() => {

    try {

      const savedView = localStorage.getItem(
        "raon-properties-mobile-view"
      );

      if (
        savedView === "grid" ||
        savedView === "list"
      ) {
        setView(savedView);
      }

    } catch {}

  }, []);

  // CHANGE GRID OR LIST VIEW

  function choose(value: "grid" | "list") {

    setView(value);

    try {

      localStorage.setItem(
        "raon-properties-mobile-view",
        value
      );

    } catch {}
  }

  return (

    <div
      className="raon-discovery-results"
      data-view={view}
    >

      {/* PROPERTY RESULTS HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-2">

        <div className="min-w-0">

          <h2
            id="available-properties"
            className="scroll-mt-32 font-serif text-xl font-semibold text-foreground sm:text-3xl"
          >

            Available Properties

          </h2>

          {/* PROPERTY COUNT */}

          <p className="text-xs text-foreground/65 sm:text-sm">

            {count}{" "}

            {count === 1
              ? "property"
              : "properties"}

            {city
              ? ` in ${
                  city === "Bengaluru"
                    ? "Bangalore"
                    : city
                }`
              : ""}

          </p>

        </div>

        {/* SORT AND DISPLAY OPTIONS */}

        {count > 0 && (

          <div className="flex items-center gap-1.5">

            {/* SORT DROPDOWN */}

            <select
              aria-label="Sort properties within each builder"
              disabled={pending}
              value={filters.sort}
              onChange={(e) =>
                start(() =>
                  router.push(
                    buildPropertyHref(
                      city,
                      builder,
                      {
                        ...filters,
                        sort: e.target.value,
                      }
                    ),
                    { scroll: false }
                  )
                )
              }
              className="h-9 min-w-0 rounded-md border border-border-main bg-card px-1.5 text-xs text-foreground"
            >

              <option value="">
                By Builder
              </option>

              <option value="newest">
                Newest
              </option>

              <option value="price_asc">
                Price ↑ (by builder)
              </option>

              <option value="price_desc">
                Price ↓ (by builder)
              </option>

            </select>

            {/* GRID AND LIST VIEW BUTTONS */}

            <div
              role="group"
              aria-label="Display layout"
              className="flex rounded-md border border-border-main bg-card p-0.5"
            >

              {(
                [
                  ["grid", LayoutGrid],
                  ["list", List],
                ] as const
              ).map(([value, Icon]) => (

                <button
                  key={value}
                  type="button"
                  onClick={() => choose(value)}
                  aria-label={
                    value === "grid"
                      ? "Grid view"
                      : "List view"
                  }
                  aria-pressed={view === value}
                  className={`grid h-8 w-8 place-items-center rounded transition-colors ${
                    view === value
                      ? "bg-[#102238] text-white"
                      : "text-foreground"
                  }`}
                >

                  <Icon size={16} />

                </button>

              ))}

            </div>

          </div>

        )}

      </div>

      {/* PROPERTY RESULTS */}

      {children}

      {/* GRID AND LIST VIEW STYLING */}

      <style>{`

        .raon-discovery-results[data-view="list"]
        .raon-property-grid {
          grid-template-columns:
            minmax(0, 1fr);
        }

        .raon-discovery-results[data-view="list"]
        .raon-property-card {
          display: grid;

          grid-template-columns:
            minmax(0, 36%)
            minmax(0, 1fr);

          grid-template-rows:
            auto 1fr;
        }

        .raon-discovery-results[data-view="list"]
        .raon-card-cover {
          grid-column: 1;
          grid-row: 1 / 3;
          aspect-ratio: auto;
          min-height: 180px;
        }

        .raon-discovery-results[data-view="list"]
        .raon-card-ribbon {
          grid-column: 2;
          grid-row: 1;
        }

        .raon-discovery-results[data-view="list"]
        .raon-card-body {
          grid-column: 2;
          grid-row: 2;
        }

        .raon-discovery-results[data-view="list"]
        .raon-compact-cover-price {
          display: none;
        }

        .raon-discovery-results[data-view="list"]
        .raon-card-price {
          position: static;
          width: auto;
          height: auto;
          padding: 0;
          margin: 0;
          overflow: visible;
          clip: auto;
          white-space: normal;
        }

        /* MOBILE RESPONSIVE LAYOUT */

        @media (max-width: 639px) {

          .raon-discovery-results[data-view="grid"]
          .raon-property-grid {
            grid-template-columns:
              minmax(0, 1fr);
          }

          .raon-discovery-results[data-view="list"]
          .raon-card-title {
            font-size: 16px;
          }

          .raon-discovery-results[data-view="list"]
          .raon-card-body {
            padding: 8px;
          }

          .raon-discovery-results[data-view="list"]
          .raon-card-actions {
            grid-template-columns:
              minmax(0, 1fr);

            gap: 5px;
          }

          .raon-discovery-results[data-view="list"]
          .raon-card-specs {
            grid-template-columns:
              minmax(0, 1fr);
          }

        }

      `}</style>

    </div>

  );
}
