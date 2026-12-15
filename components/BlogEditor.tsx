"use client";

import { useRef, useState } from "react";
import BlogContent from "./BlogContent";
import { supabase } from "@/lib/supabase";

export default function BlogEditor({ value, onChange, disabled, onUploading }: { value: string; onChange: (value: string) => void; disabled: boolean; onUploading: (busy: boolean) => void }) {
  const area = useRef<HTMLTextAreaElement>(null);
  const [preview, setPreview] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  function insert(before: string, after = "", fallback = "Text") {
    const start = area.current?.selectionStart ?? value.length;
    const end = area.current?.selectionEnd ?? start;
    const selected = value.slice(start, end) || fallback;
    onChange(value.slice(0, start) + before + selected + after + value.slice(end));
    requestAnimationFrame(() => { area.current?.focus(); area.current?.setSelectionRange(start + before.length, start + before.length + selected.length); });
  }
  async function upload(file: File) {
    if (lock.current || disabled) return;
    const types: Record<string,string> = {"image/jpeg":"jpg", "image/png":"png", "image/webp":"webp"};
    if (!types[file.type] || !file.size || file.size > 6291456) { setError("Choose a JPEG, PNG or WebP image up to 6 MB."); return; }
    lock.current = true; setUploading(true); onUploading(true); setError("");
    try {
      const path = `${crypto.randomUUID()}.${types[file.type]}`;
      const { error } = await supabase.storage.from("blog-images").upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw new Error(error.message);
      const { data } = supabase.storage.from("blog-images").getPublicUrl(path);
      onChange(`${value}\n\n![Property image](${data.publicUrl})\n\n`);
    } catch (e) { setError(e instanceof Error ? e.message : "Upload failed."); }
    finally { lock.current = false; setUploading(false); onUploading(false); }
  }
  const tools = [ ["Bold", "**", "**", "Bold text"], ["Italic", "*", "*", "Italic text"], ["Strike", "~~", "~~", "Text"], ["Heading", "\n## ", "\n", "Heading"], ["Subheading", "\n### ", "\n", "Subheading"], ["Bullets", "\n- ", "\n", "List item"], ["Numbered", "\n1. ", "\n", "List item"], ["Quote", "\n> ", "\n", "Quote"], ["Link", "[", "](https://example.com)", "Link text"], ["Table", "\n", "\n", "| Feature | Details |\n| --- | --- |\n| Location | Goa |"] ];
  return <div className="space-y-3"><div className="flex flex-wrap items-center gap-2"><button type="button" onClick={() => setPreview(false)} aria-pressed={!preview} className="rounded-lg border px-4 py-2">Write</button><button type="button" onClick={() => setPreview(true)} aria-pressed={preview} className="rounded-lg border px-4 py-2">Preview</button></div>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {preview ? <div className="rounded-xl border p-4"><BlogContent content={value || "No content yet."}/></div> : <><div className="flex flex-wrap gap-2 rounded-lg bg-[#F7F4ED] p-2">{tools.map(([label,before,after,fallback]) => <button key={label} type="button" disabled={disabled || uploading} onMouseDown={e => e.preventDefault()} onClick={() => insert(before,after,fallback)} className="min-h-11 rounded-md border bg-white px-3 text-sm font-semibold">{label}</button>)}<label className="inline-flex min-h-11 cursor-pointer items-center rounded-md bg-[#087D23] px-3 text-sm font-semibold text-white">{uploading ? "Uploading…" : "Insert image"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={disabled || uploading} className="sr-only" onChange={e => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void upload(file); }}/></label></div><textarea ref={area} aria-label="Article content" rows={16} disabled={disabled || uploading} value={value} onChange={e => onChange(e.target.value)} className="w-full rounded-xl border border-[#E5DFD3] p-4 text-base leading-relaxed"/><p className="text-xs text-slate-600">Select text and choose a formatting tool. Edit link destinations and image descriptions in the text. Uploaded images are appended to the article.</p></>}
  </div>;
}
