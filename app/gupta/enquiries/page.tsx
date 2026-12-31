"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

// Retains the existing admin check. Database RLS must also enforce access.
const ADMIN_UID = "66a86d97-2e73-4e76-ad7c-2f9fe91eea99";
const STATUSES = [
  ["new", "New"], ["contacted", "Contacted"],
  ["follow_up_required", "Follow-up Required"],
  ["site_visit_scheduled", "Site Visit Scheduled"],
  ["site_visit_completed", "Site Visit Completed"],
  ["booking_confirmed", "Booking Confirmed"],
  ["not_interested", "Not Interested"], ["cancelled", "Cancelled"],
] as const;
type Table = "property_enquiries" | "site_visit_requests";
type Tab = Table | "all" | "brochure_enquiry";
type Entry = {
  id: string; full_name: string; phone: string; email?: string | null;
  property_name?: string | null; builder_name?: string | null;
  city?: string | null; configuration?: string | null; budget?: string | null;
  source?: string | null; marketing_source?: string | null;
  utm_source?: string | null; utm_medium?: string | null; utm_campaign?: string | null;
  visit_date?: string | null; visit_time?: string | null; message?: string | null;
  created_at?: string | null; status: string; admin_notes?: string | null;
  follow_up_date?: string | null; whatsapp_status?: string | null;
};
type Row = Entry & { table: Table };
const PAGE_SIZE = 20;
const field = "w-full min-w-0 rounded-lg border border-border-main bg-background px-3 py-2.5 text-sm text-foreground";
const button = "inline-flex min-h-10 items-center justify-center rounded-lg border border-border-main px-3 py-2 text-sm font-medium transition-colors hover:bg-background disabled:opacity-40";
const primary = "inline-flex min-h-10 items-center justify-center rounded-lg bg-brand-green-dark px-4 py-2 text-sm font-medium text-white disabled:opacity-40";
const statusLabel = (s: string) => STATUSES.find(([v]) => v === s)?.[1] ?? (s || "Unknown");
const isBrochure = (r: Entry) => r.source === "brochure_enquiry";
const rowKey = (r: Row) => r.table + ":" + r.id;
const displayCity = (s?: string | null) => s === "Bengaluru" ? "Bangalore" : s || "—";
const requestType = (r: Row) => r.table === "site_visit_requests" ? "Site visit" : isBrochure(r) ? "Brochure enquiry" : "Property enquiry";
const closed = (r: Row) => ["booking_confirmed", "not_interested", "cancelled"].includes(r.status);

function channel(r: Entry): string {
  const source = [r.marketing_source, r.utm_source, r.source].filter(Boolean).join(" ").toLowerCase();
  const medium = (r.utm_medium ?? "").toLowerCase();
  const paid = /(^|[^a-z])(cpc|ppc|paid|paid_social|paid_search|ads|adwords|sem)([^a-z]|$)/.test(medium);
  if (/google[ _-]?(ads|adwords|paid)|paid[ _-]?google|adwords/.test(source) || (/google/.test(source) && paid)) return "Google Ads";
  if (/meta[ _-]?(ads|paid)|facebook[ _-]?(ads|paid)|instagram[ _-]?(ads|paid)|fb[ _-]?ads/.test(source) || (/(facebook|instagram|meta|\bfb\b|\big\b)/.test(source) && paid)) return "Meta Ads";
  if (/(facebook|instagram|\bmeta\b|\bfb\b|\big\b)/.test(source)) return "Meta / social (unverified)";
  if (/google/.test(source)) return "Google / search (unverified)";
  if (/whatsapp/.test(source)) return "WhatsApp";
  if (/manual|offline|phone|walk[ _-]?in|referral/.test(source)) return "Manual / offline";
  if (/website|direct|organic|property_enquiry|brochure_enquiry|site_visit|contact/.test(source)) return "Website / direct";
  return source ? "Other / unclassified" : "Unattributed";
}

