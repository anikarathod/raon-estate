
export const TYPES = [
  ["residential", "Residential"],
  ["apartment", "Apartments"],
  ["villa", "Luxury Villas"],
  ["independent_house", "Independent Houses"],
  ["residential_plot", "Plots"],
  ["commercial", "Commercial"],
  ["new_project", "New Projects"],
] as const;

export const BUDGETS = [
  ["under1", "Under ₹1 Cr"],
  ["1to2", "₹1–2 Cr"],
  ["2to5", "₹2–5 Cr"],
  ["5to10", "₹5–10 Cr"],
  ["over10", "₹10 Cr+"],
  ["over5", "₹5 Cr+"],
] as const;

export const BHKS = [
  ["1", "1 BHK"],
  ["2", "2 BHK"],
  ["2.5", "2.5 BHK"],
  ["3", "3 BHK"],
  ["3.5", "3.5 BHK"],
  ["4", "4 BHK"],
  ["5plus", "5+ BHK"],
] as const;

export const POSSESSIONS = [
  ["ready_to_move", "Ready to Move"],
  ["under_construction", "Under Construction"],
  ["new_launch", "New Launch"],
  ["upcoming", "Upcoming / Pre-launch"],
] as const;

export const SORTS = [
  ["", "By Builder"],
  ["newest", "Newest First"],
  ["price_asc", "Price: Low to High"],
  ["price_desc", "Price: High to Low"],
] as const;

export type PropertyFilters = {
  q: string;
  type: string;
  budget: string;
  bhk: string;
  possession: string;
  sort: string;
};

export const EMPTY_FILTERS: PropertyFilters = {
  q: "",
  type: "",
  budget: "",
  bhk: "",
  possession: "",
  sort: "",
};

export type SearchParams = Record<
  string,
  string | string[] | undefined
>;

function get(params: SearchParams, key: string) {
  const value = params[key];

  return typeof value === "string"
    ? value.trim()
    : "";
}

// READ FILTERS

export function readFilters(
  params: SearchParams
): PropertyFilters {
  const choice = (
    key: string,
    options: readonly (readonly [string, string])[]
  ) => {
    const value = get(params, key);

    return options.some(([v]) => v === value)
      ? value
      : "";
  };

  return {
    q: get(params, "q").slice(0, 120),

    type:
      choice("type", TYPES) ||
      (TYPES.some(
        ([v]) => v === get(params, "category")
      )
        ? get(params, "category")
        : ({
            luxury_villa: "villa",
            plot: "residential_plot",
            residential_apartment: "apartment",
          } as Record<string, string>)[
            get(params, "category")
          ] || ""),

    budget: choice("budget", BUDGETS),
    bhk: choice("bhk", BHKS),
    possession: choice("possession", POSSESSIONS),
    sort: choice("sort", SORTS),
  };
}

// BUILD PROPERTY URL

export function buildPropertyHref(
  city: string,
  builder: string,
  filters: PropertyFilters
) {
  const params = new URLSearchParams();

  if (city) params.set("city", city);
  if (builder) params.set("builder", builder);

  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }

  return params.size
    ? `/properties?${params.toString()}`
    : "/properties";
}

export function hasAdvancedFilters(
  filters: PropertyFilters
) {
  return Boolean(
    filters.q ||
      filters.type ||
      filters.budget ||
      filters.bhk ||
      filters.possession
  );
}

type FilterableProperty = {
  title?: string | null;
  location_city?: string | null;
  location_area?: string | null;
  builder_name?: string | null;
  category?: string | null;
  property_type?: string | null;
  price_label?: string | null;
  bedrooms?: number | null;
  configuration?: string | null;
  possession_status?: string | null;
  status?: string | null;
};

// CONVERT PRICE LABEL TO RUPEES

export function priceInRupees(
  label: string | null | undefined
): number | null {
  const text = (label || "")
    .toLowerCase()
    .replace(/,/g, "")
    .trim();

  if (
    !text ||
    /(?:per\s*|\/\s*)(?:sq\.?\s*ft|sft|sqft|sq\s*met(?:er|re)|sqm)/.test(
      text
    )
  ) {
    return null;
  }

  const units =
    "(crores?|crs?|lakhs?|lacs?|lac|lakh|thousands?|k|million|mn)";

  const factor = (unit: string) =>
    /^(cr|crore)/.test(unit)
      ? 10_000_000
      : /^(lac|lakh)/.test(unit)
        ? 100_000
        : /^(million|mn)/.test(unit)
          ? 1_000_000
          : 1000;

  const range = new RegExp(
    "(\\d+(?:\\.\\d+)?)\\s*(?:[-–—]|to)\\s*(?:₹|inr|rs\\.?)?\\s*(\\d+(?:\\.\\d+)?)\\s*" +
      units +
      "\\b"
  ).exec(text);

  if (range) {
    return Number(range[1]) * factor(range[3]);
  }

  const amount = new RegExp(
    "(\\d+(?:\\.\\d+)?)\\s*" +
      units +
      "\\b"
  ).exec(text);

  if (amount) {
    return Number(amount[1]) * factor(amount[2]);
  }

  const raw =
    /^\s*(?:(?:from|starts?\s+from|starting\s+at)\s*)?(?:₹|inr|rs\.?)?\s*(\d+(?:\.\d+)?)(?:\s*(?:onwards|onward|\+|\*))*\s*$/.exec(
      text
    );

  if (raw && Number(raw[1]) >= 100_000) {
    return Number(raw[1]);
  }

  return null;
}

