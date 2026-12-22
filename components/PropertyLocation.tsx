"use client";

import { useId, useState } from "react";
import {
  Building2, Bus, ChevronDown, GraduationCap, Hospital, MapPin,
  Monitor, Plane, Route, ShoppingBag, TrainFront, Trees,
  type LucideIcon,
} from "lucide-react";

export type NearbyPlace = {
  name: string;
  distance?: string;
  category?: string;
};

type Props = {
  propertyName: string;
  city?: string | null;
  area?: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  nearbyPlaces?: NearbyPlace[] | null;
};

const MOBILE_LIMIT = 6;

const iconRules: [RegExp, LucideIcon][] = [
  [/\b(hospital|healthcare|health care|clinic|medical)\b/i, Hospital],
  [/\b(education|school|college|university|academy)\b/i, GraduationCap],
  [/\b(airport|aviation)\b/i, Plane],
  [/\b(metro|railway|train)\b/i, TrainFront],
  [/\b(bus|bus stop|bus stand)\b/i, Bus],
  [/\b(connectivity|highway|road|expressway|orr|ring road|transport)\b/i, Route],
  [/\b(it hub|tech park|technology|hitec|hitech|it park)\b/i, Monitor],
  [/\b(business|financial|corporate|office|commercial hub)\b/i, Building2],
  [/\b(recreation|park|garden|lake|beach|forest|nature)\b/i, Trees],
  [/\b(shopping|mall|retail|market|supermarket)\b/i, ShoppingBag],
];

function cleanText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function cleanDistance(value: unknown) {
  const distance = cleanText(value);
  if (!distance || /^[-–—_\s]+$/.test(distance)) return "";
  if (/^(?:n\s*\/?\s*a|not\s+(?:available|applicable|specified|provided)|on\s+request|unknown|null|undefined|tbd|to\s+be\s+confirmed)\.?$/i.test(distance)) return "";
  return distance;
}

function getIcon(category: string, name: string): LucideIcon {
  // Prefer a developer-specified category, then match the landmark name.
  const match = (value: string) => iconRules.find(([rule]) => rule.test(value))?.[1];
  return match(category) ?? match(name) ?? MapPin;
}

export default function PropertyLocation({ nearbyPlaces }: Props) {
  const [showAll, setShowAll] = useState(false);
  const listId = useId();

  const places = (Array.isArray(nearbyPlaces) ? nearbyPlaces : [])
    .filter(place => place && cleanText(place.name))
    .map(place => ({
      name: cleanText(place.name),
      category: cleanText(place.category),
      distance: cleanDistance(place.distance),
    }));

  if (!places.length) return null;

  return (
    <section
      id="location"
      className="scroll-mt-28 rounded-xl border border-border-main bg-background p-3.5 sm:scroll-mt-32 sm:rounded-2xl sm:p-9"
    >
      <h2 className="font-serif text-xl font-semibold text-foreground sm:text-4xl">
        Nearby Landmarks
      </h2>

      <div className="mb-3 mt-2 h-px w-10 bg-champagne sm:my-5 sm:w-14" />

      <ul
        id={listId}
        className="grid min-w-0 grid-cols-1 overflow-hidden rounded-xl border border-border-main bg-card sm:grid-cols-2 sm:gap-3 sm:overflow-visible sm:rounded-none sm:border-0 sm:bg-transparent"
      >
        {places.map((place, index) => {
          const Icon = getIcon(place.category, place.name);
          return (
            <li
              key={`${place.name}-${index}`}
              className={`min-w-0 items-center gap-2.5 border-b border-border-main bg-card px-2.5 py-3 last:border-b-0 sm:gap-3 sm:rounded-xl sm:border sm:p-4 sm:last:border-b sm:hover:border-champagne ${!showAll && index >= MOBILE_LIMIT ? "hidden sm:flex" : "flex"}`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E3F6E7] text-[#087D23] sm:h-11 sm:w-11">
                <Icon
                  aria-hidden="true"
                  strokeWidth={1.7}
                  className="h-[18px] w-[18px] sm:h-5 sm:w-5"
                />
              </span>

              <div className="min-w-0 flex-1">
                {place.category && (
                  <p className="mb-0.5 break-words text-[10px] font-medium uppercase tracking-wide text-[#087D23] sm:mb-1">
                    {place.category}
                  </p>
                )}
                <p className="break-words [overflow-wrap:anywhere] text-[13px] font-medium leading-snug text-foreground sm:text-sm">
                  {place.name}
                </p>
              </div>

              {place.distance && (
                <span className="max-w-[32%] shrink-0 break-words [overflow-wrap:anywhere] rounded-md border border-border-main bg-background px-2 py-1 text-right text-[10px] font-semibold text-foreground sm:px-3 sm:py-1.5 sm:text-xs">
                  {place.distance}
                </span>
              )}
            </li>
          );
        })}
      </ul>

      {places.length > MOBILE_LIMIT && (
        <div className="mt-3 text-center sm:hidden">
          <button
            type="button"
            aria-controls={listId}
            aria-expanded={showAll}
            onClick={() => setShowAll(value => !value)}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-champagne px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-champagne hover:text-charcoal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087D23]"
          >
            {showAll ? "Show Less" : `View All ${places.length} Landmarks`}
            <ChevronDown
              size={15}
              aria-hidden="true"
              className={`motion-safe:transition-transform ${showAll ? "rotate-180" : ""}`}
            />
          </button>
        </div>
      )}
    </section>
  );
}