function phoneLink(value?: string | null) {
  const raw = (value ?? "").trim();
  const digits = raw.replace(/\D/g, "");
  if (/^[+]\s*/.test(raw) && /^[1-9]\d{7,14}$/.test(digits)) return digits;
  if (/^00[1-9]\d{7,14}$/.test(digits)) return digits.slice(2);
  if (/^[6-9]\d{9}$/.test(digits)) return "91" + digits;
  if (/^91[6-9]\d{9}$/.test(digits)) return digits;
  return "";
}
function todayIST() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const part = (type: string) => parts.find(p => p.type === type)?.value ?? "";
  return part("year") + "-" + part("month") + "-" + part("day");
}
function received(value?: string | null) {
  return value ? new Date(value).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) : "—";
}
function errorText(e: unknown) {
  return e instanceof Error ? e.message : String((e as { message?: string })?.message ?? "Something went wrong. Try again.");
}
async function readAll(table: Table): Promise<Entry[]> {
  const rows: Entry[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase.from(table).select("*")
      .order("created_at", { ascending: false }).order("id", { ascending: false })
      .range(offset, offset + 499);
    if (error) throw error;
    rows.push(...((data ?? []) as Entry[]));
    if (!data || data.length < 500) return rows;
  }
}
function csvCell(value: unknown) {
  let text = String(value ?? "");
  // Protect against spreadsheet formula injection, including leading controls.
  if (/^[\s\u0000-\u001f]*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

export default function EnquiriesPage() {
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [enquiries, setEnquiries] = useState<Entry[]>([]);
  const [visits, setVisits] = useState<Entry[]>([]);
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  const [status, setStatus] = useState("");
  const [source, setSource] = useState("");
  const [campaign, setCampaign] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [page, setPage] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [editing, setEditing] = useState<Row | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const today = todayIST();

  function resetSelection() { setPage(0); setEditing(null); setExpanded(null); }
  function load() {
    setLoading(true); setAuthorized(false); setError(""); setNotice("");
    setEnquiries([]); setVisits([]); resetSelection(); setRefresh(n => n + 1);
  }
  useEffect(() => {
    let cancelled = false;
    async function fetchRequests() {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (cancelled) return;
        if (error || data.user?.id !== ADMIN_UID) throw new Error("Please sign in with the authorized admin account.");
        const [a, b] = await Promise.all([readAll("property_enquiries"), readAll("site_visit_requests")]);
        if (cancelled) return;
        setEnquiries(a); setVisits(b); setAuthorized(true);
      } catch (e) {
        if (!cancelled) setError(errorText(e));
      } finally { if (!cancelled) setLoading(false); }
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || (session && session.user.id !== ADMIN_UID)) {
        cancelled = true; setAuthorized(false); setEnquiries([]); setVisits([]); setEditing(null); setLoading(false);
        setError("Please sign in with the authorized admin account.");
      }
    });
    void fetchRequests();
    return () => { cancelled = true; subscription.unsubscribe(); };
  }, [refresh]);

  const allRows = useMemo<Row[]>(() => [
    ...enquiries.map(r => ({ ...r, table: "property_enquiries" as const })),
    ...visits.map(r => ({ ...r, table: "site_visit_requests" as const })),
  ].sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? "")), [enquiries, visits]);
  const brochureCount = enquiries.filter(isBrochure).length;
  const due = (r: Row) => !closed(r) && Boolean(r.follow_up_date && r.follow_up_date <= today);
  const cities = [...new Set(allRows.map(r => r.city).filter((v): v is string => Boolean(v)))].sort();
  const sources = [...new Set(allRows.map(channel))].sort();
  const campaigns = [...new Set(allRows.map(r => r.utm_campaign).filter((v): v is string => Boolean(v)))].sort();
  const statusOptions = [...new Set([...STATUSES.map(([v]) => v), ...allRows.map(r => r.status).filter(Boolean)])];
  const term = search.trim().toLowerCase();
  const rows = allRows.filter(r => {
    const tabMatches = tab === "all" ||
      (tab === "brochure_enquiry" ? r.table === "property_enquiries" && isBrochure(r) :
        r.table === tab && (tab !== "property_enquiries" || !isBrochure(r)));
    const text = [r.full_name, r.phone, r.email, r.property_name, r.builder_name,
      r.configuration, r.budget, r.city, r.utm_campaign, r.id].filter(Boolean).join(" ").toLowerCase();
    return tabMatches && (!city || r.city === city) && (!status || r.status === status) &&
      (!source || channel(r) === source) && (!campaign || r.utm_campaign === campaign) &&
      (!followUp || (followUp === "due" ? due(r) : !closed(r) && Boolean(r.follow_up_date && r.follow_up_date > today))) &&
      text.includes(term);
  });
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageIndex = Math.min(page, pageCount - 1);

  function clearFilters() {
    setTab("all"); setSearch(""); setCity(""); setStatus(""); setSource(""); setCampaign(""); setFollowUp(""); resetSelection();
  }

  async function save() {
    if (!authorized || !editing || saving) return;
    const record = editing;
    setSaving(true); setError(""); setNotice("");
    try {
      const { data, error } = await supabase.from(record.table).update({
        status: record.status,
        admin_notes: record.admin_notes?.trim() || null,
        follow_up_date: record.follow_up_date || null,
        updated_at: new Date().toISOString(),
      }).eq("id", record.id).select("*").single();
      if (error || !data) throw error ?? new Error("Update was not confirmed.");
      const setter = record.table === "property_enquiries" ? setEnquiries : setVisits;
      setter(prev => prev.map(r => r.id === record.id ? data as Entry : r));
      setEditing(null); setNotice("Lead updated successfully.");
    } catch (e) { setError(errorText(e)); }
    finally { setSaving(false); }
  }

  function exportCSV() {
    if (!authorized || !rows.length) return;
    const keys: (keyof Entry)[] = ["id", "full_name", "phone", "email", "property_name", "builder_name",
      "city", "configuration", "budget", "source", "marketing_source", "utm_source", "utm_medium",
      "utm_campaign", "status", "admin_notes", "follow_up_date", "visit_date", "visit_time", "message", "created_at"];
    const csv = [
      ["request_type", "channel", ...keys].map(csvCell).join(","),
      ...rows.map(r => [requestType(r), channel(r), ...keys.map(k => r[k])].map(csvCell).join(",")),
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = "RAON-leads-" + today + ".csv"; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const stats = [
    ["Total requests", allRows.length],
    ["New requests", allRows.filter(r => r.status === "new").length],
    ["Follow-ups due", allRows.filter(due).length],
    ["Visits scheduled", allRows.filter(r => r.status === "site_visit_scheduled").length],
    ["Visits completed", allRows.filter(r => r.status === "site_visit_completed").length],
    ["Bookings confirmed", allRows.filter(r => r.status === "booking_confirmed").length],
  ] as const;
  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "all", label: "All requests", count: allRows.length },
    { id: "property_enquiries", label: "Property enquiries", count: enquiries.length - brochureCount },
    { id: "brochure_enquiry", label: "Brochures", count: brochureCount },
    { id: "site_visit_requests", label: "Site visits", count: visits.length },
  ];

  return (
    <main className="mx-auto min-h-screen max-w-7xl space-y-5 px-4 py-6 text-foreground sm:px-8 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div><p className="text-xs font-semibold tracking-widest text-brand-green-dark">RAON ESTATE ADMIN</p>
          <h1 className="mt-2 font-serif text-3xl sm:text-4xl">Lead Management</h1>
          <p className="mt-1 text-sm text-muted">Property enquiries, customer follow-ups and site visits</p>
        </div>
        <Link href="/gupta" className={button}>Back to Admin</Link>
      </header>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-green-50 p-4 text-sm text-green-800">{notice}</p>}
      {loading ? <p role="status">Loading requests…</p> : !authorized ? (
        <div className="flex gap-3"><Link href="/gupta/login" className={primary}>Sign in</Link><button className={button} onClick={load}>Retry</button></div>
      ) : <>
        <section aria-label="Lead overview" className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
          {stats.map(([label, count]) => <div key={label} className="rounded-xl border border-border-main bg-card p-4">
            <p className="text-xs text-muted">{label}</p><p className="mt-2 text-2xl font-semibold tabular-nums">{count}</p>
          </div>)}
        </section>
        <section className="space-y-3 rounded-xl border border-border-main bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {tabs.map(t => <button key={t.id} disabled={saving} aria-pressed={tab === t.id}
                className={tab === t.id ? primary : button} onClick={() => { setTab(t.id); resetSelection(); }}>
                {t.label} ({t.count})
              </button>)}
            </div>
            <div className="flex flex-wrap gap-2"><button disabled={saving} className={button} onClick={load}>Refresh</button>
              <button disabled={!rows.length || saving} className={button} onClick={exportCSV}>Export CSV</button></div>
          </div>
          <fieldset disabled={saving} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-xs text-muted sm:col-span-2 lg:col-span-1">Search<input className={field} placeholder="Name, phone, property or reference" value={search} onChange={e => { setSearch(e.target.value); resetSelection(); }} /></label>
            <label className="text-xs text-muted">City<select className={field} value={city} onChange={e => { setCity(e.target.value); resetSelection(); }}><option value="">All cities</option>{cities.map(c => <option key={c} value={c}>{displayCity(c)}</option>)}</select></label>
            <label className="text-xs text-muted">Status<select className={field} value={status} onChange={e => { setStatus(e.target.value); resetSelection(); }}><option value="">All statuses</option>{statusOptions.map(v => <option key={v} value={v}>{statusLabel(v)}</option>)}</select></label>
            <label className="text-xs text-muted">Lead source<select className={field} value={source} onChange={e => { setSource(e.target.value); resetSelection(); }}><option value="">All sources</option>{sources.map(v => <option key={v} value={v}>{v}</option>)}</select></label>
            <label className="text-xs text-muted">Campaign<select className={field} value={campaign} onChange={e => { setCampaign(e.target.value); resetSelection(); }}><option value="">All campaigns</option>{campaigns.map(v => <option key={v} value={v}>{v}</option>)}</select></label>
            <label className="text-xs text-muted">Follow-up<select className={field} value={followUp} onChange={e => { setFollowUp(e.target.value); resetSelection(); }}><option value="">All dates</option><option value="due">Due today or overdue</option><option value="upcoming">Upcoming</option></select></label>
          </fieldset>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
            <span>{rows.length} matching requests · {allRows.length} total</span>
            <button disabled={saving} onClick={clearFilters} className="font-medium text-brand-green-dark underline">Clear filters</button>
          </div>
        </section>
        {!rows.length && <p className="rounded-xl border border-border-main bg-card p-8 text-center">No matching requests.</p>}
        {rows.slice(pageIndex * PAGE_SIZE, (pageIndex + 1) * PAGE_SIZE).map(r => {
          const key = rowKey(r), isOpen = expanded === key, isEditing = editing !== null && rowKey(editing) === key;
          const draft = isEditing ? editing : null;
          const phone = phoneLink(r.phone);
          const details = [
            ["Email", r.email], ["Builder", r.builder_name], ["Configuration", r.configuration],
            ["Budget", r.budget], ["Marketing source", r.marketing_source], ["Form source", r.source],
            ["UTM source", r.utm_source], ["UTM medium", r.utm_medium], ["Campaign", r.utm_campaign],
            ["Received (IST)", received(r.created_at)], ["Follow-up", r.follow_up_date],
            ["WhatsApp notification", r.whatsapp_status], ["Reference", r.id],
          ];
          if (r.table === "site_visit_requests") details.push(["Requested visit", [r.visit_date, r.visit_time].filter(Boolean).join(" ")]);
          return <article key={key} className="space-y-4 rounded-xl border border-border-main bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0"><h2 className="break-words text-lg font-semibold">{r.full_name || "Name not provided"}</h2>
                <p className="mt-1 break-words text-sm text-muted">{r.property_name || "Property not specified"} · {displayCity(r.city)}</p>
                <p className="mt-1 break-all text-sm">{r.phone || "No phone provided"}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-border-main px-3 py-1 text-xs">{channel(r)}</span>
                <span className="rounded-full bg-background px-3 py-1 text-xs font-medium">{statusLabel(r.status)}</span>
                {due(r) && <span className="rounded-full bg-amber-100 px-3 py-1 text-xs text-amber-900">Follow-up due</span>}
              </div>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
              <span>{requestType(r)}</span><span>{received(r.created_at)}</span>
              {r.utm_campaign && <span className="break-all">Campaign: {r.utm_campaign}</span>}
              {r.follow_up_date && <span>Follow-up: {r.follow_up_date}</span>}
            </div>
            <div className="flex flex-wrap gap-2">
              {phone && <><a href={"tel:+" + phone} className={primary}>Call</a>
                <a href={"https://wa.me/" + phone} target="_blank" rel="noopener noreferrer" className={button}>WhatsApp</a></>}
              {r.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email) && <a href={"mailto:" + encodeURIComponent(r.email)} className={button}>Email</a>}
              <button disabled={saving} className={button} aria-expanded={isOpen} onClick={() => { setExpanded(isOpen ? null : key); setEditing(null); }}>{isOpen ? "Hide details" : "View details"}</button>
              <button disabled={saving} className={button} onClick={() => { setExpanded(key); setEditing({ ...r }); setNotice(""); }}>Manage lead</button>
            </div>
            {isOpen && <div className="space-y-4 border-t border-border-main pt-4">
              <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                {details.map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-xs text-muted">{label}</dt><dd className="mt-1 break-words">{value || "—"}</dd></div>)}
              </dl>
              <div><p className="text-xs text-muted">Customer message</p><p className="mt-1 whitespace-pre-wrap break-words text-sm">{r.message || "—"}</p></div>
              <div><p className="text-xs text-muted">Internal notes</p><p className="mt-1 whitespace-pre-wrap break-words text-sm">{r.admin_notes || "No notes yet."}</p></div>
            </div>}
            {draft && <fieldset disabled={saving} className="space-y-3 rounded-lg border border-border-main bg-background p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-sm">Status<select className={field} value={draft.status} onChange={e => setEditing({ ...draft, status: e.target.value })}>{statusOptions.map(v => <option key={v} value={v}>{statusLabel(v)}</option>)}</select></label>
                <label className="block text-sm">Next follow-up<input className={field} type="date" value={draft.follow_up_date || ""} onChange={e => setEditing({ ...draft, follow_up_date: e.target.value })} /></label>
              </div>
              <label className="block text-sm">Internal notes<textarea className={field} rows={4} value={draft.admin_notes || ""} onChange={e => setEditing({ ...draft, admin_notes: e.target.value })} /></label>
              <div className="flex flex-wrap gap-2"><button className={primary} onClick={() => void save()}>{saving ? "Saving…" : "Save changes"}</button><button className={button} onClick={() => setEditing(null)}>Cancel</button></div>
            </fieldset>}
          </article>;
        })}
        <div className="flex items-center justify-between gap-3 text-sm">
          <button className={button} disabled={pageIndex === 0 || saving} onClick={() => { setEditing(null); setExpanded(null); setPage(pageIndex - 1); }}>Previous</button>
          <span>Page {pageIndex + 1} of {pageCount}</span>
          <button className={button} disabled={pageIndex + 1 >= pageCount || saving} onClick={() => { setEditing(null); setExpanded(null); setPage(pageIndex + 1); }}>Next</button>
        </div>
      </>}
    </main>
  );
}