const key = (value?: string | null) =>
  (value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");

// MATCH PROPERTY FILTERS

export function matchesProperty(
  property: FilterableProperty,
  f: PropertyFilters
): boolean {

  // SEARCH

  if (f.q) {
    const normalized = [
      property.title,
      property.location_area,
      property.location_city,
      property.builder_name,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .replace(/\bbengaluru\b/g, "bangalore");

    const terms = f.q
      .toLowerCase()
      .replace(/\bbengaluru\b/g, "bangalore")
      .split(/\s+/)
      .filter(Boolean);

    if (
      !terms.every((term) =>
        normalized.includes(term)
      )
    ) {
      return false;
    }
  }

  // PROPERTY CATEGORY

  const aliases: Record<string, string> = {
    apartment: "apartment",
    apartments: "apartment",
    residential_apartment: "apartment",

    villa: "villa",
    villas: "villa",
    luxury_villa: "villa",
    gated_villa: "villa",

    independent_house: "independent_house",

    residential_plot: "residential_plot",
    plot: "residential_plot",

    commercial: "commercial",
    commercial_property: "commercial",

    new_project: "new_project",
  };

  if (f.type) {
    const types = [
      key(property.property_type),
      key(property.category),
    ].map((t) => aliases[t] || t);

    if (f.type === "residential") {
      if (
        !types.some((t) =>
          [
            "residential",
            "apartment",
            "villa",
            "independent_house",
            "residential_plot",
          ].includes(t)
        )
      ) {
        return false;
      }
    } else if (!types.includes(f.type)) {
      return false;
    }
  }

  // BUDGET

  if (f.budget) {
    const price = priceInRupees(
      property.price_label
    );

    if (price === null || price <= 0) {
      return false;
    }

    const cr = price / 10_000_000;

    if (f.budget === "under1" && cr >= 1)
      return false;

    if (
      f.budget === "1to2" &&
      (cr < 1 || cr >= 2)
    )
      return false;

    if (
      f.budget === "2to5" &&
      (cr < 2 || cr >= 5)
    )
      return false;

    if (
      f.budget === "5to10" &&
      (cr < 5 || cr >= 10)
    )
      return false;

    if (f.budget === "over10" && cr < 10)
      return false;

    if (f.budget === "over5" && cr < 5)
      return false;
  }

  // BHK CONFIGURATION

  if (f.bhk) {
    const config = (
      property.configuration || ""
    ).toLowerCase();

    const sizes = /\bbhk\b|\d\s*bhk/.test(config)
      ? (config.match(/\d+(?:\.\d+)?/g) || [])
          .map(Number)
          .filter((n) => n >= 1 && n <= 20)
      : [];

    if (
      !sizes.length &&
      Number(property.bedrooms) > 0
    ) {
      sizes.push(Number(property.bedrooms));
    }

    if (
      !sizes.some((n) =>
        f.bhk === "5plus"
          ? n >= 5
          : n === Number(f.bhk)
      )
    ) {
      return false;
    }
  }

  // POSSESSION STATUS

  if (f.possession) {
    const possession = key(
      property.possession_status
    );

    const actual =
      /^(ready|ready_to_move|ready_to_move_in|completed)$/.test(
        possession
      )
        ? "ready_to_move"
        : /^(under_construction|construction|ongoing)$/.test(
              possession
            )
          ? "under_construction"
          : /^(new_launch|newly_launched)$/.test(
                possession
              )
            ? "new_launch"
            : /^(upcoming|pre_launch|launching_soon)$/.test(
                  possession
                )
              ? "upcoming"
              : possession;

    if (actual !== f.possession) {
      return false;
    }
  }

  return true;
}

// SORT PROPERTIES

export function sortProperties<
  T extends FilterableProperty
>(
  properties: T[],
  sort: string
): T[] {
  if (
    sort !== "price_asc" &&
    sort !== "price_desc"
  ) {
    return [...properties];
  }

  return properties
    .map((property) => ({
      property,
      price: priceInRupees(property.price_label),
    }))
    .sort((a, b) => {
      if (a.price === null) {
        return b.price === null ? 0 : 1;
      }

      if (b.price === null) return -1;

      return sort === "price_asc"
        ? a.price - b.price
        : b.price - a.price;
    })
    .map(({ property }) => property);
}
