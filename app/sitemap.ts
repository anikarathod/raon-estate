import type { MetadataRoute } from "next";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const SITE_URL = "https://www.raonestate.in";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date().toISOString();

  const staticPages: MetadataRoute.Sitemap = [
    "",
    "/properties",
    "/builders",
    "/blog",
    "/about",
    "/contact",
  ].map((path) => ({
    url: `${SITE_URL}${path}`,
  }));

  const propertyPages: MetadataRoute.Sitemap = [];
  const blogPages: MetadataRoute.Sitemap = [];
  const batchSize = 500;

  // Property pages
  for (let offset = 0; ; offset += batchSize) {
    const { data, error } = await supabase
      .from("properties")
      .select("id, slug")
      .eq("listing_type", "buy")
      .not("slug", "is", null)
      .order("id", { ascending: true })
      .range(offset, offset + batchSize - 1);

    if (error) {
      console.error("Property sitemap:", error.message);
      throw new Error("Unable to generate property sitemap");
    }

    for (const property of data ?? []) {
      if (!property.slug?.trim()) continue;

      propertyPages.push({
        url: `${SITE_URL}/properties/${encodeURIComponent(property.slug)}`,
      });
    }

    if (!data || data.length < batchSize) break;
  }

  // Published blog articles
  for (let offset = 0; ; offset += batchSize) {
    const { data, error } = await supabase
      .from("blogs")
      .select("id, slug, published_at, updated_at")
      .eq("status", "published")
      .lte("published_at", now)
      .order("id", { ascending: true })
      .range(offset, offset + batchSize - 1);

    if (error) {
      console.error("Blog sitemap:", error.message);
      throw new Error("Unable to generate blog sitemap");
    }

    for (const article of data ?? []) {
      if (!article.slug?.trim()) continue;

      blogPages.push({
        url: `${SITE_URL}/blog/${encodeURIComponent(article.slug)}`,
        lastModified: article.updated_at || article.published_at,
      });
    }

    if (!data || data.length < batchSize) break;
  }

  return [
    ...staticPages,
    ...propertyPages,
    ...blogPages,
  ];
}