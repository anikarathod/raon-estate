import { Suspense } from "react";
import Link from "next/link";
import FooterClient, { FooterSection } from "@/components/FooterClient";
import { getPublicInventory } from "@/lib/publicPropertyInventory";
import { getKeywordCollections } from "@/lib/propertyKeywordSeo";
import { LOCATION_CITIES, locationCityKey, areaSlug, areaPath, type LocationCityKey } from "@/lib/locationSeo";
import { getPublicBuilders, builderRoutes } from "@/lib/builderSeo";

type FooterLink = { name: string; href: string };

async function FooterSeoLinks() {
  // The underlying public inventory and builder queries already have
  // shared 60-second caches and invalidation tags.
  const [inventoryResult, builderResult] = await Promise.allSettled([
    getPublicInventory(""),
    getPublicBuilders(),
  ]);

  if (inventoryResult.status === "rejected") {
    console.error("Footer property links unavailable:", inventoryResult.reason);
    return null;
  }

  const inventory = inventoryResult.value;
  const active = inventory.filter(p => p.status === "available" && p.slug?.trim());
  const keywordCollections = getKeywordCollections(inventory);

  // Use the exact same slug helpers and city mapping as the locality pages.
  const localities = new Map<string, { city: LocationCityKey; name: string; href: string; properties: Set<string> }>();
  const builderCounts = new Map<string, Set<string>>();
  for (const p of active) {
    const city = locationCityKey(p.location_city);
    const slug = areaSlug(p.location_area);
    if (city && slug && typeof p.location_area === "string") {
      const href = areaPath(city, slug);
      const locality = localities.get(href) ?? {
        city, name: p.location_area.trim().replace(/\s+/g, " "), href,
        properties: new Set<string>(),
      };
      locality.properties.add(p.slug);
      localities.set(href, locality);
    }
    if (p.builder_id != null) {
      const id = String(p.builder_id);
      const slugs = builderCounts.get(id) ?? new Set<string>();
      slugs.add(p.slug);
      builderCounts.set(id, slugs);
    }
  }

  // The footer stays small; full directories are accessible through city pages.
  const cityGroups = (Object.keys(LOCATION_CITIES) as LocationCityKey[]).map(city => {
    const areas: FooterLink[] = [...localities.values()]
      .filter(area => area.city === city)
      .sort((a, b) => b.properties.size - a.properties.size || a.name.localeCompare(b.name))
      .slice(0, 3)
      .map(area => ({ name: `Properties in ${area.name}`, href: area.href }));

    const topics: FooterLink[] = keywordCollections
      .filter(topic => topic.city === city)
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
      .slice(0, 2)
      .map(topic => ({ name: topic.label, href: topic.href }));

    return { city, name: LOCATION_CITIES[city].name, links: [...areas, ...topics] };
  }).filter(group => group.links.length > 0);

  // Reuse the canonical builder-route generator; never recreate slugs manually.
  const builders = builderResult.status === "fulfilled"
    ? builderRoutes(builderResult.value)
        .filter(builder => builderCounts.has(builder.id))
        .sort((a, b) => (builderCounts.get(b.id)?.size ?? 0) - (builderCounts.get(a.id)?.size ?? 0) || a.name.localeCompare(b.name))
        .slice(0, 5)
        .map(builder => ({ name: builder.name, href: builder.href }))
    : [];
  if (builderResult.status === "rejected") {
    console.error("Footer builder links unavailable:", builderResult.reason);
  }

  if (!cityGroups.length && !builders.length) return null;

  return (
    <div className="mt-3 sm:mt-10 sm:border-t sm:border-[#DCE1EB] sm:pt-8">
      <FooterSection title="Explore Property Searches">
        <nav aria-label="Property and builder searches" className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {cityGroups.map(group => (
            <div key={group.city} className="min-w-0">
              <h4 className="mb-2 text-sm font-semibold text-[#E2C58F] sm:text-[#1D1945]">{group.name}</h4>
              <ul className="space-y-0 sm:space-y-1">
                {group.links.map(link => (
                  <li key={link.href}>
                    <Link href={link.href} prefetch={false} className="inline-flex min-h-11 items-center break-words text-sm leading-normal text-white/85 hover:text-[#E2C58F] hover:underline sm:min-h-8 sm:text-[#41465A] sm:hover:text-[#087D23]">
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {builders.length > 0 && (
            <div className="min-w-0">
              <h4 className="mb-2 text-sm font-semibold text-[#E2C58F] sm:text-[#1D1945]">Builders with Available Projects</h4>
              <ul className="space-y-0 sm:space-y-1">
                {builders.map(link => (
                  <li key={link.href}>
                    <Link href={link.href} prefetch={false} className="inline-flex min-h-11 items-center break-words text-sm leading-normal text-white/85 hover:text-[#E2C58F] hover:underline sm:min-h-8 sm:text-[#41465A] sm:hover:text-[#087D23]">
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/builders" prefetch={false} className="mt-2 inline-flex min-h-11 items-center text-xs font-semibold text-[#E2C58F] hover:underline sm:min-h-8 sm:text-[#087D23]">View All Builders →</Link>
            </div>
          )}
        </nav>
      </FooterSection>
    </div>
  );
}

// Server boundary: keep the links in server-rendered HTML and preserve the
// existing interactive footer and lazy-loaded social media menus.
export default function Footer() {
  return (
    <FooterClient seoLinks={<Suspense fallback={null}><FooterSeoLinks /></Suspense>} />
  );
}
