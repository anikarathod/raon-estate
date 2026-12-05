
import Link from "next/link";

const cities = [
  {
    name: "Hyderabad",
    value: "Hyderabad",
  },
  {
    name: "Goa",
    value: "Goa",
  },
  {
    name: "Bangalore",
    value: "Bengaluru",
  },
];

export default function HeroSearch() {
  return (
    <div className="mx-auto w-full max-w-3xl">

      <p className="mb-6 text-xs font-medium uppercase tracking-[0.25em] text-white/90 sm:text-sm">
        Choose Your Preferred Location
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        {cities.map((city) => (
          <Link
            key={city.value}
            href={`/properties?city=${encodeURIComponent(city.value)}`}
            className="group flex items-center justify-center gap-3 rounded-lg border border-champagne bg-champagne px-6 py-5 text-base font-semibold text-charcoal shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-white hover:bg-white hover:shadow-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >

            {/* Location Icon */}

            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>

            {/* City Name */}

            <span>{city.name}</span>

            {/* Arrow Icon */}

            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-transform duration-300 group-hover:translate-x-1"
              aria-hidden="true"
            >
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>

          </Link>
        ))}

      </div>

    </div>
  );
}
