import type { Property } from "@/components/CompactPropertyCard";
import { EMPTY_FILTERS, matchesProperty, type PropertyFilters } from "@/lib/propertyDiscoveryFilters";

export const KEYWORD_SITE_URL = "https://www.raonestate.in";
export const KEYWORD_CITIES = {
  hyderabad: { name: "Hyderabad", db: "Hyderabad", aliases: ["Hyderabad"] },
  goa: { name: "Goa", db: "Goa", aliases: ["Goa"] },
  bangalore: { name: "Bangalore", db: "Bengaluru", aliases: ["Bangalore", "Bengaluru"] },
} as const;
export type KeywordCity = keyof typeof KEYWORD_CITIES;

type KeywordFilter = Pick<PropertyFilters, "type" | "budget" | "bhk" | "possession">;
type Topic = { slug: string; label: string; filters: Partial<KeywordFilter>; guidance: string };

const typeGuidance = "Compare location, property specifications, possession status and the total quoted purchase cost.";
const bhkGuidance = "Check the exact configuration, floor plan, usable area and available units with the project team.";
const budgetGuidance = "These results use the advertised or starting price on each listing. Confirm the current price, unit, taxes and any additional charges before making a decision.";
const possessionGuidance = "Check the current project status and actual possession schedule before arranging a purchase.";

export const KEYWORD_TOPICS: readonly Topic[] = [
  { slug: "apartments-for-sale", label: "Apartments for Sale", filters: { type: "apartment" }, guidance: typeGuidance },
  { slug: "villas-for-sale", label: "Villas for Sale", filters: { type: "villa" }, guidance: typeGuidance },
  { slug: "independent-houses", label: "Independent Houses for Sale", filters: { type: "independent_house" }, guidance: typeGuidance },
  { slug: "residential-plots", label: "Residential Plots for Sale", filters: { type: "residential_plot" }, guidance: typeGuidance },
  { slug: "commercial-properties", label: "Commercial Properties for Sale", filters: { type: "commercial" }, guidance: typeGuidance },
  { slug: "2-bhk-flats", label: "2 BHK Flats for Sale", filters: { type: "apartment", bhk: "2" }, guidance: bhkGuidance },
  { slug: "3-bhk-flats", label: "3 BHK Flats for Sale", filters: { type: "apartment", bhk: "3" }, guidance: bhkGuidance },
  { slug: "4-bhk-flats", label: "4 BHK Flats for Sale", filters: { type: "apartment", bhk: "4" }, guidance: bhkGuidance },
  { slug: "1-bhk", label: "1 BHK Properties", filters: { bhk: "1" }, guidance: bhkGuidance },
  { slug: "2-bhk", label: "2 BHK Properties", filters: { bhk: "2" }, guidance: bhkGuidance },
  { slug: "2-5-bhk", label: "2.5 BHK Properties", filters: { bhk: "2.5" }, guidance: bhkGuidance },
  { slug: "3-bhk", label: "3 BHK Properties", filters: { bhk: "3" }, guidance: bhkGuidance },
  { slug: "3-5-bhk", label: "3.5 BHK Properties", filters: { bhk: "3.5" }, guidance: bhkGuidance },
  { slug: "4-bhk", label: "4 BHK Properties", filters: { bhk: "4" }, guidance: bhkGuidance },
  { slug: "5-plus-bhk", label: "5+ BHK Properties", filters: { bhk: "5plus" }, guidance: bhkGuidance },
  { slug: "under-1-crore", label: "Properties Under ₹1 Cr", filters: { budget: "under1" }, guidance: budgetGuidance },
  { slug: "1-to-2-crore", label: "Properties from ₹1 Cr to Under ₹2 Cr", filters: { budget: "1to2" }, guidance: budgetGuidance },
  { slug: "2-to-5-crore", label: "Properties from ₹2 Cr to Under ₹5 Cr", filters: { budget: "2to5" }, guidance: budgetGuidance },
  { slug: "5-to-10-crore", label: "Properties from ₹5 Cr to Under ₹10 Cr", filters: { budget: "5to10" }, guidance: budgetGuidance },
  { slug: "10-crore-plus", label: "Properties from ₹10 Cr", filters: { budget: "over10" }, guidance: budgetGuidance },
  { slug: "ready-to-move", label: "Ready-to-Move Properties", filters: { possession: "ready_to_move" }, guidance: possessionGuidance },
  { slug: "under-construction", label: "Under-Construction Properties", filters: { possession: "under_construction" }, guidance: possessionGuidance },
  { slug: "new-launches", label: "New Launch Properties", filters: { possession: "new_launch" }, guidance: possessionGuidance },
  { slug: "upcoming-projects", label: "Upcoming Property Projects", filters: { possession: "upcoming" }, guidance: possessionGuidance },
];

// Require a useful collection rather than indexing one listing repeatedly.
export const MIN_KEYWORD_LISTINGS = 2;

export function keywordCity(value: string): KeywordCity | undefined {
  return Object.prototype.hasOwnProperty.call(KEYWORD_CITIES, value) ? value as KeywordCity : undefined;
}

export function keywordHref(city: KeywordCity, slug: string) {
  return `/properties/search/${city}/${slug}`;
}

function cityInventory(inventory: readonly Property[], city: KeywordCity) {
  const unique = new Map<string, Property>();
  const aliases: readonly string[] = KEYWORD_CITIES[city].aliases;
  for (const p of inventory) {
    if (p.status !== "available" || !p.slug?.trim() || !aliases.includes(p.location_city)) continue;
    if (!unique.has(p.slug)) unique.set(p.slug, p);
  }
  return [...unique.values()];
}

function topicMatches(rows: readonly Property[], topic: Topic) {
  const filters = { ...EMPTY_FILTERS, ...topic.filters };
  return rows.filter(row => matchesProperty(row, filters));
}

function eligibleTopicMatches(rows: readonly Property[], topic: Topic) {
  const matches = topicMatches(rows, topic);
  if (topic.filters.bhk && !topic.filters.type) {
    const apartmentTopic = KEYWORD_TOPICS.find(item =>
      item.filters.type === "apartment" && item.filters.bhk === topic.filters.bhk
    );
    if (apartmentTopic && matches.length >= MIN_KEYWORD_LISTINGS &&
        topicMatches(rows, apartmentTopic).length === matches.length) return [];
  }
  return matches;
}

export function getKeywordListings(inventory: readonly Property[], city: KeywordCity, topic: Topic) {
  const rows = cityInventory(inventory, city);
  return eligibleTopicMatches(rows, topic);
}

export function getKeywordCollections(inventory: readonly Property[]) {
  const collections: { city: KeywordCity; slug: string; label: string; href: string; count: number }[] = [];
  for (const city of Object.keys(KEYWORD_CITIES) as KeywordCity[]) {
    const rows = cityInventory(inventory, city);
    for (const topic of KEYWORD_TOPICS) {
      const count = eligibleTopicMatches(rows, topic).length;
      if (count >= MIN_KEYWORD_LISTINGS) collections.push({ city, slug: topic.slug, label: topic.label, href: keywordHref(city, topic.slug), count });
    }
  }
  return collections;
}
