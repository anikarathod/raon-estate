"use client";

import { useId, useState } from "react";

const sections = {
  mission: {
    label: "Our Mission",
    title: "Make the home-buying journey clearer.",
    description:
      "Connect people with properties that reflect their aspirations, with thoughtful guidance from the first conversation to the purchase decision.",
  },
  vision: {
    label: "Our Vision",
    title: "Build lasting relationships through real estate.",
    description:
      "Become a trusted name in premium property advisory across the cities we serve, by placing people and their needs first.",
  },
  values: {
    label: "Our Values",
    title: "Trust is at the heart of every decision.",
    description:
      "Integrity, transparent communication and personalised care guide the way we work with every client.",
  },
} as const;

type Section = keyof typeof sections;
const sectionKeys: Section[] = ["mission", "vision", "values"];

export default function AboutValues() {
  const [selected, setSelected] = useState<Section>("mission");
  const panelId = useId();
  const item = sections[selected];

  return (
    <div className="grid items-center gap-6 rounded-2xl border border-border-main bg-card p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-12 lg:p-10">
      <div>
        <h2 className="font-serif text-3xl leading-tight text-brand-navy sm:text-4xl">
          What drives us
        </h2>
        <div role="group" aria-label="Our mission, vision and values" className="mt-5 flex flex-wrap gap-2">
          {sectionKeys.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={selected === key}
              aria-controls={panelId}
              onClick={() => setSelected(key)}
              className={`min-h-11 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green-dark ${
                selected === key
                  ? "border-[#1D1945] bg-[#1D1945] text-white"
                  : "border-border-main bg-transparent text-brand-navy hover:border-brand-green-dark"
              }`}
            >
              {sections[key].label}
            </button>
          ))}
        </div>
      </div>
      <div id={panelId} aria-live="polite" className="border-t border-border-main pt-5 lg:min-h-[140px] lg:border-l lg:border-t-0 lg:pl-9 lg:pt-0">
        <h3 className="font-serif text-2xl leading-snug text-brand-navy sm:text-3xl">{item.title}</h3>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">{item.description}</p>
      </div>
    </div>
  );
}
