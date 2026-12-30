import type { MetadataRoute } from "next";
import { supabase } from "@/lib/supabase";
import { builderRoutes, getPublicBuilders } from "@/lib/builderSeo";
import { areaPath, areaSlug, locationCityKey } from "@/lib/locationSeo";

import { getPublicInventory } from "@/lib/publicPropertyInventory";
import { getKeywordCollections } from "@/lib/propertyKeywordSeo";

export const revalidate = 3600;

const BASE_URL = "https://www.raonestate.in";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // ========================================
  // STATIC WEBSITE PAGES
  // ========================================

  const pages: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/` },
    { url: `${BASE_URL}/properties` },
    { url: `${BASE_URL}/hyderabad` },
    { url: `${BASE_URL}/goa` },
    { url: `${BASE_URL}/bangalore` },
    { url: `${BASE_URL}/builders` },
    { url: `${BASE_URL}/about` },
    { url: `${BASE_URL}/blog` },
    { url: `${BASE_URL}/contact` },
  ];

  // ========================================
  // DYNAMIC PROPERTY PAGES
  // ========================================

  const propertyPages: MetadataRoute.Sitemap = [];
  const locationPaths = new Set<string>();
  const activeListingBuilderIds = new Set<string>();
  const batchSize = 500;

  for (let offset = 0; ; offset += batchSize) {
    const { data, error } = await supabase
      .from("properties")
      .select("slug,builder_id,status,location_city,location_area")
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
          url: `${BASE_URL}/properties/${encodeURIComponent(property.slug)}`,
        });

        if (property.status === "available") {
          const city = locationCityKey(property.location_city);
          const slug = areaSlug(property.location_area);

          if (city && slug) {
            locationPaths.add(areaPath(city, slug));
          }
        }

        if (
          property.status === "available" &&
          property.builder_id != null
        ) {
          activeListingBuilderIds.add(
            String(property.builder_id)
          );
        }
      }
    }

    if (!data || data.length < batchSize) break;
  }

  // ========================================
  // BUILDER SEO PAGES
  // ========================================

  let builderPages: MetadataRoute.Sitemap = [];

  try {
    const builders = builderRoutes(await getPublicBuilders());

    builderPages = builders
      .filter((builder) =>
        activeListingBuilderIds.has(builder.id)
      )
      .map((builder) => ({
        url: BASE_URL + builder.href,
      }));
  } catch (error) {
    console.error(
      "Builder sitemap error:",
      error instanceof Error ? error.message : "Unknown error"
    );
  }

  // ========================================
  // PUBLISHED BLOG PAGES
  // ========================================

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
      break;
    }

    for (const article of data ?? []) {
      if (!article.slug?.trim()) continue;

      const value =
        article.updated_at || article.published_at;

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

  // ========================================
  // LOCATION-BASED SEO PAGES
  // ========================================

  const areaPages: MetadataRoute.Sitemap = [
    ...locationPaths,
  ]
    .sort()
    .map((path) => ({
      url: BASE_URL + path,
    }));

  // ========================================
  // KEYWORD-BASED SEO COLLECTIONS
  // ========================================

  let keywordPages: MetadataRoute.Sitemap = [];

  try {
    keywordPages = getKeywordCollections(
      await getPublicInventory("")
    ).map((item) => ({
      url: BASE_URL + item.href,
    }));
  } catch (error) {
    console.error(
      "Keyword sitemap error:",
      error instanceof Error ? error.message : "Unknown error"
    );
  }

  // ========================================
  // COMBINE ALL SEO PAGES
  // ========================================

  const allPages: MetadataRoute.Sitemap = [
    ...pages,
    ...propertyPages,
    ...builderPages,
    ...areaPages,
    ...keywordPages,
    ...blogPages,
  ];

  // Remove duplicate URLs
  return Array.from(
    new Map(
      allPages.map((page) => [page.url, page])
    ).values()
  );
}