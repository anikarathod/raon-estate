
"use client";

import { useRouter } from "next/navigation";
import {
  useState,
  useTransition,
  type FormEvent,
} from "react";

import {
  Search,
  SlidersHorizontal,
  MapPin,
  Building2,
  X,
} from "lucide-react";

import {
  BUDGETS,
  BHKS,
  POSSESSIONS,
  EMPTY_FILTERS,
  buildPropertyHref,
  type PropertyFilters,
} from "@/lib/propertyDiscoveryFilters";

const CITIES = [
  ["", "All Cities"],
  ["Hyderabad", "Hyderabad"],
  ["Goa", "Goa"],
  ["Bengaluru", "Bangalore"],
] as const;

type Options = readonly (
  readonly [string, string]
)[];

// REUSABLE FILTER FIELD

function Field({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Options;
  onChange: (value: string) => void;
}) {
  return (
    <label className="min-w-0">

      <span className="mb-1 block text-[11px] font-medium text-foreground/65">
        {label}
      </span>

      <select
        value={value}
        onChange={(e) =>
          onChange(e.target.value)
        }
        className="h-10 w-full min-w-0 rounded-lg border border-border-main bg-background px-2 text-sm text-foreground focus:outline-2 focus:outline-[#CBAA6C]"
      >
        {options.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>

    </label>
  );
}

// PROPERTY DISCOVERY BAR

export default function PropertyDiscoveryBar({
  city,
  builder,
  filters,
}: {
  city: string;
  builder: string;
  filters: PropertyFilters;
}) {
  const router = useRouter();

  const [pending, transition] = useTransition();

  const [query, setQuery] = useState(filters.q);

  const [open, setOpen] = useState(false);

  const [draft, setDraft] = useState(filters);

  const count = [
    filters.budget,
    filters.bhk,
    filters.possession,
  ].filter(Boolean).length;

  // UPDATE FILTERS

  function navigate(
    nextCity: string,
    next: PropertyFilters,
    nextBuilder = builder
  ) {
    transition(() =>
      router.push(
        buildPropertyHref(
          nextCity,
          nextBuilder,
          next
        ),
        { scroll: false }
      )
    );
  }

  // SEARCH PROPERTIES

  function search(e: FormEvent) {
    e.preventDefault();

    navigate(
      city,
      {
        ...filters,
        q: query.trim().slice(0, 120),
      },
      ""
    );
  }

  return (
    <div
      className="mt-3 rounded-xl border border-border-main bg-card p-2.5 shadow-sm sm:mt-5 sm:p-3"
      aria-busy={pending}
    >

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(220px,1.6fr)_minmax(130px,1fr)_minmax(150px,1fr)_auto] sm:items-end">

        {/* SEARCH BAR */}

        <form
          onSubmit={search}
          className="col-span-2 flex h-11 min-w-0 items-center gap-2 rounded-lg border border-border-main bg-background px-2.5 sm:col-span-1"
        >

          <Search
            size={18}
            className="shrink-0 text-[#A88949]"
            aria-hidden="true"
          />

          <input
            value={query}
            onChange={(e) =>
              setQuery(e.target.value)
            }
            aria-label="Search project, locality or builder"
            placeholder="Search projects or localities"
            maxLength={120}
            className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-foreground/50"
          />

          <button
            type="submit"
            disabled={pending}
            aria-label="Search"
            className="rounded-md bg-[#102238] px-3 py-1.5 text-xs font-semibold text-white"
          >
            Search
          </button>

        </form>

        {/* CITY SELECTION */}

        <label className="flex h-11 min-w-0 items-center gap-2 rounded-lg border border-border-main bg-background px-2">

          <MapPin
            size={16}
            className="shrink-0 text-[#A88949]"
            aria-hidden="true"
          />

          <span className="sr-only">
            City
          </span>

          <select
            aria-label="City"
            value={city}
            disabled={pending}
            onChange={(e) =>
              navigate(
                e.target.value,
                {
                  ...filters,
                  q: query.trim(),
                },
                ""
              )
            }
            className="w-full min-w-0 bg-transparent text-sm font-medium text-foreground"
          >

            {CITIES.map(([id, label]) => (
              <option
                className="bg-card text-foreground"
                value={id}
                key={id}
              >
                {label}
              </option>
            ))}

          </select>

        </label>

        {/* PROPERTY TYPE */}

        <label className="flex h-11 min-w-0 items-center gap-2 rounded-lg border border-border-main bg-background px-2">

          <Building2
            size={16}
            className="shrink-0 text-[#A88949]"
            aria-hidden="true"
          />

          <span className="sr-only">
            Property type
          </span>

          <select
            aria-label="Property type"
            value={filters.type}
            disabled={pending}
            onChange={(e) =>
              navigate(
                city,
                {
                  ...filters,
                  q: query.trim(),
                  type: e.target.value,
                },
                ""
              )
            }
            className="w-full min-w-0 bg-transparent text-sm font-medium text-foreground"
          >

            {[
              ["", "All Types"],
              ["residential", "Residential"],
              ["commercial", "Commercial"],
            ].map(([id, label]) => (
              <option
                className="bg-card text-foreground"
                value={id}
                key={id}
              >
                {label}
              </option>
            ))}

          </select>

        </label>

        {/* ADVANCED FILTER BUTTON */}

        <div className="col-span-2 flex items-center justify-between gap-2 sm:col-span-1">

          <button
            type="button"
            aria-expanded={open}
            aria-controls="property-advanced-filters"
            onClick={() => {
              if (!open) {
                setDraft(filters);
              }

              setOpen(!open);
            }}
            className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-border-main px-3 text-sm font-semibold hover:border-[#A88949] sm:h-11"
          >

            <SlidersHorizontal
              size={16}
              aria-hidden="true"
            />

            Filters
            {count > 0 ? ` (${count})` : ""}

          </button>

          {pending && (
            <span
              role="status"
              className="text-xs"
            >
              Updating…
            </span>
          )}

        </div>

      </div>

      {/* EXPANDABLE ADVANCED FILTERS */}

      {open && (
        <div
          id="property-advanced-filters"
          className="mt-3 border-t border-border-main pt-3"
        >

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">

            <Field
              label="Budget"
              value={draft.budget}
              options={[
                ["", "Any Budget"],
                ...BUDGETS,
              ]}
              onChange={(budget) =>
                setDraft((d) => ({
                  ...d,
                  budget,
                }))
              }
            />

            <Field
              label="BHK"
              value={draft.bhk}
              options={[
                ["", "Any BHK"],
                ...BHKS,
              ]}
              onChange={(bhk) =>
                setDraft((d) => ({
                  ...d,
                  bhk,
                }))
              }
            />

            <Field
              label="Possession"
              value={draft.possession}
              options={[
                ["", "Any Status"],
                ...POSSESSIONS,
              ]}
              onChange={(possession) =>
                setDraft((d) => ({
                  ...d,
                  possession,
                }))
              }
            />

          </div>

          {/* APPLY AND CLEAR */}

          <div className="mt-3 flex justify-end gap-2">

            <button
              type="button"
              onClick={() => {
                const next = {
                  ...filters,
                  budget: "",
                  bhk: "",
                  possession: "",
                };

                setDraft(next);
                setOpen(false);

                navigate(city, next);
              }}
              className="rounded-lg border border-border-main px-3 py-2 text-sm"
            >
              Clear
            </button>

            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setOpen(false);

                navigate(city, {
                  ...draft,
                  q: query.trim(),
                });
              }}
              className="rounded-lg bg-[#075C1A] px-4 py-2 text-sm font-semibold text-white"
            >
              Apply Filters
            </button>

          </div>

        </div>
      )}

      {/* ACTIVE FILTERS AND RESET */}

      {(city ||
        builder ||
        Object.values(filters).some(Boolean)) && (
        <div className="mt-2 flex items-center justify-between gap-2 text-xs text-foreground/70">

          <span className="min-w-0 break-words">

            {filters.q
              ? `Search: ${filters.q}`
              : ""}

            {builder ? ` · ${builder}` : ""}

          </span>

          <button
            type="button"
            onClick={() => {
              setQuery("");
              setOpen(false);

              navigate(
                "",
                EMPTY_FILTERS,
                ""
              );
            }}
            className="flex shrink-0 items-center gap-1 font-semibold text-brand-green-dark"
          >

            <X size={13} />

            Reset all

          </button>

        </div>
      )}

    </div>
  );
}
