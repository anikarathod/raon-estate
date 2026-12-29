import { unstable_cache } from "next/cache";
import { supabase } from "@/lib/supabase";

export type PublicBuilder = {
  id: string;
  name: string;
  logo_url: string | null;
  logo_scale: number | null;
};

export const BUILDER_SITE_URL = "https://www.raonestate.in";

// One shared mapping for directory links, detail pages and sitemap URLs.
// Double hyphens are reserved for collision suffixes.
export function builderRoutes(builders: readonly PublicBuilder[]) {
  const base = (name: string) => name.normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    || "builder";

  const counts = new Map<string, number>();
  for (const builder of builders) {
    const key = base(builder.name);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return builders.map(builder => {
    const key = base(builder.name);
    const slug = (counts.get(key) ?? 0) > 1
      ? `${key}--${builder.id}`
      : key;
    return { ...builder, slug, href: `/builders/${encodeURIComponent(slug)}` };
  });
}

export const getPublicBuilders = unstable_cache(async (): Promise<PublicBuilder[]> => {
  const result: PublicBuilder[] = [];
  const limit = 500;
  let offset = 0;
  for (;;) {
    const { data, error } = await supabase.from("builders")
      .select("id,name,logo_url,logo_scale")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true })
      .order("id", { ascending: true })
      .range(offset, offset + limit - 1);
    if (error) throw new Error(error.message);
    const rows = data ?? [];
    for (const row of rows) {
      if (typeof row.name !== "string" || !row.name.trim()) continue;
      result.push({
        id: String(row.id),
        name: row.name.trim(),
        logo_url: typeof row.logo_url === "string" ? row.logo_url : null,
        logo_scale: typeof row.logo_scale === "number" ? row.logo_scale : null,
      });
    }
    if (rows.length < limit) break;
    offset += rows.length;
  }
  return result;
}, ["raon-public-builder-seo-v1"], {
  revalidate: 60,
  tags: ["raon-builders"],
});

export function safePublicImage(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  try {
    const input = value.trim();
    if (!input.startsWith("https://") && !/^\/(?!\/)/.test(input)) return undefined;
    const url = new URL(input, BUILDER_SITE_URL);
    if (url.protocol === "https:" && !url.username && !url.password)
      return url.href;
  } catch { /* Ignore malformed image values. */ }
  return undefined;
}

export function publicCityLabel(city: string) {
  return city.trim().toLowerCase() === "bengaluru" ? "Bangalore" : city.trim();
}

export function cityPage(city: string) {
  switch (city.trim().toLowerCase()) {
    case "hyderabad": return "/hyderabad";
    case "goa": return "/goa";
    case "bangalore":
    case "bengaluru": return "/bangalore";
    default: return null;
  }
}
