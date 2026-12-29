import { unstable_cache } from "next/cache";
import { supabase } from "@/lib/supabase";

export const LOCATION_SITE_URL = "https://www.raonestate.in";
export const LOCATION_CITIES = {
  hyderabad: { name: "Hyderabad", dbNames: ["Hyderabad"] },
  goa: { name: "Goa", dbNames: ["Goa"] },
  bangalore: { name: "Bangalore", dbNames: ["Bangalore", "Bengaluru"] },
} as const;

export type LocationCityKey = keyof typeof LOCATION_CITIES;

export function areaSlug(value: unknown): string {
  if (typeof value !== "string") return "";
  const slug = value.trim().normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return !slug || ["na", "n-a", "unknown", "not-specified", "other", "null"].includes(slug) ? "" : slug;
}

export function locationCityKey(value: unknown): LocationCityKey | undefined {
  if (typeof value !== "string") return undefined;
  return (Object.keys(LOCATION_CITIES) as LocationCityKey[]).find(key =>
    (LOCATION_CITIES[key].dbNames as readonly string[]).includes(value)
  );
}

export function areaPath(city: LocationCityKey, slug: string) {
  return `/${city}/${encodeURIComponent(slug)}`;
}

export type LocationArea = { slug: string; name: string; values: string[]; count: number };

export const getLocationAreas = unstable_cache(async (city: LocationCityKey): Promise<LocationArea[]> => {
  const areas = new Map<string, { name: string; values: Set<string>; slugs: Set<string> }>();
  const batchSize = 500;
  for (let offset = 0; ; offset += batchSize) {
    const { data, error } = await supabase.from("properties")
      .select("slug,location_area")
      .eq("listing_type", "buy")
      .eq("status", "available")
      .in("location_city", [...LOCATION_CITIES[city].dbNames])
      .not("slug", "is", null)
      .order("id", { ascending: true })
      .range(offset, offset + batchSize - 1);
    if (error) throw new Error(error.message);
    const rows = data ?? [];
    for (const row of rows) {
      if (typeof row.slug !== "string" || !row.slug.trim() || typeof row.location_area !== "string") continue;
      const slug = areaSlug(row.location_area);
      if (!slug) continue;
      const group = areas.get(slug) ?? { name: row.location_area.trim().replace(/\s+/g, " "), values: new Set<string>(), slugs: new Set<string>() };
      group.values.add(row.location_area);
      group.slugs.add(row.slug);
      areas.set(slug, group);
    }
    if (rows.length < batchSize) break;
  }
  return Array.from(areas, ([slug, group]) => ({
    slug, name: group.name, values: [...group.values], count: group.slugs.size,
  })).sort((a, b) => a.name.localeCompare(b.name));
}, ["raon-location-directory-v1"], { revalidate: 60, tags: ["raon-properties"] });
