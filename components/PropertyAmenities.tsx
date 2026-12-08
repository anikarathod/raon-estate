
"use client";

import { useState } from "react";

type Props = {
  amenities?: string[] | null;
};

const amenityIcons: Record<string, string> = {
  "Swimming Pool": "🏊",
  "Gymnasium": "🏋️",
  "Gym": "🏋️",
  "Clubhouse": "🏛️",
  "Club House": "🏛️",
  "Children's Play Area": "🛝",
  "Landscaped Gardens": "🌳",
  "Jogging Track": "🏃",
  "24/7 Security": "🛡️",
  "CCTV Surveillance": "📹",
  "Covered Parking": "🚘",
  "Visitor Parking": "🚗",
  "Power Backup": "⚡",
  "Lift": "🛗",
  "Elevator": "🛗",
  "Yoga Deck": "🧘",
  "Meditation Zone": "🧘",
  "Indoor Games": "🎯",
  "Outdoor Games": "⚽",
  "Tennis Court": "🎾",
  "Badminton Court": "🏸",
  "Basketball Court": "🏀",
  "Cricket Pitch": "🏏",
  "Spa": "🌿",
  "Sauna": "♨️",
  "Jacuzzi": "💧",
  "Party Hall": "🎉",
  "Multipurpose Hall": "🏛️",
  "Home Theatre": "🎬",
  "Mini Theatre": "🎬",
  "Library": "📚",
  "Pet Park": "🐾",
  "EV Charging": "🔋",
  "Rainwater Harvesting": "💧",
  "Co-working Space": "💻",
  "Senior Citizen Zone": "🌳",
  "Infinity Pool": "🏊",
  "Sky Lounge": "🌇",
  "Rooftop Garden": "🌿",
  "Gated Community": "🏡",
};

function getIcon(name: string) {
  const match = Object.keys(amenityIcons).find(
    (key) => key.toLowerCase() === name.toLowerCase()
  );

  return match ? amenityIcons[match] : "✦";
}

export default function PropertyAmenities({
  amenities,
}: Props) {
  const [showAll, setShowAll] = useState(false);

  const items = Array.from(
    new Set(
      (amenities ?? [])
        .map((item) => item.trim())
        .filter(Boolean)
    )
  );

  if (items.length === 0) return null;

  const visibleItems = showAll
    ? items
    : items.slice(0, 12);

  return (
    <section
      id="amenities"
      className="scroll-mt-32 rounded-2xl border border-border-main bg-background p-6 sm:p-9"
    >
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-champagne">
        Elevated Living
      </p>

      <h2 className="font-serif text-3xl text-foreground sm:text-4xl">
        Lifestyle Amenities
      </h2>

      <div className="my-5 h-px w-14 bg-champagne" />

      <p className="mb-8 text-sm leading-relaxed text-muted">
        Discover the amenities and facilities offered
        within this development.
      </p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">

        {visibleItems.map((amenity) => (

          <div
            key={amenity}
            className="group flex min-h-[125px] flex-col items-center justify-center gap-4 rounded-xl border border-border-main bg-card p-4 text-center transition-all duration-300 hover:-translate-y-1 hover:border-champagne hover:shadow-md"
          >

            <span
              aria-hidden="true"
              className="flex h-12 w-12 items-center justify-center rounded-full bg-champagne/10 text-2xl text-champagne"
            >
              {getIcon(amenity)}
            </span>

            <p className="text-xs font-medium leading-relaxed text-foreground sm:text-sm">
              {amenity}
            </p>

          </div>

        ))}

      </div>

      {items.length > 12 && (

        <div className="mt-8 text-center">

          <button
            type="button"
            aria-expanded={showAll}
            onClick={() => setShowAll(!showAll)}
            className="rounded-lg border border-champagne px-7 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-champagne hover:text-charcoal"
          >
            {showAll
              ? "Show Less"
              : `View All ${items.length} Amenities`}
          </button>

        </div>

      )}

    </section>
  );
}
