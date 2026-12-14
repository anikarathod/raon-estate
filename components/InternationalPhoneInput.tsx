
"use client";

import { useEffect, useId, useRef, useState } from "react";

import {
  getCountries,
  getCountryCallingCode,
  type CountryCode,
} from "libphonenumber-js/max";

// Generate all supported countries in alphabetical order

const names = new Intl.DisplayNames(["en"], {
  type: "region",
});

const countries = getCountries()
  .map((code) => ({
    code,
    name: names.of(code) || code,
    dial: `+${getCountryCallingCode(code)}`,
    flag: String.fromCodePoint(
      ...Array.from(
        code,
        (c) => 127397 + c.charCodeAt(0)
      )
    ),
  }))
  .sort((a, b) =>
    a.name.localeCompare(b.name, "en")
  );

type Props = {
  id: string;
  country: CountryCode;
  onCountryChange: (country: CountryCode) => void;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

export default function InternationalPhoneInput({
  id,
  country,
  onCountryChange,
  value,
  onChange,
  disabled,
}: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const listId = useId();

  const selected = countries.find(
    (c) => c.code === country
  )!;

  const query = search.trim().toLowerCase();

  const filtered = countries.filter(
    (c) =>
      c.name.toLowerCase().includes(query) ||
      c.dial.includes(query) ||
      c.code.toLowerCase() === query
  );

  // Close dropdown when clicking outside

  useEffect(() => {
    if (!open) return;

    searchRef.current?.focus();

    function outside(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener(
      "pointerdown",
      outside
    );

    return () =>
      document.removeEventListener(
        "pointerdown",
        outside
      );
  }, [open]);

  function close() {
    setOpen(false);
    setSearch("");
    trigger.current?.focus();
  }

  return (
    <div
      ref={root}
      className="relative"
      onBlur={(e) => {
        if (
          !e.currentTarget.contains(
            e.relatedTarget as Node | null
          )
        ) {
          setOpen(false);
        }
      }}
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          close();
        }
      }}
    >
      {/* Main phone input */}

      <div className="flex rounded-xl border border-[#E5DFD3] bg-white focus-within:border-[#087D23] focus-within:ring-2 focus-within:ring-[#087D23]/10">

        {/* Country selector */}

        <button
          ref={trigger}
          type="button"
          disabled={disabled}
          aria-label={`Country code: ${selected.name} ${selected.dial}`}
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => {
            setSearch("");
            setOpen((v) => !v);
          }}
          className="flex shrink-0 items-center gap-2 rounded-l-xl border-r border-[#E5DFD3] px-3 text-sm font-semibold hover:bg-[#F7F4ED]"
        >
          <span aria-hidden="true">
            {selected.flag}
          </span>

          <span>{selected.dial}</span>

          <svg
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="m2 4 4 4 4-4"
              stroke="currentColor"
              strokeWidth="1.5"
            />
          </svg>
        </button>

        {/* Mobile number */}

        <input
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          required
          disabled={disabled}
          value={value}
          onChange={(e) =>
            onChange(
              e.target.value
                .replace(/[^\d\s()-]/g, "")
                .slice(0, 30)
            )
          }
          placeholder="Enter mobile number"
          className="min-w-0 flex-1 rounded-r-xl bg-white px-3 py-3 text-sm outline-none"
        />

      </div>

      {/* Searchable country dropdown */}

      {open && !disabled && (
        <div
          id={listId}
          className="mt-2 rounded-xl border border-[#E5DFD3] bg-white p-2 shadow-lg"
        >
          <input
            ref={searchRef}
            type="search"
            aria-label="Search country or dialling code"
            placeholder="Search country or code..."
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
              }
            }}
            className="w-full rounded-lg border border-[#E5DFD3] px-3 py-2 text-sm outline-none focus:border-[#087D23]"
          />

          {/* Alphabetical country list */}

          <div
            className="mt-2 max-h-56 overflow-y-auto overscroll-contain"
            role="group"
            aria-label="Countries and territories"
          >
            {filtered.map((c) => (
              <button
                key={c.code}
                type="button"
                aria-pressed={country === c.code}
                onClick={() => {
                  onCountryChange(c.code);
                  close();
                }}
                className={`flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[#F7F4ED] ${
                  country === c.code
                    ? "bg-[#E8F5E9]"
                    : ""
                }`}
              >
                <span aria-hidden="true">
                  {c.flag}
                </span>

                <span className="min-w-0 flex-1">
                  {c.name}
                </span>

                <span className="shrink-0 text-[#687085]">
                  {c.dial}
                </span>

                {country === c.code && (
                  <span
                    className="text-[#087D23]"
                    aria-hidden="true"
                  >
                    ✓
                  </span>
                )}
              </button>
            ))}

            {!filtered.length && (
              <p className="p-3 text-sm text-[#687085]">
                No matching countries.
              </p>
            )}
          </div>
        </div>
      )}

      <p className="mt-2 text-xs text-[#687085]">
        International mobile numbers accepted
      </p>
    </div>
  );
}
