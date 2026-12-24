"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import CompactPropertyCard, { type Property } from "@/components/CompactPropertyCard";
import { BUDGETS, EMPTY_FILTERS, matchesProperty } from "@/lib/propertyDiscoveryFilters";

export type CityBuilder = {
  id: string;
  name: string;
  logo_url: string | null;
  logo_scale: number;
};
export type CityProperty = Property & { is_featured: boolean };

type Props = {
  city: string;
  builders: CityBuilder[];
  properties: CityProperty[];
  filterHref: string;
  whatsapp: string;
  loadError: boolean;
  buildersUnavailable: boolean;
};

const PAGE_SIZE = 6;
const OTHER = "other";
const initialType = "";
const selectClass = "mt-1.5 min-h-12 w-full min-w-0 rounded-lg border border-border-main bg-background px-3 py-2 text-base text-foreground focus-visible:outline-2 focus-visible:outline-[#087D23]";
const sectionId = (id: string) => "city-projects-" + id;

export default function CityPropertyBrowser({ city, builders, properties, filterHref, whatsapp, loadError, buildersUnavailable }: Props) {
  const [type, setType] = useState(initialType);
  const [budget, setBudget] = useState("");
  const [openIds, setOpenIds] = useState<string[]>([]);
  const [collapsedIds, setCollapsedIds] = useState<string[]>([]);
  const [limits, setLimits] = useState<Record<string, number>>({});
  const [scrollTarget, setScrollTarget] = useState<string | null>(null);

  const matches = useMemo(() => properties.filter(property =>
    matchesProperty(property, { ...EMPTY_FILTERS, type, budget })
  ), [properties, type, budget]);

  const groups = useMemo(() => {
    const byId = new Map<string, CityProperty[]>();
    const known = new Set(builders.map(builder => builder.id));
    for (const property of matches) {
      const id = property.builder_id && known.has(property.builder_id) ? property.builder_id : OTHER;
      const list = byId.get(id) ?? [];
      list.push(property);
      byId.set(id, list);
    }
    const named = builders.flatMap(builder => {
      const items = byId.get(builder.id);
      return items?.length ? [{ id: builder.id, name: builder.name, items }] : [];
    });
    const other = byId.get(OTHER);
    return other?.length ? [...named, { id: OTHER, name: "Other properties", items: other }] : named;
  }, [builders, matches]);

  const numbers = useMemo(() => new Map(groups.map(group => [group.id, group.items.length])), [groups]);
  const firstId = groups[0]?.id;
  const isOpen = (id: string) => !collapsedIds.includes(id) && (id === firstId || openIds.includes(id));

  useEffect(() => {
    if (!scrollTarget) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById(sectionId(scrollTarget))?.scrollIntoView({
        block: "start",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
      setScrollTarget(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [scrollTarget]);

  function openBuilder(id: string) {
    setCollapsedIds(previous => previous.filter(value => value !== id));
    setOpenIds(previous => previous.includes(id) ? previous : [...previous, id]);
    setScrollTarget(id);
  }

  function toggleGroup(id: string) {
    if (isOpen(id)) {
      setOpenIds(previous => previous.filter(value => value !== id));
      setCollapsedIds(previous => previous.includes(id) ? previous : [...previous, id]);
    } else {
      setCollapsedIds(previous => previous.filter(value => value !== id));
      setOpenIds(previous => [...previous, id]);
    }
  }

  function resetGroups() {
    setOpenIds([]);
    setCollapsedIds([]);
    setLimits({});
    setScrollTarget(null);
  }

  function resetFilters() {
    setType(initialType);
    setBudget("");
    resetGroups();
  }

  return (
    <>
      <section className="mt-6 scroll-mt-36 rounded-2xl border border-border-main bg-card p-3 shadow-sm sm:mt-8 sm:p-6 sm:scroll-mt-48" aria-labelledby="city-builders">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="city-builders" className="font-serif text-2xl font-semibold text-brand-navy sm:text-3xl">Builders in {city}</h2>
          {(type || budget) && <button type="button" onClick={resetFilters} className="min-h-10 px-2 text-sm font-semibold text-brand-green-dark hover:underline">Clear filters</button>}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="min-w-0 text-xs font-medium sm:text-sm">Property type
            <select value={type} onChange={event => { setType(event.target.value); resetGroups(); }} className={selectClass}>
              <option value="">All properties</option>
              <option value="residential">Residential</option>
              <option value="commercial">Commercial</option>
            </select>
          </label>
          <label className="min-w-0 text-xs font-medium sm:text-sm">Price range
            <select value={budget} onChange={event => { setBudget(event.target.value); resetGroups(); }} className={selectClass}>
              <option value="">Any price</option>
              {BUDGETS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>
        {budget && <p className="mt-2 text-xs text-foreground/65">Price-on-request and unpriced listings are excluded from a selected price range.</p>}
        <div aria-live="polite" className="mt-4 text-sm text-foreground/70">{loadError ? "Properties temporarily unavailable" : `${matches.length} ${matches.length === 1 ? "property" : "properties"} · ${builders.filter(builder => numbers.has(builder.id)).length} builders`}</div>
        {buildersUnavailable && <p className="mt-2 text-sm text-foreground/65">Builder details are temporarily unavailable.</p>}
        {builders.some(builder => numbers.has(builder.id)) && (
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
            {builders.filter(builder => numbers.has(builder.id)).map(builder => (
              <button
                key={builder.id}
                type="button"
                onClick={() => openBuilder(builder.id)}
                aria-controls={sectionId(builder.id)}
                aria-expanded={isOpen(builder.id)}
                aria-label={`Show ${builder.name} projects in ${city}`}
                className={`flex min-h-[108px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border bg-white px-1.5 py-2.5 text-center text-[#1D1945] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087D23] sm:min-h-32 sm:px-3 ${isOpen(builder.id) ? "border-[#087D23] ring-1 ring-[#087D23]/20" : "border-border-main hover:border-[#087D23]"}`}
              >
                <span className="relative flex h-12 w-full max-w-[125px] items-center justify-center overflow-hidden sm:h-16">
                  {builder.logo_url ? (
                    <Image src={builder.logo_url} alt="" fill unoptimized sizes="125px" style={{ transform: `scale(${builder.logo_scale / 100})` }} className="object-contain" />
                  ) : (
                    <span aria-hidden="true" className="flex size-10 items-center justify-center rounded-full bg-[#F2EFE6] font-serif text-xl font-semibold">{builder.name.charAt(0).toUpperCase()}</span>
                  )}
                </span>
                <span className="text-[10px] font-medium leading-tight [overflow-wrap:anywhere] sm:text-xs">{builder.name}</span>
                <span className="text-[10px] text-[#087D23] sm:text-xs">{numbers.get(builder.id)} projects</span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="mt-8 sm:mt-12" id="city-listing-results" aria-labelledby="city-listings">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 id="city-listings" className="font-serif text-2xl font-semibold sm:text-3xl">Properties in {city}</h2>
          <Link href={filterHref} className="text-sm font-semibold text-brand-green-dark hover:underline">View all properties →</Link>
        </div>
        {groups.length ? (
          <div className="space-y-3">
            {groups.map(group => {
              const expanded = isOpen(group.id);
              const limit = limits[group.id] ?? PAGE_SIZE;
              return (
                <div key={group.id} id={sectionId(group.id)} className="scroll-mt-36 overflow-hidden rounded-xl border border-border-main bg-card sm:scroll-mt-48">
                  <button type="button" aria-expanded={expanded} aria-controls={sectionId(group.id) + "-content"} onClick={() => toggleGroup(group.id)} className="flex min-h-16 w-full items-center justify-between gap-3 px-3 py-4 text-left transition-colors hover:bg-foreground/5 sm:px-5">
                    <span className="min-w-0"><span className="block break-words font-serif text-lg font-semibold text-brand-navy sm:text-xl">{group.name}</span><span className="text-xs text-foreground/60">{group.items.length} {group.items.length === 1 ? "property" : "properties"}</span></span>
                    <span aria-hidden="true" className="shrink-0 text-lg font-semibold text-brand-green-dark">{expanded ? "−" : "+"}</span>
                  </button>
                  <div id={sectionId(group.id) + "-content"} hidden={!expanded}>
                    {expanded && (
                      <div className="border-t border-border-main p-3 sm:p-4">
                        <ul className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
                          {group.items.slice(0, limit).map(property => <li key={property.id} className="min-w-0"><CompactPropertyCard property={property} /></li>)}
                        </ul>
                        {limit < group.items.length && <div className="mt-4 text-center"><button type="button" onClick={() => setLimits(previous => ({ ...previous, [group.id]: limit + PAGE_SIZE }))} className="rounded-lg border border-[#087D23] px-5 py-3 text-sm font-semibold text-brand-green-dark">Show more properties</button></div>}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-border-main bg-card p-6">
            <h3 className="font-serif text-xl font-semibold">{loadError ? "Listings temporarily unavailable" : "No matching properties"}</h3>
            {type || budget ? <button type="button" onClick={resetFilters} className="mt-3 text-sm font-semibold text-brand-green-dark">Clear filters →</button> : <p className="mt-2 text-sm text-foreground/70">Share your requirements with our team to enquire about current options.</p>}
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="mt-3 block text-sm font-semibold text-brand-green-dark">Contact RAON ESTATE →</a>
          </div>
        )}
      </section>
    </>
  );
}
