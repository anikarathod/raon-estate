
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function HeroSearch() {
  const router = useRouter();

  const [city, setCity] = useState("");
  const [locality, setLocality] = useState("");
  const [budget, setBudget] = useState("");
  const [category, setCategory] = useState("");
  const [possession, setPossession] = useState("");

  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const params = new URLSearchParams();

    if (city) params.set("city", city);
    if (locality.trim()) {
      params.set("search", locality.trim());
    }
    if (category) params.set("category", category);
    if (possession) params.set("possession", possession);

    switch (budget) {
      case "under_1cr":
        params.set("maxPrice", "9999999");
        break;

      case "1cr_2cr":
        params.set("minPrice", "10000000");
        params.set("maxPrice", "20000000");
        break;

      case "2cr_3cr":
        params.set("minPrice", "20000000");
        params.set("maxPrice", "30000000");
        break;

      case "3cr_5cr":
        params.set("minPrice", "30000000");
        params.set("maxPrice", "50000000");
        break;

      case "above_5cr":
        params.set("minPrice", "50000001");
        break;
    }

    const query = params.toString();

    router.push(
      query ? `/properties?${query}` : "/properties"
    );
  };

  const filterClass =
    "w-full min-w-0 cursor-pointer appearance-none rounded-md " +
    "border border-white/40 bg-black/30 px-4 py-3.5 pr-10 " +
    "text-sm text-white outline-none backdrop-blur-md " +
    "transition-all duration-300 hover:border-champagne " +
    "hover:bg-black/50 focus:border-champagne " +
    "focus:ring-1 focus:ring-champagne";

  const optionClass = "bg-white text-charcoal";

  return (
    <form
      onSubmit={handleSearch}
      className="mx-auto w-full max-w-5xl space-y-4"
    >
      {/* MAIN SEARCH BAR */}

      <div className="flex flex-col items-stretch gap-2 rounded-xl bg-warm-white p-2 shadow-2xl md:flex-row md:items-center">

        {/* CITY SELECTION */}

        <div className="relative flex items-center border-b border-gray-200 md:w-[230px] md:shrink-0 md:border-b-0 md:border-r">

          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pointer-events-none absolute left-4 text-champagne"
            aria-hidden="true"
          >
            <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
            <circle cx="12" cy="10" r="3" />
          </svg>

          <select
            aria-label="Select city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full cursor-pointer appearance-none bg-transparent py-4 pl-12 pr-10 text-sm font-medium text-charcoal outline-none focus:ring-2 focus:ring-champagne"
          >
            <option value="">Select City</option>
            <option value="Goa">Goa</option>
            <option value="Hyderabad">Hyderabad</option>
            <option value="Bengaluru">Bengaluru</option>
          </select>

          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="pointer-events-none absolute right-4 text-gray-500"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>

        </div>

        {/* LOCALITY OR PROJECT SEARCH */}

        <div className="relative flex min-w-0 flex-1 items-center">

          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="21"
            height="21"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            className="pointer-events-none absolute left-4 text-gray-400"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>

          <input
            type="search"
            aria-label="Search locality or project"
            value={locality}
            onChange={(e) => setLocality(e.target.value)}
            placeholder="Search locality or project"
            className="w-full rounded-md bg-transparent py-4 pl-12 pr-4 text-sm text-charcoal outline-none placeholder:text-gray-500 focus:ring-2 focus:ring-champagne"
          />

        </div>

        {/* SEARCH BUTTON */}

        <button
          type="submit"
          className="flex items-center justify-center gap-3 rounded-lg bg-champagne px-10 py-4 text-sm font-semibold uppercase tracking-widest text-charcoal transition-all duration-300 hover:bg-charcoal hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne active:scale-[0.98]"
        >

          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>

          Search

        </button>

      </div>

      {/* ADVANCED FILTERS */}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

        {/* BUDGET FILTER */}

        <div className="relative">

          <select
            aria-label="Budget"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className={filterClass}
          >
            <option value="" className={optionClass}>
              Budget
            </option>

            <option value="under_1cr" className={optionClass}>
              Under ₹1 Cr
            </option>

            <option value="1cr_2cr" className={optionClass}>
              ₹1 Cr – ₹2 Cr
            </option>

            <option value="2cr_3cr" className={optionClass}>
              ₹2 Cr – ₹3 Cr
            </option>

            <option value="3cr_5cr" className={optionClass}>
              ₹3 Cr – ₹5 Cr
            </option>

            <option value="above_5cr" className={optionClass}>
              Above ₹5 Cr
            </option>

          </select>

          <DropdownArrow />

        </div>

        {/* PROPERTY TYPE FILTER */}

        <div className="relative">

          <select
            aria-label="Property type"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={filterClass}
          >
            <option value="" className={optionClass}>
              Property Type
            </option>

            <option value="apartment" className={optionClass}>
              Apartment
            </option>

            <option value="villa" className={optionClass}>
              Luxury Villa
            </option>

            <option
              value="independent_house"
              className={optionClass}
            >
              Independent House
            </option>

            <option value="plot" className={optionClass}>
              Residential Plot
            </option>

            <option value="new_project" className={optionClass}>
              New Project
            </option>

          </select>

          <DropdownArrow />

        </div>

        {/* POSSESSION STATUS FILTER */}

        <div className="relative">

          <select
            aria-label="Possession status"
            value={possession}
            onChange={(e) => setPossession(e.target.value)}
            className={filterClass}
          >
            <option value="" className={optionClass}>
              Possession Status
            </option>

            <option
              value="ready_to_move"
              className={optionClass}
            >
              Ready to Move
            </option>

            <option
              value="under_construction"
              className={optionClass}
            >
              Under Construction
            </option>

            <option
              value="new_launch"
              className={optionClass}
            >
              New Launch
            </option>

          </select>

          <DropdownArrow />

        </div>

      </div>

      {/* CLEAR FILTERS */}

      {(city || locality || budget || category || possession) && (
        <div className="flex justify-end">

          <button
            type="button"
            onClick={() => {
              setCity("");
              setLocality("");
              setBudget("");
              setCategory("");
              setPossession("");
            }}
            className="text-xs font-medium text-white/80 underline underline-offset-4 transition-colors hover:text-champagne"
          >
            Clear all filters
          </button>

        </div>
      )}

    </form>
  );
}

/* REUSABLE DROPDOWN ARROW */

function DropdownArrow() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-white/80"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
