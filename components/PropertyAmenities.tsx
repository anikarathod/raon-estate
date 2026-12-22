"use client";

import { useId, useState } from "react";
import {
  ArrowDownUp, Armchair, BatteryCharging, Bike, BookOpen, Building2,
  Camera, CarFront, ChevronDown, CircleCheck, CircleDot, CloudRain,
  Droplets, Dumbbell, Film, Flame, Flower2, Footprints, House, Laptop,
  Leaf, PartyPopper, PawPrint, ShieldCheck, Sunset, Target, TreePine,
  Trophy, Waves, Zap, type LucideIcon,
} from "lucide-react";

type Props = {
  amenities?: string[] | null;
};

// Match words rather than exact labels so variations in the admin panel
// (for example "Kids' Swimming Pool" or "Fully Equipped Gymnasium") work.
const iconRules: [RegExp, LucideIcon][] = [
  [/\b(ev|electric vehicle)\b|charging station/, BatteryCharging],
  [/\b(cctv|surveillance|security camera)\b/, Camera],
  [/\b(security|guard|gated|access control)\b/, ShieldCheck],
  [/\b(pool|swimming|aquatic|splash pad)\b/, Waves],
  [/\b(gym|gymnasium|fitness|weights|workout)\b/, Dumbbell],
  [/\b(cycling|bicycle|bike)\b/, Bike],
  [/\b(jogging|walking|running|reflexology|trail)\b/, Footprints],
  [/\b(pet|dog)\b/, PawPrint],
  [/\b(children|childrens|kids|play area|playground|tot lot)\b/, House],
  [/\b(clubhouse|club house|community centre|community center)\b/, Building2],
  [/\b(yoga|meditation|wellness)\b/, Flower2],
  [/\b(spa|aroma)\b/, Leaf],
  [/\b(sauna|steam)\b/, Flame],
  [/\b(jacuzzi|water feature|water body|water fountain)\b/, Droplets],
  [/\b(rainwater|rain water)\b/, CloudRain],
  [/\b(tennis|badminton|pickleball|padel|squash|table tennis)\b/, CircleDot],
  [/\b(basketball|volleyball|cricket|football|futsal|sports)\b/, Trophy],
  [/\b(indoor games|outdoor games|billiards|snooker|game room|archery)\b/, Target],
  [/\b(parking|garage)\b/, CarFront],
  [/\b(power backup|generator|electricity)\b/, Zap],
  [/\b(lift|elevator)\b/, ArrowDownUp],
  [/\b(theatre|theater|cinema|screening)\b/, Film],
  [/\b(party|banquet|event lawn|multipurpose hall|multi purpose hall|celebration)\b/, PartyPopper],
  [/\b(library|reading)\b/, BookOpen],
  [/\b(co working|coworking|work space|workspace|business centre|business center)\b/, Laptop],
  [/\b(sky lounge|sky deck|view deck|viewing deck|terrace lounge|rooftop lounge)\b/, Sunset],
  [/\b(senior citizen|seating|lounge|relaxation|rest area|sit out)\b/, Armchair],
  [/\b(garden|gardens|landscape|landscaped|greenery|lawn|park|nature|forest)\b/, TreePine],
  [/\b(cafeteria|cafe|restaurant|retail|commercial|shopping|convenience store)\b/, Building2],
];

function normalize(value: string) {
  return value.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

function getIcon(name: string): LucideIcon {
  const value = normalize(name);
  return iconRules.find(([rule]) => rule.test(value))?.[1] ?? CircleCheck;
}

const MOBILE_LIMIT = 6;
const DESKTOP_LIMIT = 12;

export default function PropertyAmenities({ amenities }: Props) {
  const [showAll, setShowAll] = useState(false);
  const gridId = useId();

  // Deduplicate spacing/case/punctuation variants without changing the original label.
  const items = Array.from(
    (amenities ?? []).reduce((unique, item) => {
      if (typeof item !== "string") return unique;
      const label = item.trim();
      const key = normalize(label);
      if (key && !unique.has(key)) unique.set(key, label);
      return unique;
    }, new Map<string, string>()).values()
  );

  if (!items.length) return null;

  const visibleItems = showAll ? items : items.slice(0, DESKTOP_LIMIT);

  return (
    <section
      id="amenities"
      className="scroll-mt-28 min-w-0 rounded-xl border border-border-main bg-background p-3.5 sm:scroll-mt-32 sm:rounded-2xl sm:p-9"
    >
      <p className="mb-3 hidden text-xs font-semibold uppercase tracking-[0.25em] text-champagne sm:block">
        Elevated Living
      </p>

      <h2 className="font-serif text-xl font-semibold leading-tight text-foreground sm:text-4xl">
        Lifestyle Amenities
      </h2>

      <div className="mb-3 mt-2 h-px w-10 bg-champagne sm:my-5 sm:w-14" />

      <p className="mb-3 text-[13px] leading-relaxed text-muted sm:mb-8 sm:text-sm">
        Discover the amenities and facilities offered within this development.
      </p>

      <div
        id={gridId}
        className="grid min-w-0 grid-cols-2 gap-2 max-[359px]:grid-cols-1 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4"
      >
        {visibleItems.map((amenity, index) => {
          const Icon = getIcon(amenity);
          return (
            <div
              key={amenity}
              className={`group min-h-[56px] min-w-0 flex-row items-center justify-start gap-2 rounded-lg border border-border-main bg-card px-2.5 py-2 text-left transition-colors hover:border-champagne sm:min-h-[125px] sm:flex-col sm:justify-center sm:gap-4 sm:rounded-xl sm:p-4 sm:text-center sm:hover:shadow-md ${!showAll && index >= MOBILE_LIMIT ? "hidden sm:flex" : "flex"}`}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E3F6E7] text-[#087D23] sm:h-11 sm:w-11">
                <Icon
                  aria-hidden="true"
                  strokeWidth={1.65}
                  className="h-[18px] w-[18px] sm:h-6 sm:w-6"
                />
              </span>

              <p className="min-w-0 flex-1 break-words [overflow-wrap:anywhere] text-xs font-medium leading-snug text-foreground sm:w-full sm:flex-none sm:text-sm sm:leading-relaxed">
                {amenity}
              </p>
            </div>
          );
        })}
      </div>

      {items.length > MOBILE_LIMIT && (
        <div className={`mt-3 text-center sm:mt-6 ${items.length <= DESKTOP_LIMIT ? "sm:hidden" : ""}`}>
          <button
            type="button"
            aria-expanded={showAll}
            aria-controls={gridId}
            onClick={() => setShowAll(value => !value)}
            className="inline-flex min-h-11 w-full max-w-sm items-center justify-center gap-2 rounded-lg border border-champagne px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-champagne hover:text-charcoal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087D23] sm:w-auto sm:px-7 sm:py-3 sm:text-sm"
          >
            {showAll ? "Show Less" : `View All ${items.length} Amenities`}
            <ChevronDown
              aria-hidden="true"
              size={15}
              className={`shrink-0 motion-safe:transition-transform ${showAll ? "rotate-180" : ""}`}
            />
          </button>
        </div>
      )}
    </section>
  );
}
