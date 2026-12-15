
"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import {
  getCountries,
  getCountryCallingCode,
  type CountryCode,
} from "libphonenumber-js/max";

// GENERATE SUPPORTED COUNTRIES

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

// COMPONENT PROPS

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

  const selected =
    countries.find((c) => c.code === country) ??
    countries.find((c) => c.code === "IN") ??
    countries[0];

  const query = search.trim().toLowerCase();

  const filtered = countries.filter(
    (c) =>
      c.name.toLowerCase().includes(query) ||
      c.dial.includes(query) ||
      c.code.toLowerCase() === query
  );

  // CLOSE WHEN CLICKING OUTSIDE

  useEffect(() => {
    if (!open || disabled) return;

    // Avoid opening the mobile keyboard automatically.
    if (
      window.matchMedia(
        "(hover: hover) and (pointer: fine)"
      ).matches
    ) {
      searchRef.current?.focus({
        preventScroll: true,
      });
    }

    function outside(e: PointerEvent) {
      if (
        !root.current?.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener(
      "pointerdown",
      outside
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        outside
      );
    };
  }, [open, disabled]);

  function close() {
    setOpen(false);
    setSearch("");

    trigger.current?.focus({
      preventScroll: true,
    });
  }

  return (
    <div
      ref={root}
      className="relative w-full min-w-0"
      onBlur={(e) => {
        if (
          e.relatedTarget &&
          !e.currentTarget.contains(
            e.relatedTarget as Node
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
      {/* MAIN PHONE INPUT */}

      <div
        className="
          flex min-h-12 w-full min-w-0
          rounded-xl border border-[#E5DFD3]
          bg-white
          focus-within:border-[#087D23]
          focus-within:ring-2
          focus-within:ring-[#087D23]/10
        "
      >
        {/* COUNTRY SELECTOR */}

        <button
          ref={trigger}
          type="button"
          disabled={disabled}
          aria-label={`Country code: ${selected.name} ${selected.dial}`}
          aria-expanded={open && !disabled}
          aria-controls={
            open && !disabled ? listId : undefined
          }
          onClick={() => {
            setSearch("");
            setOpen((v) => !v);
          }}
          className="
            flex min-h-12 shrink-0
            items-center justify-center gap-1.5
            rounded-l-xl border-r
            border-[#E5DFD3]
            px-2.5 text-sm font-semibold
            text-[#1D1945]
            transition-colors
            hover:bg-[#F7F4ED]
            disabled:cursor-not-allowed
            disabled:opacity-60
            sm:gap-2 sm:px-3
          "
        >
          <span
            aria-hidden="true"
            className="shrink-0 text-base"
          >
            {selected.flag}
          </span>

          <span className="whitespace-nowrap">
            {selected.dial}
          </span>

          <svg
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            aria-hidden="true"
            className={`shrink-0 transition-transform ${
              open ? "rotate-180" : ""
            }`}
          >
            <path
              d="m2 4 4 4 4-4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {/* MOBILE NUMBER INPUT */}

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
          placeholder="Mobile number"
          className="
            block min-h-12 w-0 min-w-0 flex-1
            rounded-r-xl bg-white
            px-2.5 py-3
            text-base text-[#1D1945]
            outline-none
            placeholder:text-[#9298A6]
            disabled:cursor-not-allowed
            disabled:opacity-60
            sm:px-3 sm:text-sm
          "
        />
      </div>

      {/* COMPACT COUNTRY DROPDOWN */}

      {open && !disabled && (
        <div
          id={listId}
          className="
            relative z-20 mt-2 w-full min-w-0
            rounded-xl border border-[#E5DFD3]
            bg-white p-2 shadow-lg
          "
        >
          {/* SEARCH FIELD */}

          <div className="relative min-w-0">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              aria-hidden="true"
              className="
                pointer-events-none absolute
                left-3 top-1/2 -translate-y-1/2
                text-[#687085]
              "
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>

            <input
              ref={searchRef}
              type="search"
              aria-label="Search country or dialling code"
              placeholder="Country or code"
              autoComplete="off"
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                }
              }}
              className="
                min-h-11 w-full min-w-0
                rounded-lg border border-[#E5DFD3]
                bg-[#FAFBFD]
                py-2 pl-9 pr-2
                text-base text-[#1D1945]
                outline-none
                focus:border-[#087D23]
                sm:text-sm
              "
            />
          </div>

          {/* COUNTRY LIST */}

          <div
            role="group"
            aria-label="Countries and territories"
            className="
              mt-2 max-h-[min(180px,25dvh)]
              overflow-y-auto overscroll-contain
              touch-pan-y
              sm:max-h-56
            "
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
                className={`
                  flex min-h-11 w-full min-w-0
                  items-center gap-2
                  rounded-lg px-2 py-2.5
                  text-left text-sm
                  text-[#1D1945]
                  transition-colors
                  hover:bg-[#F7F4ED]
                  sm:px-3
                  ${
                    country === c.code
                      ? "bg-[#E8F5E9]"
                      : ""
                  }
                `}
              >
                <span
                  aria-hidden="true"
                  className="shrink-0 text-base"
                >
                  {c.flag}
                </span>

                <span
                  className="
                    min-w-0 flex-1
                    [overflow-wrap:anywhere]
                    leading-snug
                  "
                >
                  {c.name}
                </span>

                <span
                  className="
                    shrink-0 whitespace-nowrap
                    text-xs text-[#687085]
                    sm:text-sm
                  "
                >
                  {c.dial}
                </span>

                {country === c.code && (
                  <span
                    className="
                      shrink-0 font-semibold
                      text-[#087D23]
                    "
                    aria-hidden="true"
                  >
                    ✓
                  </span>
                )}
              </button>
            ))}

            {!filtered.length && (
              <p
                role="status"
                className="
                  px-3 py-5 text-center
                  text-sm text-[#687085]
                "
              >
                No matching countries.
              </p>
            )}
          </div>

          <p
            className="
              mt-2 border-t border-[#E5DFD3]
              pt-2 text-center text-[10px]
              text-[#687085]
            "
          >
            {filtered.length} countries and territories
          </p>
        </div>
      )}

      {/* HELPER TEXT */}

      <p
        className="
          mt-1.5 text-[11px] leading-relaxed
          text-[#687085] sm:text-xs
        "
      >
        International mobile numbers accepted
      </p>
    </div>
  );
}
