"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const ADMIN_UID = "66a86d97-2e73-4e76-ad7c-2f9fe91eea99";
const formats: Record<string, string> = {"image/jpeg":"jpg", "image/png":"png", "image/webp":"webp", "video/mp4":"mp4", "video/webm":"webm"};
type Media = { city: string; type: "image" | "video"; url: string };
type Settings = {
  hero_heading: string; hero_description: string; hero_images: Media[];
  hero_slide_duration: number; hero_autoplay: boolean; hero_show_indicators: boolean;
  show_hyderabad: boolean; show_goa: boolean; show_bangalore: boolean;
};
const fields = "hero_heading,hero_description,hero_images,hero_slide_duration,hero_autoplay,hero_show_indicators,show_hyderabad,show_goa,show_bangalore";
const input = "w-full rounded-lg border border-border-main bg-background p-3 text-sm text-foreground";
const button = "rounded-lg border border-border-main px-3 py-2 text-sm hover:border-brand-green-dark disabled:opacity-40";
const panel = "space-y-4 rounded-xl border border-border-main bg-card p-5 sm:p-7";
function message(e: unknown) { return typeof e === "object" && e !== null && "message" in e ? String(e.message) : "Something went wrong."; }

export default function HeroManagement() {
  const router = useRouter();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [progress, setProgress] = useState("");
  const lock = useRef(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const {data:{user}, error} = await supabase.auth.getUser();
        if (error || !user) { router.replace("/admin/login"); return; }
        if (user.id !== ADMIN_UID) throw new Error("Admin access required.");
        const result = await supabase.from("homepage_settings").select(fields).eq("id",1).single();
        if (result.error) throw result.error;
        if (!cancelled) setSettings(result.data as unknown as Settings);
      } catch(e) { if (!cancelled) setError(message(e)); }
      finally { if (!cancelled) setLoading(false); }
    }
    void load(); return () => { cancelled = true; };
  }, [router]);
  useEffect(() => {
    if (!dirty && !busy) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty,busy]);
  function change<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings(s => s ? {...s,[key]:value} : s); setDirty(true); setSuccess("");
  }
  function move(i:number, delta:number) {
    if (!settings) return;
    const list = [...settings.hero_images]; const j = i+delta;
    if (j<0 || j>=list.length) return;
    [list[i],list[j]]=[list[j],list[i]]; change("hero_images",list);
  }
  async function upload(files: File[], replace?: number) {
    if (!settings || lock.current || !files.length) return;
    lock.current=true; setBusy(true); setError(""); setSuccess("");
    const added: Media[]=[]; const paths:string[]=[];
    try {
      for (const file of files) {
        if (!formats[file.type] || file.size>25*1024*1024 || !file.size) throw new Error(`${file.name}: choose a supported nonempty file up to 25 MB.`);
      }
      for (let i=0;i<files.length;i++) {
        const file=files[i]; setProgress(`Uploading ${i+1} of ${files.length}: ${file.name}`);
        const path=`hero/${crypto.randomUUID()}.${formats[file.type]}`;
        const {error}=await supabase.storage.from("homepage-media").upload(path,file,{contentType:file.type,upsert:false,cacheControl:"3600"});
        if(error) throw error;
        paths.push(path);
        const {data}=supabase.storage.from("homepage-media").getPublicUrl(path);
        added.push({city:replace===undefined?"":settings.hero_images[replace].city,type:file.type.startsWith("video/")?"video":"image",url:data.publicUrl});
      }
      const list=[...settings.hero_images];
      if(replace===undefined) list.push(...added); else list.splice(replace,1,...added);
      change("hero_images",list);
      setSuccess("Media uploaded. Save & Publish to apply changes.");
    } catch(e) {
      let cleanup="";
      if(paths.length) { try { const r=await supabase.storage.from("homepage-media").remove(paths); if(r.error) cleanup=" Some unused uploads may remain in Storage."; } catch { cleanup=" Some unused uploads may remain in Storage."; } }
      setError(message(e)+cleanup);
    } finally { lock.current=false; setBusy(false); setProgress(""); }
  }
  async function save(e: React.FormEvent) {
    e.preventDefault(); if(!settings || lock.current) return;
    if(!settings.hero_heading.trim() || !settings.hero_images.length) {setError("Enter a heading and keep at least one slide.");return;}
    if(!Number.isInteger(settings.hero_slide_duration)||settings.hero_slide_duration<2000||settings.hero_slide_duration>30000){setError("Choose a duration between 2 and 30 seconds.");return;}
    lock.current=true;setBusy(true);setError("");setSuccess("");setProgress("Saving hero settings...");
    try {
      const {error}=await supabase.from("homepage_settings").update({...settings,hero_heading:settings.hero_heading.trim(),updated_at:new Date().toISOString()}).eq("id",1).select("id").single();
      if(error) throw error;setDirty(false);setSuccess("Hero settings saved successfully.");
    } catch(e){setError(message(e));} finally{lock.current=false;setBusy(false);setProgress("");}
  }
  const toggles = [["hero_autoplay","Automatic slideshow"],["hero_show_indicators","Show slide indicators"],["show_hyderabad","Show Hyderabad button"],["show_goa","Show Goa button"],["show_bangalore","Show Bangalore button"]] as const;
  return <main className="mx-auto min-h-screen max-w-6xl space-y-6 px-4 py-10 text-foreground sm:px-8">
    <header className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-semibold tracking-widest text-brand-green-dark">RAON ESTATE ADMIN</p><h1 className="mt-2 font-serif text-4xl">Hero Management</h1><p className="mt-2 text-sm text-muted">Manage homepage content, images and videos.</p></div><Link href="/admin" onClick={e=>{if(busy || (dirty&&!window.confirm("Leave without publishing changes?")))e.preventDefault();}} className={button}>Back to Dashboard</Link></header>
    {error&&<p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
    {success&&<p role="status" className="rounded-lg bg-green-50 p-4 text-green-800">{success}</p>}
    {loading?<p role="status">Loading hero settings...</p>:!settings?<button className={button} onClick={()=>window.location.reload()}>Retry</button>:<form onSubmit={save} className="space-y-6">
      <fieldset disabled={busy} className="space-y-6 disabled:opacity-70">
        <section className={panel}><h2 className="font-serif text-2xl">Hero Content</h2><label className="block space-y-2"><span>Hero heading</span><input required className={input} value={settings.hero_heading} onChange={e=>change("hero_heading",e.target.value)}/></label><label className="block space-y-2"><span>Hero description</span><textarea rows={3} className={input} value={settings.hero_description} onChange={e=>change("hero_description",e.target.value)}/></label></section>
        <section className={panel}><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-serif text-2xl">Hero Media</h2><span className="text-sm text-muted">{settings.hero_images.length} slides</span></div><p className="text-sm text-muted">JPG, PNG, WebP, MP4 or WebM. Maximum 25 MB per file.</p>
          <div className="grid gap-4 sm:grid-cols-2">{settings.hero_images.map((media,i)=><article key={`${media.url}-${i}`} className="overflow-hidden rounded-xl border border-border-main"><div className="relative aspect-video bg-brand-navy">{media.type==="video"?<video src={media.url} controls muted playsInline preload="metadata" className="h-full w-full object-cover"/>:<Image src={media.url} alt={`Slide ${i+1}`} fill unoptimized sizes="(max-width: 639px) 100vw, 50vw" className="object-cover"/>}<span className="absolute left-2 top-2 rounded bg-black/70 px-2 py-1 text-xs text-white">{i+1} · {media.type}</span></div><div className="space-y-3 p-4"><label className="block text-sm">City / slide label<input className={input} value={media.city} onChange={e=>change("hero_images",settings.hero_images.map((m,j)=>j===i?{...m,city:e.target.value}:m))}/></label><div className="flex flex-wrap gap-2"><button type="button" className={button} disabled={i===0} onClick={()=>move(i,-1)}>↑ Move up</button><button type="button" className={button} disabled={i===settings.hero_images.length-1} onClick={()=>move(i,1)}>↓ Move down</button><label className={`${button} cursor-pointer`}>Replace<input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value="";void upload(files,i);}}/></label><button type="button" className={`${button} text-red-700`} disabled={settings.hero_images.length===1} onClick={()=>{if(window.confirm("Remove this slide from the homepage?"))change("hero_images",settings.hero_images.filter((_,j)=>j!==i));}}>Remove</button></div></div></article>)}</div>
          <div className="grid gap-3 sm:grid-cols-2">{[["Upload Images","image/jpeg,image/png,image/webp"],["Upload Videos","video/mp4,video/webm"]].map(([label,accept])=><label key={label} className="cursor-pointer rounded-xl border-2 border-dashed border-border-main p-8 text-center font-semibold text-brand-green-dark hover:border-brand-green-dark">+ {label}<input type="file" multiple accept={accept} className="sr-only" onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value="";void upload(files);}}/></label>)}</div>
        </section>
        <section className={panel}><h2 className="font-serif text-2xl">Slideshow Settings</h2><label className="block space-y-2"><span>Image duration (seconds)</span><input className={input} type="number" min={2} max={30} step={1} required value={settings.hero_slide_duration/1000} onChange={e=>change("hero_slide_duration",Number(e.target.value)*1000)}/></label>{toggles.map(([key,label])=><label key={key} className="flex items-center justify-between gap-4 border-b border-border-main py-3"><span>{label}</span><input type="checkbox" checked={settings[key]} onChange={e=>change(key,e.target.checked)} className="h-5 w-5 accent-[#087D23]"/></label>)}<p className="text-sm text-muted">Background videos will be muted. Playback and indicator settings take effect after the public hero component is connected.</p></section>
      </fieldset>
      {progress&&<p role="status" className="rounded-lg bg-background p-4">{progress}</p>}
      <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-main bg-card p-4 shadow-lg"><span className="text-sm text-muted">{dirty?"Unpublished changes":"No unsaved changes"}</span><button type="submit" disabled={busy||!dirty} className="rounded-lg bg-brand-green-dark px-6 py-3 font-semibold text-white disabled:opacity-50">{busy?"Please wait...":"Save & Publish Changes"}</button></div>
    </form>}
  </main>;
}
