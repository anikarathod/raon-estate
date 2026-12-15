"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

const ADMIN = "66a86d97-2e73-4e76-ad7c-2f9fe91eea99";
const sections = [
  ["show_builders", "Explore Builders"], ["show_trending", "Trending Properties"],
  ["show_featured", "Featured Properties"], ["show_why_choose_us", "Why Choose Us"],
  ["show_about", "About RAON ESTATE"], ["show_brand_quote", "Brand Quote"],
] as const;
type Section = typeof sections[number][0];
type Banner = { id: string; image: string; title: string; href: string; active: boolean };
type Settings = Record<Section, boolean> & {
  announcement_text: string; announcement_active: boolean; promotional_banners: Banner[];
  about_heading: string; about_description: string; about_image: string;
  quote_heading: string; quote_description: string; quote_background: string;
};
const fields = "show_builders,show_trending,show_featured,show_why_choose_us,show_about,show_brand_quote,announcement_text,announcement_active,promotional_banners,about_heading,about_description,about_image,quote_heading,quote_description,quote_background";
const input = "w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-[#1D1945]";
const button = "rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium disabled:opacity-40";
const panel = "space-y-5 rounded-2xl border border-slate-200 bg-white p-6";
function safeUrl(value: string) { return !value || (/^\/(?![\/\\])/.test(value) && !value.includes("\\")) || /^https:\/\/[^\s]+$/i.test(value); }
function message(e: unknown) { return e && typeof e === "object" && "message" in e ? String(e.message) : "Something went wrong."; }
export default function HomepageManagement() {
  const [data, setData] = useState<Settings | null>(null);
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const lock = useRef(false);
  const dirty = data !== null && JSON.stringify(data) !== saved;
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const { data: auth, error: authError } = await supabase.auth.getUser();
        if (authError || auth.user?.id !== ADMIN) throw new Error("Please sign in with your admin account.");
        const { data: row, error } = await supabase.from("homepage_settings").select(fields).eq("id", 1).single();
        if (error) throw error;
        const next = row as unknown as Settings;
        if (!Array.isArray(next.promotional_banners)) throw new Error("Invalid banner data in database.");
        if (next.promotional_banners.some(b => !b || typeof b.id !== "string" || typeof b.image !== "string" || typeof b.title !== "string" || typeof b.href !== "string" || typeof b.active !== "boolean")) throw new Error("Existing banners use a different format. Check the database before editing.");
        for (const key of ["announcement_text","about_heading","about_description","about_image","quote_heading","quote_description","quote_background"] as const) next[key] = next[key] ?? "";
        if (!cancelled) { setData(next); setSaved(JSON.stringify(next)); }
      } catch (e) { if (!cancelled) setError(message(e)); }
      finally { if (!cancelled) setLoading(false); }
    }
    void load(); return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    if (!dirty && !busy) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, busy]);
  function patch<K extends keyof Settings>(key: K, value: Settings[K]) { setData(old => old ? {...old, [key]: value} : old); setSuccess(""); }
  function editBanner(id: string, value: Partial<Banner>) { setData(old => old ? {...old, promotional_banners: old.promotional_banners.map(b => b.id === id ? {...b, ...value} : b)} : old); setSuccess(""); }
  function move(index: number, delta: number) {
    if (!data) return; const list = [...data.promotional_banners]; const target = index + delta;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]]; patch("promotional_banners", list);
  }
  async function upload(file: File, apply: (url: string) => void) {
    if (lock.current) return;
    if (! ["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 6 * 1024 * 1024) { setError("Choose a JPEG, PNG or WebP image up to 6 MB."); return; }
    lock.current = true; setBusy(true); setError(""); setSuccess("");
    try {
      const ext = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1];
      const path = `content/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("homepage-media").upload(path, file, {contentType: file.type, upsert: false});
      if (error) throw error;
      apply(supabase.storage.from("homepage-media").getPublicUrl(path).data.publicUrl);
    } catch (e) { setError(message(e)); } finally { lock.current = false; setBusy(false); }
  }
  async function save() {
    if (!data || lock.current) return;
    setError(""); setSuccess("");
    if (data.announcement_active && !data.announcement_text.trim()) { setError("Enter announcement text before enabling it."); return; }
    if (![data.about_image,data.quote_background,...data.promotional_banners.flatMap(b => [b.image,b.href])].every(safeUrl) || data.promotional_banners.some(b => b.active && !b.image)) { setError("Check banner images and links. Use HTTPS or local paths."); return; }
    lock.current = true; setBusy(true);
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || auth.user?.id !== ADMIN) throw new Error("Admin session expired. Sign in again.");
      const { error } = await supabase.from("homepage_settings").update({...data, updated_at: new Date().toISOString()}).eq("id", 1).select("id").single();
      if (error) throw error;
      setSaved(JSON.stringify(data)); setSuccess("Homepage settings saved successfully.");
    } catch (e) { setError(message(e)); } finally { lock.current = false; setBusy(false); }
  }
  function imageEditor(label: string, value: string, apply: (url: string) => void) {
    return <div className="space-y-3"><label className="block text-sm font-semibold">{label}<input className={input} value={value} onChange={e => apply(e.target.value)} placeholder="Image URL or /local-image.webp" /></label>
      {value && safeUrl(value) && <div className="relative h-56 w-full overflow-hidden rounded-lg bg-slate-100"><Image src={value} alt={label} fill unoptimized sizes="(max-width: 640px) 100vw, 1000px" className="object-contain" /></div>}
      <input aria-label={`Upload ${label}`} type="file" accept="image/jpeg,image/png,image/webp" onChange={e => {const file = e.target.files?.[0]; e.target.value = ""; if (file) void upload(file, apply);}} />
      <button type="button" className={button} onClick={() => apply("")}>Remove image</button></div>;
  }
  return <main className="mx-auto max-w-6xl space-y-6 px-5 py-12 text-[#1D1945]">
    <header className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold tracking-widest text-[#087D23]">RAON ESTATE ADMIN</p><h1 className="mt-2 font-serif text-4xl">Homepage Management</h1><p className="mt-2 text-sm text-slate-600">Manage homepage content independently of Hero Management.</p></div><Link href="/gupta" className={button} onClick={e => {if ((dirty || busy) && !window.confirm("Leave with unsaved changes or an upload in progress?")) e.preventDefault();}}>Back to Admin</Link></header>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
    {success && <p role="status" className="rounded-lg bg-green-50 p-4 text-green-800">{success}</p>}
    {loading && <p>Loading settings...</p>}
    {!loading && !data && <button className={button} onClick={() => window.location.reload()}>Retry</button>}
    {data && <fieldset disabled={busy} className="min-w-0 space-y-6">
      <section className={panel}><h2 className="font-serif text-2xl">Announcement Bar</h2><label className="flex gap-3"><input type="checkbox" checked={data.announcement_active} onChange={e => patch("announcement_active", e.target.checked)} />Show announcement</label><textarea aria-label="Announcement text" className={input} rows={3} value={data.announcement_text} onChange={e => patch("announcement_text", e.target.value)} /></section>
      <section className={panel}><div className="flex flex-wrap justify-between gap-3"><h2 className="font-serif text-2xl">Promotional Banners</h2><button type="button" className={button} onClick={() => patch("promotional_banners", [...data.promotional_banners,{id:crypto.randomUUID(),image:"",title:"",href:"",active:false}])}>+ Add Banner</button></div>
      {data.promotional_banners.map((b,i) => <article key={b.id} className="space-y-4 rounded-xl border p-4"><div className="flex flex-wrap items-center gap-2"><strong className="mr-auto">Banner {i+1}</strong><button type="button" className={button} disabled={i===0} onClick={() => move(i,-1)}>Move up</button><button type="button" className={button} disabled={i===data.promotional_banners.length-1} onClick={() => move(i,1)}>Move down</button><button type="button" className={button} onClick={() => patch("promotional_banners",data.promotional_banners.filter(x => x.id!==b.id))}>Remove</button></div>
      {imageEditor("Banner image",b.image,url => editBanner(b.id,{image:url}))}<label className="block text-sm">Banner title / alternative text<input className={input} value={b.title} onChange={e => editBanner(b.id,{title:e.target.value})} /></label><label className="block text-sm">Destination link (optional)<input className={input} value={b.href} onChange={e => editBanner(b.id,{href:e.target.value})} placeholder="/properties" /></label><label className="flex gap-2"><input type="checkbox" checked={b.active} onChange={e => editBanner(b.id,{active:e.target.checked})} />Active</label></article>)}
      {!data.promotional_banners.length && <p className="text-sm text-slate-500">No banners added.</p>}</section>
      <section className={panel}><h2 className="font-serif text-2xl">Section Visibility</h2>{sections.map(([key,label]) => <label key={key} className="flex items-center justify-between border-b border-slate-100 py-3">{label}<input type="checkbox" className="h-5 w-5 accent-[#087D23]" checked={data[key]} onChange={e => patch(key,e.target.checked)} /></label>)}</section>
      <section className={panel}><h2 className="font-serif text-2xl">About RAON ESTATE</h2><label className="block text-sm">Heading<input className={input} value={data.about_heading} onChange={e => patch("about_heading",e.target.value)} /></label><label className="block text-sm">Description<textarea className={input} rows={6} value={data.about_description} onChange={e => patch("about_description",e.target.value)} /></label>{imageEditor("About image",data.about_image,url => patch("about_image",url))}</section>
      <section className={panel}><h2 className="font-serif text-2xl">Brand Quote</h2><label className="block text-sm">Quote heading<input className={input} value={data.quote_heading} onChange={e => patch("quote_heading",e.target.value)} /></label><label className="block text-sm">Quote description<textarea className={input} rows={4} value={data.quote_description} onChange={e => patch("quote_description",e.target.value)} /></label>{imageEditor("Quote background",data.quote_background,url => patch("quote_background",url))}</section>
      <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4 shadow-lg"><span className="text-sm">{busy ? "Working..." : dirty ? "Unsaved changes" : "All changes saved"}</span><button type="button" disabled={!dirty || busy} onClick={() => void save()} className="rounded-lg bg-[#087D23] px-6 py-3 font-semibold text-white disabled:opacity-50">Save &amp; Publish</button></div>
    </fieldset>}
  </main>;
}
