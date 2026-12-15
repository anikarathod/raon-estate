"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import BlogEditor from "./BlogEditor";

const initial = { title: "", slug: "", excerpt: "", content: "", cover_image: "", images: [] as string[], city: "General", category: "Market Insights", author: "RAON ESTATE", tags: "", seo_title: "", seo_description: "", related_property_ids: [] as string[], is_featured: false, status: "draft", published_at: null as string | null };
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 150).replace(/-+$/, "");
const field = "min-h-12 w-full min-w-0 rounded-lg border border-[#E5DFD3] bg-white px-3 py-2 text-base";
const panel = "space-y-4 rounded-2xl border border-[#E5DFD3] bg-white p-4 sm:p-6";
function safeImage(s: string) { try { const u = new URL(s); return u.protocol === "https:" && !u.username && !u.password ? u.href : null; } catch { return null; } }
export default function BlogForm({ id }: { id?: string }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editorUploading, setEditorUploading] = useState(false);
  const [projects, setProjects] = useState<{id: string; title: string}[]>([]);
  const [projectSearch, setProjectSearch] = useState("");
  const lock = useRef(false);
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const { data: { user }, error } = await supabase.auth.getUser();
        if (error || user?.app_metadata?.raon_admin !== true) throw new Error("Admin access required.");
        if (id) {
          const { data, error } = await supabase.from("blogs").select("*").eq("id", id).single();
          if (error || !data) throw new Error(error?.message ?? "Article not found.");
          if (!cancelled) setForm({ ...initial, ...data, cover_image: data.cover_image ?? "", excerpt: data.excerpt ?? "", seo_title: data.seo_title ?? "", seo_description: data.seo_description ?? "", tags: (data.tags ?? []).join(", ") });
        }
        const rows: {id: string; title: string}[] = [];
        for (let offset = 0; ; offset += 500) {
          const { data, error } = await supabase.from("properties").select("id,title").eq("listing_type", "buy").order("id").range(offset, offset + 499);
          if (error) throw new Error(error.message);
          if (cancelled) return;
          rows.push(...(data ?? []).map(p => ({id: String(p.id), title: p.title})));
          if ((data ?? []).length < 500) break;
        }
        if (!cancelled) { setProjects(rows); setAuthorized(true); }
      } catch (e) { if (!cancelled) setError(e instanceof Error ? e.message : "Unable to load form."); }
      finally { if (!cancelled) setLoading(false); }
    }
    void load(); return () => { cancelled = true; };
  }, [id]);
  function change<K extends keyof typeof initial>(key: K, value: (typeof initial)[K]) { setForm(old => ({...old, [key]: value})); }
  async function upload(files: File[], cover: boolean) {
    if (!authorized || lock.current || editorUploading || !files.length) return;
    lock.current = true; setBusy(true); setError("");
    try {
      const types: Record<string,string> = {"image/jpeg":"jpg", "image/png":"png", "image/webp":"webp"};
      for (const file of files) if (!types[file.type] || file.size > 6291456 || !file.size) throw new Error("Choose JPEG, PNG or WebP images up to 6 MB each.");
      for (const file of files) {
        const path = `${crypto.randomUUID()}.${types[file.type]}`;
        const { error } = await supabase.storage.from("blog-images").upload(path, file, {contentType: file.type, upsert: false});
        if (error) throw new Error(error.message);
        const { data } = supabase.storage.from("blog-images").getPublicUrl(path);
        setForm(old => cover ? {...old, cover_image: data.publicUrl} : {...old, images: [...old.images, data.publicUrl]});
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Upload failed."); }
    finally { lock.current = false; setBusy(false); }
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!authorized || lock.current || editorUploading) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const status = submitter?.value === "published" ? "published" : "draft";
    if (form.title.trim().length < 3 || !slugify(form.slug)) { setError("Enter a title and valid URL slug."); return; }
    if (status === "published" && !form.content.trim()) { setError("Add article content before publishing."); return; }
    lock.current = true; setBusy(true); setError("");
    try {
      const payload = { title: form.title.trim(), slug: slugify(form.slug), excerpt: form.excerpt.trim(), content: form.content, cover_image: form.cover_image || null, images: form.images, city: form.city, category: form.category.trim(), author: form.author.trim() || "RAON ESTATE", tags: [...new Set(form.tags.split(",").map(t => t.trim()).filter(Boolean))], seo_title: form.seo_title.trim(), seo_description: form.seo_description.trim(), related_property_ids: form.related_property_ids, is_featured: form.is_featured, status, published_at: status === "published" ? form.published_at || new Date().toISOString() : null };
      const query = id ? supabase.from("blogs").update(payload).eq("id", id) : supabase.from("blogs").insert(payload);
      const { data, error } = await query.select("id").single();
      if (error || !data) throw new Error(error?.code === "23505" ? "This URL slug already exists. Choose another." : error?.message ?? "Save failed.");
      router.push("/gupta/blog"); router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Save failed."); }
    finally { lock.current = false; setBusy(false); }
  }
  const cover = safeImage(form.cover_image);
  return <main className="min-h-dvh bg-[#F7F4ED] px-4 py-8 text-[#1D1945] sm:px-8"><div className="mx-auto max-w-5xl space-y-5">
    <Link href="/gupta/blog" className="inline-flex min-h-11 items-center font-semibold text-[#087D23]">← Blog Management</Link>
    <h1 className="font-serif text-3xl sm:text-4xl">{id ? "Edit Article" : "Create Article"}</h1>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-800">{error}</p>}
    {loading ? <p role="status">Loading…</p> : !authorized ? <p>Unable to open article editor. Check your admin access and reload.</p> : <form onSubmit={save} className="space-y-5"><fieldset disabled={busy || editorUploading} className="min-w-0 space-y-5 disabled:opacity-70">
      <section className={panel}><h2 className="font-serif text-xl">Article Details</h2>
        <label className="block">Title<input required maxLength={180} className={field} value={form.title} onChange={e => setForm(old => ({...old, title:e.target.value, slug: !id && (!old.slug || old.slug === slugify(old.title)) ? slugify(e.target.value) : old.slug}))}/></label>
        <label className="block">URL slug<input required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={150} className={field} value={form.slug} onChange={e => change("slug", e.target.value)}/></label><p className="break-all text-xs text-slate-600">/blog/{form.slug}</p>
        <div className="grid gap-4 sm:grid-cols-2"><label>City<select className={field} value={form.city} onChange={e => change("city",e.target.value)}>{["General","Hyderabad","Goa","Bengaluru"].map(c => <option key={c} value={c}>{c === "Bengaluru" ? "Bangalore" : c}</option>)}</select></label><label>Category<input required maxLength={80} className={field} value={form.category} onChange={e => change("category",e.target.value)}/></label><label>Author<input className={field} maxLength={100} value={form.author} onChange={e => change("author",e.target.value)}/></label><label>Tags (comma separated)<input className={field} maxLength={500} value={form.tags} onChange={e => change("tags",e.target.value)}/></label></div>
        <label className="block">Summary<textarea className={field} rows={3} maxLength={500} value={form.excerpt} onChange={e => change("excerpt",e.target.value)}/></label>
      </section>
      <section className={panel}><h2 className="font-serif text-xl">Cover Image & Gallery</h2><p className="text-sm text-slate-600">JPEG, PNG or WebP. Maximum 6 MB per image.</p>
        {cover && <div className="relative aspect-video max-w-xl overflow-hidden rounded-lg"><Image src={cover} alt="Cover preview" fill unoptimized sizes="(max-width:640px) 100vw, 576px" className="object-contain"/></div>}
        <label className="block">Upload cover<input type="file" accept="image/jpeg,image/png,image/webp" className="block w-full text-sm" onChange={e => { const files = Array.from(e.target.files ?? []); e.target.value = ""; void upload(files.slice(0,1),true); }}/></label>
        {form.cover_image && <button type="button" className="text-sm text-red-700 underline" onClick={() => change("cover_image", "")}>Remove cover</button>}
        <label className="block">Upload gallery images<input multiple type="file" accept="image/jpeg,image/png,image/webp" className="block w-full text-sm" onChange={e => { const files = Array.from(e.target.files ?? []); e.target.value = ""; void upload(files,false); }}/></label>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{form.images.map((url,i) => <div key={`${url}-${i}`} className="min-w-0">{safeImage(url) && <div className="relative aspect-square overflow-hidden rounded-lg"><Image src={url} alt={`Gallery image ${i+1}`} fill unoptimized sizes="200px" className="object-contain"/></div>}<button type="button" className="min-h-11 text-sm text-red-700" onClick={() => change("images",form.images.filter((_,j) => j!==i))}>Remove</button></div>)}</div>
      </section>
      <section className={panel}><h2 className="font-serif text-xl">Article Content</h2><BlogEditor value={form.content} onChange={value => change("content", value)} disabled={busy || editorUploading} onUploading={setEditorUploading}/></section>
      <section className={panel}><h2 className="font-serif text-xl">Related Properties</h2><input aria-label="Search properties" placeholder="Search properties" className={field} value={projectSearch} onChange={e => setProjectSearch(e.target.value)}/><p className="text-sm">{form.related_property_ids.length} selected</p><div className="max-h-64 space-y-2 overflow-y-auto">{projects.filter(p => p.title.toLowerCase().includes(projectSearch.toLowerCase())).map(p => <label key={p.id} className="flex min-h-11 items-center gap-3"><input type="checkbox" className="h-5 w-5 shrink-0" checked={form.related_property_ids.includes(p.id)} onChange={e => change("related_property_ids",e.target.checked ? [...form.related_property_ids,p.id] : form.related_property_ids.filter(x => x!==p.id))}/>{p.title}</label>)}</div></section>
      <section className={panel}><h2 className="font-serif text-xl">SEO Settings</h2><label className="block">SEO title<input className={field} maxLength={70} value={form.seo_title} onChange={e => change("seo_title",e.target.value)}/></label><label className="block">Meta description<textarea className={field} rows={3} maxLength={170} value={form.seo_description} onChange={e => change("seo_description",e.target.value)}/></label><label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="h-5 w-5" checked={form.is_featured} onChange={e => change("is_featured",e.target.checked)}/>Featured article</label></section>
      <div className="flex flex-wrap gap-3"><button type="submit" value="draft" className="min-h-12 flex-1 rounded-lg border border-[#1D1945] px-5 font-semibold">Save as Draft</button><button type="submit" value="published" className="min-h-12 flex-1 rounded-lg bg-[#087D23] px-5 font-semibold text-white">{id && form.status === "published" ? "Update Published Article" : "Publish Article"}</button></div>
      {busy && <p role="status">Working… Please wait.</p>}
    </fieldset></form>}
  </div></main>;
}
