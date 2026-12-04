"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import AdminBuilders from "@/components/AdminBuilders";
import { supabase } from "@/lib/supabase";

type AdminTab = "properties" | "inquiries" | "seller_leads" | "builders";
type DataTab = Exclude<AdminTab, "builders">;

type Property = {
  id: string | number;
  title: string;
  images: string[] | null;
  location_area: string | null;
  location_city: string | null;
  price_label: string | null;
  status: string | null;
};

type Lead = {
  id: string | number;
  created_at: string;
  name: string;
  email: string | null;
  phone: string | null;
  message: string | null;
};

type BuyerLead = Lead & {
  properties: { title: string } | { title: string }[] | null;
};

type SellerLead = Lead & {
  property_type: string | null;
  location: string | null;
  expected_price: string | number | null;
};

const tableClass = "w-full min-w-[48rem] text-left text-sm";
const tableWrapperClass =
  "overflow-x-auto rounded-lg border border-charcoal/15 bg-warm-white";
const headerClass = "bg-beige text-charcoal-light";
const cellClass = "px-4 py-3";

export default function AdminDashboard() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<AdminTab>("properties");
  const [loading, setLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
  const [actionError, setActionError] = useState("");
  const [loadErrors, setLoadErrors] = useState<Partial<Record<DataTab, string>>>({});
  const [deletingId, setDeletingId] = useState<Property["id"] | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const [properties, setProperties] = useState<Property[]>([]);
  const [inquiries, setInquiries] = useState<BuyerLead[]>([]);
  const [sellerLeads, setSellerLeads] = useState<SellerLead[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (cancelled) return;

        if (error || !session) {
          router.replace("/admin/login");
          return;
        }

        const [propertyResult, buyerResult, sellerResult] = await Promise.all([
          supabase
            .from("properties")
            .select("id, title, images, location_area, location_city, price_label, status")
            .order("created_at", { ascending: false }),
          supabase
            .from("inquiries")
            .select("id, created_at, name, email, phone, message, properties(title)")
            .order("created_at", { ascending: false }),
          supabase
            .from("seller_leads")
            .select("id, created_at, name, email, phone, message, property_type, location, expected_price")
            .order("created_at", { ascending: false }),
        ]);

        if (cancelled) return;

        setProperties(propertyResult.data ?? []);
        setInquiries(buyerResult.data ?? []);
        setSellerLeads(sellerResult.data ?? []);
        setLoadErrors({
          properties: propertyResult.error ? "Could not load properties." : undefined,
          inquiries: buyerResult.error ? "Could not load buyer leads." : undefined,
          seller_leads: sellerResult.error ? "Could not load seller leads." : undefined,
        });
        setLoading(false);
      } catch {
        if (!cancelled) {
          setDashboardError("Could not load the dashboard. Refresh the page to try again.");
          setLoading(false);
        }
      }
    }

    void loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleLogout() {
    setActionError("");
    setSigningOut(true);

    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      router.replace("/admin/login");
    } catch {
      setActionError("Could not sign out. Please try again.");
      setSigningOut(false);
    }
  }

  async function handleDeleteProperty(property: Property) {
    if (deletingId !== null || !window.confirm(`Delete "${property.title}"?`)) {
      return;
    }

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
        setActionError("Could not confirm deletion. Refresh the dashboard to check the property.");
        return;
      }

      setProperties((current) => current.filter(({ id }) => id !== property.id));
    } catch {
      setActionError("Could not reach Supabase. Refresh the dashboard to check the property.");
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) {
    return (
      <p role="status" className="grid min-h-screen place-items-center bg-beige font-serif text-2xl">
        Loading dashboard…
      </p>
    );
  }

  if (dashboardError) {
    return <p role="alert" className="p-6 text-red-700">{dashboardError}</p>;
  }

  const tabs: { id: AdminTab; label: string }[] = [
    { id: "properties", label: "Properties" },
    {
      id: "inquiries",
      label: loadErrors.inquiries ? "Buyer Leads" : `Buyer Leads (${inquiries.length})`,
    },
    {
      id: "seller_leads",
      label: loadErrors.seller_leads
        ? "Seller Leads"
        : `Seller Leads (${sellerLeads.length})`,
    },
    { id: "builders", label: "Builders" },
  ];

  const tabError = activeTab === "builders" ? undefined : loadErrors[activeTab];

  return (
    <div className="min-h-screen bg-beige text-charcoal">
      <header className="bg-charcoal text-warm-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <span className="font-serif text-xl tracking-wide">RAON ADMIN</span>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/" className="hover:underline">
              View website
            </Link>
            <button
              type="button"
              disabled={signingOut}
              onClick={handleLogout}
              className="rounded bg-champagne px-4 py-2 font-medium text-charcoal disabled:opacity-60"
            >
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-5 py-8 sm:px-8 sm:py-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-serif text-3xl sm:text-4xl">Dashboard</h1>
          {activeTab === "properties" && (
            <Link
              href="/admin/add"
              className="rounded bg-charcoal px-4 py-2.5 text-sm font-medium text-warm-white"
            >
              + Add property
            </Link>
          )}
        </div>

        <nav aria-label="Dashboard sections" className="flex flex-wrap gap-2 border-b border-charcoal/15">
          {tabs.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={`border-b-2 px-3 py-3 text-sm ${
                activeTab === id
                  ? "border-charcoal font-semibold text-charcoal"
                  : "border-transparent text-charcoal-light hover:border-champagne"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {actionError && (
          <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-800">
            {actionError}
          </p>
        )}

        {tabError && (
          <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-800">
            {tabError} Refresh the page to try again.
          </p>
        )}

        {activeTab === "properties" && !tabError && (
          <div className={tableWrapperClass}>
            {properties.length === 0 ? (
              <p className="p-6 text-sm">No properties added yet.</p>
            ) : (
              <table className={tableClass}>
                <thead className={headerClass}>
                  <tr>
                    <th scope="col" className={cellClass}>Property</th>
                    <th scope="col" className={cellClass}>Location</th>
                    <th scope="col" className={cellClass}>Price</th>
                    <th scope="col" className={cellClass}>Status</th>
                    <th scope="col" className={`${cellClass} text-right`}>Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-charcoal/10">
                  {properties.map((property) => (
                    <tr key={property.id}>
                      <td className={cellClass}>
                        <div className="flex items-center gap-3">
                          {property.images?.[0] ? (
                            // Listing images can come from external storage hosts.
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={property.images[0]}
                              alt=""
                              loading="lazy"
                              className="h-12 w-16 shrink-0 rounded object-cover"
                            />
                          ) : (
                            <span className="grid h-12 w-16 shrink-0 place-items-center rounded bg-beige text-xs">
                              No photo
                            </span>
                          )}
                          <span className="font-medium">{property.title}</span>
                        </div>
                      </td>
                      <td className={cellClass}>
                        {[property.location_area, property.location_city].filter(Boolean).join(", ") || "—"}
                      </td>
                      <td className={cellClass}>{property.price_label || "—"}</td>
                      <td className={`${cellClass} capitalize`}>
                        {property.status || "Available"}
                      </td>
                      <td className={`${cellClass} text-right`}>
                        <button
                          type="button"
                          aria-label={`Delete ${property.title}`}
                          disabled={deletingId !== null}
                          onClick={() => handleDeleteProperty(property)}
                          className="text-red-700 underline underline-offset-4 disabled:opacity-50"
                        >
                          {deletingId === property.id ? "Deleting…" : "Delete"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === "inquiries" && !tabError && (
          <LeadTable
            personHeading="Customer"
            detailsHeading="Property"
            emptyMessage="No buyer leads yet."
            leads={inquiries.map((lead) => {
              const property = Array.isArray(lead.properties)
                ? lead.properties[0]
                : lead.properties;

              return { ...lead, details: property?.title || "General inquiry" };
            })}
          />
        )}

        {activeTab === "seller_leads" && !tabError && (
          <LeadTable
            personHeading="Owner"
            detailsHeading="Property details"
            emptyMessage="No seller leads yet."
            leads={sellerLeads.map((lead) => ({
              ...lead,
              details: [lead.property_type, lead.location].filter(Boolean).join(" · "),
              price: lead.expected_price,
            }))}
          />
        )}

        {activeTab === "builders" && <AdminBuilders />}
      </main>
    </div>
  );
}

function LeadTable({
  personHeading,
  detailsHeading,
  emptyMessage,
  leads,
}: {
  personHeading: string;
  detailsHeading: string;
  emptyMessage: string;
  leads: (Lead & { details: string; price?: string | number | null })[];
}) {
  return (
    <div className={tableWrapperClass}>
      {leads.length === 0 ? (
        <p className="p-6 text-sm">{emptyMessage}</p>
      ) : (
        <table className={tableClass}>
          <thead className={headerClass}>
            <tr>
              {["Date", personHeading, "Contact", detailsHeading, "Message"].map(
                (heading) => (
                  <th key={heading} scope="col" className={cellClass}>
                    {heading}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-charcoal/10">
            {leads.map((lead) => (
              <tr key={lead.id}>
                <td className={`${cellClass} whitespace-nowrap`}>
                  {new Date(lead.created_at).toLocaleDateString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  })}
                </td>
                <td className={`${cellClass} font-medium`}>{lead.name}</td>
                <td className={cellClass}>
                  {lead.email && <div>{lead.email}</div>}
                  {lead.phone && <div>{lead.phone}</div>}
                  {!lead.email && !lead.phone && "—"}
                </td>
                <td className={cellClass}>
                  <div>{lead.details || "—"}</div>
                  {lead.price != null && <div className="font-medium">{lead.price}</div>}
                </td>
                <td className={`${cellClass} max-w-xs whitespace-pre-wrap break-words`}>
                  {lead.message || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}