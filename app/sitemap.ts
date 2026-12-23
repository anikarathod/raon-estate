import type { MetadataRoute } from "next";
import { supabase } from "@/lib/supabase";

export const revalidate = 3600;

const BASE_URL = "https://www.raonestate.in";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/` },
    { url: `${BASE_URL}/properties` },
    { url: `${BASE_URL}/hyderabad` },
    { url: `${BASE_URL}/goa` },
    { url: `${BASE_URL}/bangalore` },
    { url: `${BASE_URL}/builders` },
    { url: `${BASE_URL}/about` },
    { url: `${BASE_URL}/blog` },
  ];

  const propertyPages: MetadataRoute.Sitemap = [];
  const batchSize = 500;

  for (let offset = 0; ; offset += batchSize) {
    const { data, error } = await supabase
      .from("properties")
      .select("slug")
      .eq("listing_type", "buy")
      .not("slug", "is", null)
      .order("id", { ascending: true })
      .range(offset, offset + batchSize - 1);

    if (error) {
      console.error("Sitemap error:", error.message);
      throw new Error("Unable to generate property sitemap");
    }

    for (const property of data ?? []) {
      if (property.slug?.trim()) {
        propertyPages.push({
          url: `${BASE_URL}/properties/${encodeURIComponent(
            property.slug
          )}`,
        });
      }
    }

    if (!data || data.length < batchSize) break;
  }

  // Only published, publicly visible articles; scheduled future articles
  // and drafts must not appear in the sitemap.
  const blogPages: MetadataRoute.Sitemap = [];
  const now = new Date().toISOString();

  for (let offset = 0; ; offset += batchSize) {
    const { data, error } = await supabase
      .from("blogs")
      .select("slug,published_at,updated_at")
      .eq("status", "published")
      .lte("published_at", now)
      .not("slug", "is", null)
      .order("id", { ascending: true })
      .range(offset, offset + batchSize - 1);

    if (error) {
      console.error("Blog sitemap error:", error.message);
      // Keep existing sitemap URLs available during a blog query failure.
      break;
    }

    for (const article of data ?? []) {
      if (!article.slug?.trim()) continue;
      const value = article.updated_at || article.published_at;
      const modified = value ? new Date(value) : null;
      blogPages.push({
        url: `${BASE_URL}/blog/${encodeURIComponent(article.slug)}`,
        ...(modified && Number.isFinite(modified.getTime())
          ? { lastModified: modified }
          : {}),
      });
    }

    if (!data || data.length < batchSize) break;
  }

  return [...pages, ...propertyPages, ...blogPages];
}
