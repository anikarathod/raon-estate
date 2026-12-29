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
type Topic = {
  slug: string;
  label: string;
  filters: Partial<KeywordFilter>;
  guidance: string;
  // New, narrower collections need stronger inventory coverage and must
  // offer a different selection from existing indexed collections.
  expanded?: true;
};

const typeGuidance = "Compare location, property specifications, possession status and the total quoted purchase cost.";
const bhkGuidance = "Check the exact configuration, floor plan, usable area and available units with the project team.";
const budgetGuidance = "These results use the advertised or starting price on each listing. Confirm the current price, unit, taxes and any additional charges before making a decision.";
const possessionGuidance = "Check the current project status and actual possession schedule before arranging a purchase.";

export const KEYWORD_TOPICS: readonly Topic[] = [
  // Keep existing routes, filters and eligibility intact.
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

  // Additional property type + possession searches.
  { slug: "ready-to-move-flats", label: "Ready-to-Move Flats for Sale", filters: { type: "apartment", possession: "ready_to_move" }, guidance: possessionGuidance + " " + bhkGuidance, expanded: true },
  { slug: "under-construction-flats", label: "Under-Construction Flats", filters: { type: "apartment", possession: "under_construction" }, guidance: possessionGuidance + " Compare payment schedules and unit layouts.", expanded: true },
  { slug: "new-launch-apartments", label: "New Launch Apartments", filters: { type: "apartment", possession: "new_launch" }, guidance: possessionGuidance + " Confirm the launch details and current unit availability.", expanded: true },
  { slug: "upcoming-apartment-projects", label: "Upcoming Apartment Projects", filters: { type: "apartment", possession: "upcoming" }, guidance: possessionGuidance + " Confirm the project's current stage before committing.", expanded: true },
  { slug: "ready-to-move-villas", label: "Ready-to-Move Villas", filters: { type: "villa", possession: "ready_to_move" }, guidance: possessionGuidance + " Inspect the actual villa, plot and community facilities.", expanded: true },
  { slug: "under-construction-villas", label: "Under-Construction Villas", filters: { type: "villa", possession: "under_construction" }, guidance: possessionGuidance + " Review the land and villa specifications and payment schedule.", expanded: true },

  // Additional property type + budget searches.
  { slug: "apartments-under-1-crore", label: "Apartments Under ₹1 Cr", filters: { type: "apartment", budget: "under1" }, guidance: budgetGuidance + " " + bhkGuidance, expanded: true },
  { slug: "apartments-1-to-2-crore", label: "Apartments from ₹1 Cr to Under ₹2 Cr", filters: { type: "apartment", budget: "1to2" }, guidance: budgetGuidance + " " + bhkGuidance, expanded: true },
  { slug: "apartments-2-to-5-crore", label: "Apartments from ₹2 Cr to Under ₹5 Cr", filters: { type: "apartment", budget: "2to5" }, guidance: budgetGuidance + " " + bhkGuidance, expanded: true },
  { slug: "apartments-5-to-10-crore", label: "Apartments from ₹5 Cr to Under ₹10 Cr", filters: { type: "apartment", budget: "5to10" }, guidance: budgetGuidance + " " + bhkGuidance, expanded: true },
  { slug: "villas-2-to-5-crore", label: "Villas from ₹2 Cr to Under ₹5 Cr", filters: { type: "villa", budget: "2to5" }, guidance: budgetGuidance + " Compare plot size, usable space and upkeep.", expanded: true },
  { slug: "villas-5-to-10-crore", label: "Villas from ₹5 Cr to Under ₹10 Cr", filters: { type: "villa", budget: "5to10" }, guidance: budgetGuidance + " Compare plot size, usable space and upkeep.", expanded: true },
  { slug: "villas-10-crore-plus", label: "Villas from ₹10 Cr", filters: { type: "villa", budget: "over10" }, guidance: budgetGuidance + " Compare plot size, usable space and upkeep.", expanded: true },

  // Configuration + possession and configuration + budget searches.
  { slug: "ready-to-move-3-bhk-flats", label: "Ready-to-Move 3 BHK Flats", filters: { type: "apartment", bhk: "3", possession: "ready_to_move" }, guidance: possessionGuidance + " " + bhkGuidance, expanded: true },
  { slug: "under-construction-3-bhk-flats", label: "Under-Construction 3 BHK Flats", filters: { type: "apartment", bhk: "3", possession: "under_construction" }, guidance: possessionGuidance + " " + bhkGuidance, expanded: true },
  { slug: "3-bhk-flats-1-to-2-crore", label: "3 BHK Flats from ₹1 Cr to Under ₹2 Cr", filters: { type: "apartment", bhk: "3", budget: "1to2" }, guidance: budgetGuidance + " " + bhkGuidance, expanded: true },
  { slug: "3-bhk-flats-2-to-5-crore", label: "3 BHK Flats from ₹2 Cr to Under ₹5 Cr", filters: { type: "apartment", bhk: "3", budget: "2to5" }, guidance: budgetGuidance + " " + bhkGuidance, expanded: true },
  { slug: "4-bhk-flats-2-to-5-crore", label: "4 BHK Flats from ₹2 Cr to Under ₹5 Cr", filters: { type: "apartment", bhk: "4", budget: "2to5" }, guidance: budgetGuidance + " " + bhkGuidance, expanded: true },
  { slug: "4-bhk-villas", label: "4 BHK Villas for Sale", filters: { type: "villa", bhk: "4" }, guidance: bhkGuidance + " Compare plot size and usable space.", expanded: true },
  { slug: "5-plus-bhk-villas", label: "5+ BHK Villas for Sale", filters: { type: "villa", bhk: "5plus" }, guidance: bhkGuidance + " Compare plot size and usable space.", expanded: true },
];

