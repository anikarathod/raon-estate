"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Blog = {
  id: string;
  title: string;
  slug: string;
  city: string;
  category: string;
  author: string;
  cover_image: string | null;
  status: "draft" | "published";
  is_featured: boolean;
  published_at: string | null;
  updated_at: string;
};

const columns =
  "id,title,slug,city,category,author,cover_image,status,is_featured,published_at,updated_at";

const cities = ["Hyderabad", "Goa", "Bengaluru", "General"];
const cityLabel = (city: string) =>
  city === "Bengaluru" ? "Bangalore" : city;

function safeImage(value: string | null) {
  try {
    const url = new URL(value ?? "");
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

// Supabase query errors may be plain objects rather than Error instances.
function errorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null) {
    if ("message" in error && typeof error.message === "string" && error.message.trim()) {
      const code = "code" in error && typeof error.code === "string"
        ? error.code
        : "";
      return code ? `${error.message} (Code: ${code})` : error.message;
    }
  }
  return fallback;
}

const button =
  "inline-flex min-h-11 items-center justify-center rounded-lg border border-[#E5DFD3] bg-white px-3 py-2 text-sm font-medium disabled:opacity-50";

export default function BlogManagement() {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const { data: { user }, error: authError } =
          await supabase.auth.getUser();

        if (cancelled) return;

        // Preserve existing administrator authorization check.
        if (authError || user?.app_metadata?.raon_admin !== true) {
          throw new Error("Admin access required. Please sign in again.");
        }

        const rows: Blog[] = [];

        for (let offset = 0; ; offset += 500) {
          const { data, error: queryError } = await supabase
            .from("blogs")
            .select(columns)
            .order("updated_at", { ascending: false })
            .order("id")
            .range(offset, offset + 499);

          if (cancelled) return;

          if (queryError) {
            // Keep the actual database error instead of hiding it.
            console.error(
              "Blog loading error:",
              queryError.code,
              queryError.message
            );
            throw new Error(errorMessage(queryError, "Unable to load articles."));
          }

          rows.push(...((data ?? []) as Blog[]));
          if ((data ?? []).length < 500) break;
        }

        if (!cancelled) {
          setBlogs(rows);
          setAuthorized(true);
        }
      } catch (err) {
        if (!cancelled) {
          setAuthorized(false);
          setBlogs([]);
          setError(errorMessage(err, "Unable to load articles."));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => { cancelled = true; };
  }, [refresh]);

  function reload() {
    setLoading(true);
    setError("");
    setRefresh(n => n + 1);
  }

  async function update(
    blog: Blog,
    patch: Partial<Pick<Blog, "status" | "published_at" | "is_featured">>
  ) {
    if (busy || loading || !authorized) return;
    setBusy(true);
    setError("");

    try {
      const { data, error: queryError } = await supabase
        .from("blogs")
        .update(patch)
        .eq("id", blog.id)
        .select(columns)
        .single();

      if (queryError) {
        console.error("Blog update error:", queryError.code, queryError.message);
        throw new Error(errorMessage(queryError, "Article update failed."));
      }

      if (!data) throw new Error("Article update failed.");

      setBlogs(old =>
        old.map(item => item.id === blog.id ? data as Blog : item)
      );
    } catch (err) {
      setError(errorMessage(err, "Update failed."));
    } finally {
      setBusy(false);
    }
  }

  async function remove(blog: Blog) {
    if (busy || loading || !authorized ||
        !window.confirm(`Permanently delete “${blog.title}”?`)) return;

    setBusy(true);
    setError("");

    try {
      const { data, error: queryError } = await supabase
        .from("blogs")
        .delete()
        .eq("id", blog.id)
        .select("id")
        .single();

      if (queryError) {
        console.error("Blog delete error:", queryError.code, queryError.message);
        throw new Error(errorMessage(queryError, "Delete failed."));
      }

      if (!data) throw new Error("Delete failed.");
      setBlogs(old => old.filter(item => item.id !== blog.id));
    } catch (err) {
      setError(errorMessage(err, "Delete failed."));
    } finally {
      setBusy(false);
    }
  }

  const visible = blogs.filter(blog =>
    (!city || blog.city === city) &&
    (!status || blog.status === status) &&
    `${blog.title} ${blog.category} ${blog.author}`
      .toLowerCase().includes(search.trim().toLowerCase())
  );

  const stats = [
    ["Total articles", blogs.length],
    ["Published", blogs.filter(b => b.status === "published").length],
    ["Drafts", blogs.filter(b => b.status === "draft").length],
    ["Featured", blogs.filter(b => b.is_featured).length],
  ] as const;

  return (
    <main className="min-h-dvh bg-[#F7F4ED] px-4 py-6 text-[#1D1945] sm:px-8 sm:py-10">
      <div className="mx-auto max-w-7xl space-y-6">
        <Link href="/gupta" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#087D23]">
          ← Back to Dashboard
        </Link>

        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#087D23]">
              RAON ESTATE · Admin
            </p>
            <h1 className="mt-2 font-serif text-3xl sm:text-4xl">Blog Management</h1>
            <p className="mt-2 text-sm text-slate-600">Manage articles, market insights and property guides.</p>
          </div>
          {authorized && !loading && (
            <Link href="/gupta/blog/new" className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#087D23] px-5 font-semibold text-white sm:w-auto">
              + Create Article
            </Link>
          )}
        </header>

        {error && (
          <div role="alert" className="break-words rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error}
            <button type="button" disabled={busy || loading} onClick={reload} className="ml-2 underline disabled:opacity-50">
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <p role="status" className="rounded-xl bg-white p-6">Loading articles…</p>
        ) : authorized ? (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {stats.map(([label, value]) => (
                <div key={label} className="rounded-xl border border-[#E5DFD3] bg-white p-4">
                  <p className="text-xs text-slate-600 sm:text-sm">{label}</p>
                  <p className="mt-2 text-3xl font-semibold text-[#087D23]">{value}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-3 rounded-xl border border-[#E5DFD3] bg-white p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]">
              <input
                aria-label="Search articles"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search articles…"
                className="min-h-12 min-w-0 rounded-lg border border-[#E5DFD3] px-3"
              />
              <select
                aria-label="Filter city"
                value={city}
                onChange={e => setCity(e.target.value)}
                className="min-h-12 rounded-lg border border-[#E5DFD3] px-3"
              >
                <option value="">All cities</option>
                {cities.map(c => <option key={c} value={c}>{cityLabel(c)}</option>)}
              </select>
              <select
                aria-label="Filter status"
                value={status}
                onChange={e => setStatus(e.target.value)}
                className="min-h-12 rounded-lg border border-[#E5DFD3] px-3"
              >
                <option value="">All statuses</option>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
              <button
                type="button"
                onClick={() => { setSearch(""); setCity(""); setStatus(""); }}
                className={button}
              >
                Clear filters
              </button>
            </div>

            <p className="text-sm text-slate-600">{visible.length} articles</p>

            {visible.length === 0 ? (
              <div className="rounded-xl border border-[#E5DFD3] bg-white p-10 text-center">
                <h2 className="font-serif text-xl">
                  {blogs.length ? "No matching articles" : "Create your first article"}
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  {blogs.length ? "Try changing your filters." : "Share property news and insights with your customers."}
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {visible.map(blog => {
                  const image = safeImage(blog.cover_image);
                  return (
                    <li key={blog.id} className="flex flex-col gap-4 rounded-xl border border-[#E5DFD3] bg-white p-4 lg:flex-row lg:items-center">
                      <div className="flex min-w-0 flex-1 items-start gap-4">
                        <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-[#F7F4ED] sm:h-24 sm:w-36">
                          {image ? (
                            <Image src={image} alt="" fill unoptimized sizes="144px" className="object-cover" />
                          ) : (
                            <div className="flex h-full items-center justify-center text-xs text-slate-500">No image</div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#087D23]">{cityLabel(blog.city)} · {blog.category}</p>
                          <h2 className="mt-1 break-words font-serif text-lg font-semibold">{blog.title}</h2>
                          <p className="mt-1 text-xs text-slate-600">{blog.author}</p>
                          <div className="mt-2 flex flex-wrap gap-2 text-xs">
                            <span className={`rounded-full px-2 py-1 ${blog.status === "published" ? "bg-green-50 text-green-800" : "bg-slate-100 text-slate-700"}`}>
                              {blog.status}
                            </span>
                            {blog.is_featured && (
                              <span className="rounded-full bg-amber-50 px-2 py-1 text-amber-900">Featured</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 lg:max-w-sm lg:justify-end">
                        <Link href={`/gupta/blog/${blog.id}/edit`} className={button}>Edit</Link>
                        {blog.status === "published" && (
                          <Link href={`/blog/${encodeURIComponent(blog.slug)}`} target="_blank" rel="noopener noreferrer" className={button}>View</Link>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          className={button}
                          onClick={() => void update(blog,
                            blog.status === "published"
                              ? { status: "draft", published_at: null }
                              : { status: "published", published_at: new Date().toISOString() }
                          )}
                        >
                          {blog.status === "published" ? "Unpublish" : "Publish"}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          className={button}
                          onClick={() => void update(blog, { is_featured: !blog.is_featured })}
                        >
                          {blog.is_featured ? "Unfeature" : "Feature"}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          className={`${button} text-red-700`}
                          onClick={() => void remove(blog)}
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        ) : !error && (
          <p>Admin access required.</p>
        )}
      </div>
    </main>
  );
}
