
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import AdminBuilders from "@/components/AdminBuilders";
import { supabase } from "@/lib/supabase";

type AdminTab = "properties" | "builders";

type Property = {
  id: string | number;
  title: string;
  images: string[] | null;
  location_area: string | null;
  location_city: string | null;
  price_label: string | null;
  status: string | null;
  is_featured: boolean | null;
  is_trending: boolean | null;
};

export default function AdminDashboard() {
  const router = useRouter();

  const [activeTab, setActiveTab] =
    useState<AdminTab>("properties");

  const [loading, setLoading] = useState(true);

  const [dashboardError, setDashboardError] =
    useState("");

  const [actionError, setActionError] =
    useState("");

  const [deletingId, setDeletingId] =
    useState<Property["id"] | null>(null);

  const [signingOut, setSigningOut] =
    useState(false);

  const [properties, setProperties] =
    useState<Property[]>([]);

  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  const [visibility, setVisibility] = useState("all");
  const [savingId, setSavingId] = useState<Property["id"] | null>(null);
  const featuredCount = properties.filter(p => p.is_featured).length;
  const trendingCount = properties.filter(p => p.is_trending).length;
  const cities = Array.from(new Set(properties.map(p => p.location_city).filter((c): c is string => Boolean(c)))).sort();

  async function toggleVisibility(property: Property, field: "is_featured" | "is_trending") {
    if (savingId !== null || deletingId !== null || signingOut) return;
    setSavingId(property.id);
    setActionError("");
    try {
      const { data, error } = await supabase.from("properties")
        .update({ [field]: !property[field] })
        .eq("id", property.id)
        .select("id, is_featured, is_trending")
        .single();
      if (error || !data) throw error || new Error("Update not confirmed.");
      setProperties(current => current.map(p => p.id === property.id ? { ...p, is_featured: data.is_featured, is_trending: data.is_trending } : p));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not update visibility. Check database permissions and refresh.");
    } finally {
      setSavingId(null);
    }
  }

  // ========================================
  // LOAD ADMIN DASHBOARD
  // ========================================

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      try {
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (cancelled) return;

        if (error || !session) {
          router.replace("/admin/login");
          return;
        }

        const {
          data,
          error: propertyError,
        } = await supabase
          .from("properties")
          .select(
            "id, title, images, location_area, location_city, price_label, status, is_featured, is_trending"
          )
          .order("created_at", {
            ascending: false,
          });

        if (cancelled) return;

        if (propertyError) {
          throw propertyError;
        }

        setProperties(data ?? []);
        setLoading(false);

      } catch {
        if (!cancelled) {
          setDashboardError(
            "Could not load the dashboard. Refresh the page to try again."
          );

          setLoading(false);
        }
      }
    }

    void loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [router]);

  // ========================================
  // ADMIN LOGOUT
  // ========================================

  async function handleLogout() {
    setActionError("");
    setSigningOut(true);

    try {
      const { error } =
        await supabase.auth.signOut();

      if (error) throw error;

      router.replace("/admin/login");

    } catch {
      setActionError(
        "Could not sign out. Please try again."
      );

      setSigningOut(false);
    }
  }

  // ========================================
  // DELETE PROPERTY
  // ========================================

  async function handleDeleteProperty(
    property: Property
  ) {
    if (deletingId !== null || savingId !== null || signingOut) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${property.title}"?`
    );

    if (!confirmed) return;

    setActionError("");
    setDeletingId(property.id);

    try {
      const { data, error } = await supabase
        .from("properties")
        .delete()
        .eq("id", property.id)
        .select("id")
        .maybeSingle();

      if (error || !data) {
        throw error ||
          new Error("Could not confirm deletion.");
      }

      setProperties((current) =>
        current.filter(
          ({ id }) => id !== property.id
        )
      );

    } catch (err: unknown) {
      setActionError(
        typeof err === "object" &&
          err !== null &&
          "message" in err
          ? String(err.message)
          : "Could not delete property. Please try again."
      );

    } finally {
      setDeletingId(null);
    }
  }

  // ========================================
  // SEARCH PROPERTIES
  // ========================================

  const searchTerm = search.trim().toLowerCase();

  const filteredProperties = properties.filter(
    (property) =>
      (!city || property.location_city === city) &&
      (visibility === "all" || (visibility === "featured" && property.is_featured) || (visibility === "trending" && property.is_trending)) &&
      [
        property.title,
        property.location_area,
        property.location_city,
        property.price_label,
        property.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(searchTerm)
  );

  // ========================================
  // LOADING SCREEN
  // ========================================

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">

        <div className="text-center">

          <div className="mx-auto mb-5 h-10 w-10 animate-spin rounded-full border-2 border-border-main border-t-champagne" />

          <p
            role="status"
            className="font-serif text-2xl text-foreground"
          >
            Loading dashboard...
          </p>

        </div>

      </div>
    );
  }

  if (dashboardError) {
    return (
      <div className="min-h-screen bg-background p-8">

        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700"
        >
          {dashboardError}
        </p>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-5 rounded-md bg-charcoal px-5 py-3 text-sm text-warm-white"
        >
          Refresh Dashboard
        </button>

      </div>
    );
  }

  // ========================================
  // DASHBOARD TABS
  // ========================================

  const tabs: {
    id: AdminTab;
    label: string;
  }[] = [
    {
      id: "properties",
      label: `Properties (${properties.length})`,
    },
    {
      id: "builders",
      label: "Builders",
    },
  ];

  // ========================================
  // ADMIN DASHBOARD
  // ========================================

  return (
    <div className="min-h-screen bg-background text-foreground">

      {/* Admin Header */}

      <header className="bg-charcoal text-warm-white">

        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">

          <div>

            <span className="font-serif text-xl tracking-wide">
              RAON ADMIN
            </span>

            <p className="mt-1 text-[10px] uppercase tracking-widest text-brand-yellow">
              Property Management
            </p>

          </div>

          <div className="flex items-center gap-4 text-sm">

            <Link
              href="/"
              className="transition-colors hover:text-brand-yellow"
            >
              View Website
            </Link>

            <button
              type="button"
              disabled={signingOut || savingId !== null || deletingId !== null}
              onClick={handleLogout}
              className="rounded-md bg-brand-yellow px-4 py-2 font-medium text-brand-navy transition-colors hover:bg-white disabled:opacity-60"
            >
              {signingOut
                ? "Signing out..."
                : "Sign out"}
            </button>

          </div>

        </div>

      </header>

      {/* Dashboard Content */}

      <main className="mx-auto max-w-7xl space-y-6 px-5 py-8 sm:px-8 sm:py-12">

        {/* Page Heading */}

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>

            <h1 className="font-serif text-3xl sm:text-4xl">
              Dashboard
            </h1>

            <p className="mt-2 text-sm text-foreground/60">
              Manage your properties, builders, social media accounts, enquiries, site visits, analytics and homepage hero.
            </p>

          </div>

          {activeTab === "properties" && (

            <Link
              href="/admin/add"
              className="rounded-md bg-charcoal px-5 py-3 text-sm font-medium text-warm-white transition-colors hover:bg-brand-green-dark hover:text-white"
            >
              + Add Property
            </Link>

          )}

        </div>

        {/* Dashboard navigation */}

        <nav
          aria-label="Dashboard sections"
          className="flex flex-wrap gap-5 border-b border-border-main"
        >

          {tabs.map(({ id, label }) => (

            <button
              key={id}
              type="button"
              aria-pressed={activeTab === id}
              onClick={() => {
                setActiveTab(id);
                setActionError("");
              }}
              className={`border-b-2 px-3 py-4 text-sm transition-colors ${
                activeTab === id
                  ? "border-champagne font-semibold text-champagne"
                  : "border-transparent text-foreground/60 hover:border-champagne hover:text-champagne"
              }`}
            >
              {label}
            </button>

          ))}

          <Link
            href="/admin/social-media"
            className="inline-flex items-center gap-2 border-b-2 border-transparent px-3 py-4 text-sm text-foreground/60 transition-colors hover:border-champagne hover:text-champagne"
          >
            Social Media Management
          </Link>

          <Link
            href="/admin/enquiries"
            className="inline-flex items-center gap-2 border-b-2 border-transparent px-3 py-4 text-sm text-foreground/60 transition-colors hover:border-champagne hover:text-champagne"
          >
            Enquiries &amp; Site Visits
          </Link>

          <Link
            href="/admin/analytics"
            className="inline-flex items-center gap-2 border-b-2 border-transparent px-3 py-4 text-sm text-foreground/60 transition-colors hover:border-champagne hover:text-champagne"
          >
            Analytics
          </Link>
          <Link
            href="/admin/hero"
            className="inline-flex items-center gap-2 border-b-2 border-transparent px-3 py-4 text-sm text-foreground/60 transition-colors hover:border-champagne hover:text-champagne"
          >
            Hero Management
          </Link>
        </nav>

        {/* Error Message */}

        {actionError && (

          <p
            role="alert"
            className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {actionError}
          </p>

        )}

        {/* ========================================
            PROPERTIES SECTION
        ======================================== */}

        {activeTab === "properties" && (

          <>

            {/* Visibility summary and filters */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                { label: "Total Properties", count: properties.length, value: "all" },
                { label: "Featured Properties", count: featuredCount, value: "featured" },
                { label: "Trending Properties", count: trendingCount, value: "trending" },
              ].map(item => (
                <button key={item.value} type="button" aria-pressed={visibility === item.value}
                  onClick={() => setVisibility(item.value)}
                  className={`rounded-xl border p-5 text-left transition-colors ${visibility === item.value ? "border-brand-green-dark bg-green-50" : "border-border-main bg-card hover:border-brand-green-dark"}`}>
                  <span className="text-sm text-muted">{item.label}</span>
                  <span className="mt-2 block text-3xl font-bold text-brand-navy">{item.count}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-3">
              <select aria-label="Filter by city" value={city} onChange={e => setCity(e.target.value)} className="rounded-lg border border-border-main bg-card px-4 py-3 text-sm">
                <option value="">All Cities</option>
                {cities.map(c => <option key={c} value={c}>{c === "Bengaluru" ? "Bangalore" : c}</option>)}
              </select>
              <select aria-label="Filter by visibility" value={visibility} onChange={e => setVisibility(e.target.value)} className="rounded-lg border border-border-main bg-card px-4 py-3 text-sm">
                <option value="all">All Properties</option>
                <option value="featured">Featured Properties</option>
                <option value="trending">Trending Properties</option>
              </select>
              <button type="button" onClick={() => { setSearch(""); setCity(""); setVisibility("all"); }} className="text-sm font-medium text-brand-green-dark underline">Clear Filters</button>
            </div>
            {/* Search Properties */}

            <div className="flex flex-wrap items-center justify-between gap-4">

              <div className="relative w-full max-w-md">

                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/50"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-4-4" />
                </svg>

                <input
                  type="search"
                  aria-label="Search properties"
                  value={search}
                  onChange={(e) =>
                    setSearch(e.target.value)
                  }
                  placeholder="Search property, city or location..."
                  className="w-full rounded-md border border-border-main bg-card py-3 pl-10 pr-4 text-sm outline-none focus:border-champagne"
                />

              </div>

              <p className="text-sm text-foreground/60">

                Showing {filteredProperties.length} of{" "}
                {properties.length} properties

              </p>

            </div>

            {/* Property Table */}

            <div className="overflow-x-auto rounded-lg border border-border-main bg-card">

              {filteredProperties.length === 0 ? (

                <div className="p-12 text-center">

                  <h2 className="font-serif text-xl">

                    {properties.length === 0
                      ? "No properties added yet"
                      : "No matching properties"}

                  </h2>

                  <p className="mt-3 text-sm text-foreground/60">

                    {properties.length === 0
                      ? "Add your first property to get started."
                      : "Try searching for another property or location."}

                  </p>

                  {properties.length === 0 ? (

                    <Link
                      href="/admin/add"
                      className="mt-5 inline-block rounded-md bg-charcoal px-5 py-3 text-sm text-warm-white hover:bg-brand-green-dark hover:text-white"
                    >
                      + Add Property
                    </Link>

                  ) : (

                    <button
                      type="button"
                      onClick={() => { setSearch(""); setCity(""); setVisibility("all"); }}
                      className="mt-5 text-sm text-champagne underline"
                    >
                      Clear Filters
                    </button>

                  )}

                </div>

              ) : (

                <table className="w-full min-w-[65rem] text-left text-sm">

                  <thead className="border-b border-border-main bg-background text-foreground/70">

                    <tr>

                      <th scope="col" className="px-5 py-4">
                        Property
                      </th>

                      <th scope="col" className="px-5 py-4">
                        Location
                      </th>

                      <th scope="col" className="px-5 py-4">
                        Price
                      </th>

                      <th scope="col" className="px-5 py-4">
                        Status
                      </th>

                      <th scope="col" className="px-5 py-4 text-right">
                        Actions
                      </th>

                    </tr>

                  </thead>

                  <tbody className="divide-y divide-border-main">

                    {filteredProperties.map((property) => (

                      <tr
                        key={property.id}
                        className="transition-colors hover:bg-background/70"
                      >

                        {/* Property Image and Name */}

                        <td className="px-5 py-4">

                          <div className="flex items-center gap-4">

                            <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-md">

                              {property.images?.[0] ? (

                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={property.images[0]}
                                  alt={property.title}
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />

                              ) : (

                                <div className="grid h-full w-full place-items-center bg-background text-xs text-foreground/50">
                                  No Photo
                                </div>

                              )}

                              {!!property.images?.length && (

                                <span className="absolute bottom-1 right-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] text-white">
                                  {property.images.length} Photos
                                </span>

                              )}

                            </div>

                            <div className="max-w-[240px] space-y-2">
                              <span className="font-medium">{property.title}</span>
                              <div className="flex flex-wrap gap-1">
                                {property.is_featured && <span className="rounded-full bg-green-100 px-2 py-1 text-xs text-brand-green-dark">Featured</span>}
                                {property.is_trending && <span className="rounded-full bg-yellow-100 px-2 py-1 text-xs text-brand-navy">Trending</span>}
                              </div>
                            </div>

                          </div>

                        </td>

                        {/* Location */}

                        <td className="px-5 py-4">

                          {[
                            property.location_area,
                            property.location_city,
                          ]
                            .filter(Boolean)
                            .join(", ") || "—"}

                        </td>

                        {/* Price */}

                        <td className="whitespace-nowrap px-5 py-4 font-medium text-champagne">

                          {property.price_label || "—"}

                        </td>

                        {/* Property Status */}

                        <td className="px-5 py-4">

                          <span className="inline-block rounded-full border border-border-main bg-background px-3 py-1 text-xs capitalize">

                            {property.status || "Available"}

                          </span>

                        </td>

                        {/* Edit and Delete Actions */}

                        <td className="px-5 py-4">

                          <div className="flex items-center justify-end gap-3">

                            {/* Quick homepage visibility controls */}
                            <div className="flex flex-col gap-2 text-xs">
                              {(["is_featured", "is_trending"] as const).map(field => (
                                <label key={field} className="flex items-center gap-2 whitespace-nowrap">
                                  <input type="checkbox" checked={Boolean(property[field])}
                                    disabled={savingId !== null || deletingId !== null || signingOut}
                                    onChange={() => void toggleVisibility(property, field)}
                                    aria-label={`${field === "is_featured" ? "Featured" : "Trending"}: ${property.title}`}
                                    className="h-4 w-4 accent-[#087D23]" />
                                  {field === "is_featured" ? "Featured" : "Trending"}
                                </label>
                              ))}
                              {savingId === property.id && <span role="status">Saving...</span>}
                            </div>
                            {/* Edit Property */}

                            <Link
                              href={`/admin/edit/${encodeURIComponent(String(property.id))}`}
                              aria-label={`Edit ${property.title}`}
                              className="inline-flex items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-medium text-blue-700 transition-colors hover:border-blue-600 hover:bg-blue-600 hover:text-white"
                            >

                              <svg
                                width="15"
                                height="15"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="m16 3 5 5" />
                                <path d="M4 20l4-1L21 6l-5-5L3 14l-1 6z" />
                              </svg>

                              Edit

                            </Link>

                            {/* Delete Property */}

                            <button
                              type="button"
                              aria-label={`Delete ${property.title}`}
                              disabled={deletingId !== null || savingId !== null || signingOut}
                              onClick={() =>
                                handleDeleteProperty(property)
                              }
                              className="inline-flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-700 transition-colors hover:border-red-600 hover:bg-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                            >

                              <svg
                                width="15"
                                height="15"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M3 6h18" />
                                <path d="M8 6V4h8v2" />
                                <path d="m19 6-1 14H6L5 6" />
                                <path d="M10 10v6" />
                                <path d="M14 10v6" />
                              </svg>

                              {deletingId === property.id
                                ? "Deleting..."
                                : "Delete"}

                            </button>

                          </div>

                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              )}

            </div>

          </>

        )}

        {/* ========================================
            BUILDERS SECTION
        ======================================== */}

        {activeTab === "builders" && (
          <AdminBuilders />
        )}

      </main>

      {/* Admin Footer */}

      <footer className="mx-auto max-w-7xl border-t border-border-main px-5 py-6 text-center text-xs text-foreground/50">

        © {new Date().getFullYear()} RAON ESTATE.
        Admin Management System.

      </footer>

    </div>
  );
}