// Keep existing collection eligibility. Require more listings on new pages.
export const MIN_KEYWORD_LISTINGS = 2;
const MIN_EXPANDED_KEYWORD_LISTINGS = 3;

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

function matchSignature(matches: readonly Property[]) {
  // All rows have a nonempty unique slug after cityInventory().
  return JSON.stringify(matches.map(row => row.slug).sort());
}

function eligibleTopics(rows: readonly Property[]) {
  // Evaluate each filter only once per city. Direct landing-page lookups
  // and sitemap discovery share this same deterministic eligibility logic.
  const raw = new Map(KEYWORD_TOPICS.map(topic => [topic.slug, topicMatches(rows, topic)]));
  const eligible = new Map<string, Property[]>();
  const publishedSignatures = new Set<string>();

  for (const topic of KEYWORD_TOPICS) {
    const matches = raw.get(topic.slug) ?? [];

    // Preserve the original rule for generic BHK pages with identical
    // inventory to their apartment-specific counterpart.
    if (topic.filters.bhk && !topic.filters.type) {
      const apartmentTopic = KEYWORD_TOPICS.find(item =>
        item.filters.type === "apartment" &&
        item.filters.bhk === topic.filters.bhk &&
        !item.expanded
      );
      if (apartmentTopic && matches.length >= MIN_KEYWORD_LISTINGS &&
          raw.get(apartmentTopic.slug)?.length === matches.length) {
        eligible.set(topic.slug, []);
        continue;
      }
    }

    const signature = matchSignature(matches);
    if (topic.expanded && (
      matches.length < MIN_EXPANDED_KEYWORD_LISTINGS ||
      publishedSignatures.has(signature)
    )) {
      eligible.set(topic.slug, []);
      continue;
    }

    eligible.set(topic.slug, matches);
    if (matches.length >= MIN_KEYWORD_LISTINGS) publishedSignatures.add(signature);
  }
  return eligible;
}

export function getKeywordListings(inventory: readonly Property[], city: KeywordCity, topic: Topic) {
  const rows = cityInventory(inventory, city);
  return eligibleTopics(rows).get(topic.slug) ?? [];
}

export function getKeywordCollections(inventory: readonly Property[]) {
  const collections: { city: KeywordCity; slug: string; label: string; href: string; count: number }[] = [];
  for (const city of Object.keys(KEYWORD_CITIES) as KeywordCity[]) {
    const rows = cityInventory(inventory, city);
    const eligible = eligibleTopics(rows);
    for (const topic of KEYWORD_TOPICS) {
      const count = eligible.get(topic.slug)?.length ?? 0;
      if (count >= MIN_KEYWORD_LISTINGS) collections.push({ city, slug: topic.slug, label: topic.label, href: keywordHref(city, topic.slug), count });
    }
  }
  return collections;
}
