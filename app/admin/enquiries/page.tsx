"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const ADMIN_UID = "66a86d97-2e73-4e76-ad7c-2f9fe91eea99";
const statuses = [["new","New"],["contacted","Contacted"],["follow_up_required","Follow-up Required"],["site_visit_scheduled","Site Visit Scheduled"],["site_visit_completed","Site Visit Completed"],["booking_confirmed","Booking Confirmed"],["not_interested","Not Interested"],["cancelled","Cancelled"]];
type Table = "property_enquiries" | "site_visit_requests";
type Tab = Table | "all" | "brochure_enquiry";
type Entry = { id: string; source?: string; builder_name?: string; full_name: string; phone: string; email?: string; property_name?: string; city?: string; configuration?: string; budget?: string; visit_date?: string; visit_time?: string; message?: string; created_at?: string; status: string; admin_notes?: string; follow_up_date?: string };
const field = "w-full rounded-lg border border-border-main bg-background p-3 text-foreground";
const btn = "rounded-lg bg-brand-green-dark px-4 py-2 font-medium text-white disabled:opacity-50";
const statusLabel = (s: string) => statuses.find(([v]) => v === s)?.[1] ?? s;

 async function readAll(table: Table): Promise<Entry[]> {
  const rows: Entry[] = [];
  for(let offset=0;;offset+=500){
   const {data,error} = await supabase.from(table).select("*").order("created_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+499);
   if(error) throw error;
   rows.push(...(data ?? []) as Entry[]);
   if(!data || data.length<500) return rows;
  }
 }

export default function EnquiriesPage() {
 const [authorized,setAuthorized] = useState(false);
 const [loading,setLoading] = useState(true);
 const [error,setError] = useState("");
 const [notice,setNotice] = useState("");
 const [enquiries,setEnquiries] = useState<Entry[]>([]);
 const [visits,setVisits] = useState<Entry[]>([]);
 const [tab,setTab] = useState<Tab>("all");
 const [search,setSearch] = useState("");
 const [city,setCity] = useState("");
 const [status,setStatus] = useState("");
 const [editing,setEditing] = useState<(Entry & {table: Table})|null>(null);
 const [saving,setSaving] = useState(false);
 const [page,setPage] = useState(0);
 const [refresh,setRefresh] = useState(0);
 function resetSelection(){setPage(0);setEditing(null);}
 function load(){
  setLoading(true);setError("");setNotice("");setAuthorized(false);resetSelection();setEnquiries([]);setVisits([]);
  setRefresh(n=>n+1);
 }
 useEffect(()=>{
  let cancelled=false;
  async function fetchRequests(){
   try {
    const {data,error}=await supabase.auth.getUser();
    if(cancelled)return;
    if(error || data.user?.id !== ADMIN_UID) throw new Error("Please sign in with the authorized admin account.");
    const [a,b]=await Promise.all([readAll("property_enquiries"),readAll("site_visit_requests")]);
    if(cancelled)return;
    setEnquiries(a);setVisits(b);setAuthorized(true);
   } catch(e){if(!cancelled)setError(e instanceof Error?e.message:String((e as {message?:string})?.message ?? "Unable to load requests."));}
   finally{if(!cancelled)setLoading(false);}
  }
  void fetchRequests();
  return ()=>{cancelled=true;};
 },[refresh]);
 const isBrochure = (r: Entry) => r.source === "brochure_enquiry";
 const brochureEnquiries = enquiries.filter(isBrochure);
 const propertyEnquiries = enquiries.filter(r => !isBrochure(r));
 const allRows = [...enquiries.map(r => ({...r, table: "property_enquiries" as const})), ...visits.map(r => ({...r, table: "site_visit_requests" as const}))].sort((a,b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));
 const rows=allRows.filter(r => tab === "all" || (tab === "brochure_enquiry" ? r.table === "property_enquiries" && isBrochure(r) : r.table === tab && (tab !== "property_enquiries" || !isBrochure(r)))).filter(r=>(!city||r.city===city)&&(!status||r.status===status)&&[r.full_name,r.phone,r.email,r.property_name,r.builder_name,r.configuration].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
 const pageIndex=Math.min(page,Math.max(0,Math.ceil(rows.length/20)-1));
 async function save(){
  if(!editing||saving)return;
  setSaving(true);setError("");setNotice("");
  try{
   const {data,error}=await supabase.from(editing.table).update({status:editing.status,admin_notes:editing.admin_notes?.trim()||null,follow_up_date:editing.follow_up_date||null,updated_at:new Date().toISOString()}).eq("id",editing.id).select("*").single();
   if(error)throw error;
   const setter=editing.table==="property_enquiries"?setEnquiries:setVisits;
   setter(prev=>prev.map(r=>r.id===editing.id?data as Entry:r));setEditing(null);setNotice("Request updated successfully.");
  }catch(e){setError(String((e as {message?:string})?.message??"Unable to save."));}finally{setSaving(false);}
 }
 function exportCSV(){
  const keys: (keyof Entry)[]=["source","full_name","phone","email","property_name","builder_name","city","configuration","budget","visit_date","visit_time","message","status","admin_notes","follow_up_date","created_at"];
  const cell=(v:unknown)=>{let s=String(v??"");if(/^[\s]*[=+\-@\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
  const csv=[keys.join(","),...rows.map(r=>keys.map(k=>cell(k === "source" ? (r.table === "site_visit_requests" ? "site_visit" : r.source || "property_enquiry") : r[k])).join(","))].join("\r\n");
  const url=URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=tab+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <main className="mx-auto min-h-screen max-w-7xl space-y-6 px-4 py-12 sm:px-8">
 <header className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-semibold tracking-widest text-brand-green-dark">RAON ESTATE ADMIN</p><h1 className="mt-2 font-serif text-3xl">Enquiries &amp; Site Visits</h1></div><Link href="/admin" className="rounded-lg border border-border-main px-4 py-2">Back to Admin</Link></header>
 {error&&<p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}{notice&&<p role="status" className="rounded-lg bg-green-50 p-4 text-green-800">{notice}</p>}
 {loading?<p>Loading requests...</p>:!authorized?<button className={btn} onClick={()=>void load()}>Retry</button>:<>
 <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[["Total requests",enquiries.length+visits.length],["Property enquiries",propertyEnquiries.length],["Brochure enquiries",brochureEnquiries.length],["Site visit requests",visits.length],["New enquiries",enquiries.filter(r=>r.status==="new").length],["Completed visits",visits.filter(r=>r.status==="site_visit_completed").length]].map(([label,count])=><div key={label} className="rounded-xl border border-border-main bg-card p-5"><p className="text-sm text-muted">{label}</p><p className="mt-2 text-3xl font-semibold">{count}</p></div>)}</div>
 <div className="flex flex-wrap gap-3">{(["all","property_enquiries","site_visit_requests","brochure_enquiry"] as Tab[]).map(t=><button disabled={saving} key={t} aria-pressed={tab===t} onClick={()=>{setTab(t);resetSelection();}} className={tab===t?btn:"rounded-lg border border-border-main px-4 py-2"}>{t==="all"?"All Enquiries":t==="brochure_enquiry"?"Brochure Enquiries":t==="property_enquiries"?"Property Enquiries":"Site Visit Requests"}</button>)}<button disabled={saving} onClick={()=>void load()} className="rounded-lg border border-border-main px-4 py-2">Refresh</button><button onClick={exportCSV} disabled={!rows.length} className="rounded-lg border border-border-main px-4 py-2 disabled:opacity-50">Export filtered CSV</button></div>
 <fieldset disabled={saving} className="grid gap-3 md:grid-cols-3"><input aria-label="Search customers" className={field} placeholder="Search name, phone, property..." value={search} onChange={e=>{setSearch(e.target.value);resetSelection();}}/><select aria-label="City" className={field} value={city} onChange={e=>{setCity(e.target.value);resetSelection();}}><option value="">All cities</option>{["Hyderabad","Goa","Bengaluru"].map(c=><option key={c} value={c}>{c==="Bengaluru"?"Bangalore":c}</option>)}</select><select aria-label="Status" className={field} value={status} onChange={e=>{setStatus(e.target.value);resetSelection();}}><option value="">All statuses</option>{statuses.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></fieldset>
 <p className="text-sm text-muted">{rows.length} matching requests</p>
 {!rows.length&&<p className="rounded-xl border border-border-main p-8 text-center">No matching requests.</p>}
 {rows.slice(pageIndex*20,pageIndex*20+20).map(r=>{const phone=(r.phone??"").replace(/\D/g,"");const valid=/^[6-9]\d{9}$/.test(phone)||/^91[6-9]\d{9}$/.test(phone);const number=phone.length===10?"91"+phone:phone;return <article key={`${r.table}:${r.id}`} className="space-y-4 rounded-xl border border-border-main bg-card p-5"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="text-xl font-semibold">{r.full_name}</h2><p className="text-sm text-muted">{r.property_name||"Property not specified"} · {r.city==="Bengaluru"?"Bangalore":r.city||"City not specified"}</p><p className="mt-2 text-xs font-semibold text-brand-green-dark">{r.table === "site_visit_requests" ? "Site Visit Request" : isBrochure(r) ? "Brochure Enquiry" : "Property Enquiry"}</p></div><span className="h-fit rounded-full bg-background px-3 py-1 text-sm">{statusLabel(r.status)}</span></div><div className="grid gap-2 text-sm sm:grid-cols-2"><p>Phone: {r.phone}</p><p>Email: {r.email||"—"}</p>{r.table==="property_enquiries"?<><p>Builder: {r.builder_name||"—"}</p><p>Configuration: {r.configuration||"—"}</p><p>Budget: {r.budget||"—"}</p><p>Message: {r.message||"—"}</p></>:<><p>Requested visit: {r.visit_date||"—"} {r.visit_time}</p><p>Message: {r.message||"—"}</p></>}<p>Received (IST): {r.created_at?new Date(r.created_at).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"}):"—"}</p><p>Follow-up: {r.follow_up_date||"—"}</p></div>{r.admin_notes&&<p className="whitespace-pre-wrap break-words text-sm">Notes: {r.admin_notes}</p>}
 <div className="flex flex-wrap gap-3">{valid&&<><a className={btn} href={`tel:+${number}`}>Call</a><a className="rounded-lg border border-border-main px-4 py-2" href={`https://wa.me/${number}`} target="_blank" rel="noopener noreferrer">WhatsApp</a></>}{r.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email) && <a className="rounded-lg border border-border-main px-4 py-2" href={`mailto:${encodeURIComponent(r.email)}`}>Email</a>}<button disabled={saving} className="rounded-lg border border-border-main px-4 py-2" onClick={()=>setEditing({...r})}>Manage request</button></div>
 {editing?.id===r.id&&editing.table===r.table&&<fieldset disabled={saving} className="space-y-3 rounded-lg border border-border-main bg-background p-4"><label className="block">Status<select className={field} value={editing.status} onChange={e=>setEditing({...editing,status:e.target.value})}>{statuses.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label className="block">Follow-up date<input type="date" className={field} value={editing.follow_up_date||""} onChange={e=>setEditing({...editing,follow_up_date:e.target.value})}/></label><label className="block">Internal notes<textarea rows={4} className={field} value={editing.admin_notes||""} onChange={e=>setEditing({...editing,admin_notes:e.target.value})}/></label><div className="flex gap-3"><button className={btn} onClick={()=>void save()}>{saving?"Saving...":"Save changes"}</button><button onClick={()=>setEditing(null)}>Cancel</button></div></fieldset>}</article>})}
 <div className="flex items-center justify-between"><button disabled={pageIndex===0||saving} className="rounded border px-4 py-2 disabled:opacity-40" onClick={()=>{setEditing(null);setPage(pageIndex-1);}}>Previous</button><span>Page {pageIndex+1} of {Math.max(1,Math.ceil(rows.length/20))}</span><button disabled={(pageIndex+1)*20>=rows.length||saving} className="rounded border px-4 py-2 disabled:opacity-40" onClick={()=>{setEditing(null);setPage(pageIndex+1);}}>Next</button></div>
 </>}
 </main>;
}
