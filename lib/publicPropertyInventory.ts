import type { Property } from "@/components/CompactPropertyCard";
import { createClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";

// Isolated anonymous client: no request-specific auth or session data is cached.
const publicSupabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  }
);

const INVENTORY_REVALIDATE_SECONDS = 60;

// Explicitly select only the public fields used by cards and search filters.
const PROPERTY_COLUMNS =
  "id,title,slug,location_city,location_area,price_label,bedrooms,bathrooms,area_sqft,images,configuration,min_area_sqft,max_area_sqft,status,category,property_type,possession_status,builder_id,rera_number";

function toPublicProperty(row: Record<string, unknown>): Property {
  const text = (value: unknown) => typeof value === "string" ? value : "";
  const optionalText = (value: unknown) =>
    typeof value === "string" ? value : null;
  const number = (value: unknown) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  };
  const area = (value: unknown) =>
    typeof value === "number" || typeof value === "string" ? value : null;

  return {
    id: String(row.id),
    title: text(row.title),
    slug: text(row.slug),
    location_city: text(row.location_city),
    location_area: text(row.location_area),
    price_label: text(row.price_label),
    bedrooms: number(row.bedrooms),
    bathrooms: number(row.bathrooms),
    area_sqft: number(row.area_sqft),
    images: Array.isArray(row.images)
      ? row.images.filter((image): image is string => typeof image === "string")
      : [],
    configuration: optionalText(row.configuration),
    min_area_sqft: area(row.min_area_sqft),
    max_area_sqft: area(row.max_area_sqft),
    status: optionalText(row.status),
    category: optionalText(row.category),
    property_type: optionalText(row.property_type),
    possession_status: optionalText(row.possession_status),
    builder_id: row.builder_id == null ? null : String(row.builder_id),
    rera_number: optionalText(row.rera_number),
  };
}

export const getPublicInventory = unstable_cache(
  async (city: string): Promise<Property[]> => {
    const result: Property[] = [];
    const batch = 500;
    let columns = PROPERTY_COLUMNS;

    const fetchBatch = (offset: number) => {
      let query = publicSupabase
        .from("properties")
        .select(columns)
        .eq("listing_type", "buy");

      if (city === "Bengaluru") {
        query = query.in("location_city", ["Bengaluru", "Bangalore"]);
      } else if (city) {
        query = query.eq("location_city", city);
      }

      return query
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(offset, offset + batch - 1);
    };

    for (let offset = 0; ; offset += batch) {
      let response = await fetchBatch(offset);

      // Compatibility with older schemas: project only the public fields
      // even if the legacy database requires selecting all columns.
      if (
        offset === 0 &&
        response.error &&
        (response.error.code === "42703" ||
          response.error.code === "PGRST204")
      ) {
        console.warn("Public inventory column selection failed; using compatibility fallback.");
        columns = "*";
        response = await fetchBatch(offset);
      }

      if (response.error) throw new Error(response.error.message);

      const rows = response.data ?? [];
      for (const row of rows) {
        result.push(toPublicProperty(row as unknown as Record<string, unknown>));
      }

      if (rows.length < batch) break;
    }

    return result;
  },
  ["raon-public-inventory-properties-v1"],
  {
    revalidate: INVENTORY_REVALIDATE_SECONDS,
    tags: ["raon-properties"],
  }
);

