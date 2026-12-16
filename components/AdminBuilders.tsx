"use client";

import {
  useEffect,
  useState,
  useRef,
  type FormEvent,
} from "react";

import Image from "next/image";
import { supabase } from "@/lib/supabase";

type Builder = {
  id: string;
  name: string;
  sort_order: number;
  is_active: boolean;
  logo_url: string | null;
  logo_scale: number;
};

const builderColumns =
  "id, name, sort_order, is_active, logo_url, logo_scale";

const emptyForm = {
  name: "",
  sortOrder: "0",
  isActive: true,
  logoUrl: "",
  logoScale: 100,
};

const inputClass =
  "w-full rounded-lg border border-charcoal/20 " +
  "bg-warm-white px-4 py-3 text-charcoal " +
  "outline-none transition-all focus:border-champagne " +
  "focus:ring-1 focus:ring-champagne";

export default function AdminBuilders() {
  const [builders, setBuilders] = useState<Builder[]>([]);

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [form, setForm] = useState(emptyForm);

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState("");
  const logoInputRef = useRef<HTMLInputElement>(null);
  const saveLock = useRef(false);

  useEffect(() => {
    if (!logoFile) return;
    return () => URL.revokeObjectURL(logoPreview);
  }, [logoFile, logoPreview]);

  function selectLogo(file: File | undefined) {
    if (!file || busy) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size === 0 || file.size > 2097152) {
      setSaveError("Choose a PNG, JPG or WebP image up to 2 MB.");
      return;
    }
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
    setSaveError("");
  }

  const [loading, setLoading] = useState(true);

  const [loadError, setLoadError] = useState("");

  const [saving, setSaving] = useState(false);

  const [saveError, setSaveError] = useState("");

  const [feedback, setFeedback] = useState("");

  const [deletingId, setDeletingId] =
    useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] =
    useState<Builder | null>(null);

  const [search, setSearch] = useState("");

  const formRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const busy = saving || deletingId !== null;

  // =====================================
  // LOAD BUILDERS
  // =====================================

  useEffect(() => {
    let cancelled = false;

    async function loadBuilders() {
      try {
        const { data, error } = await supabase
          .from("builders")
          .select(builderColumns)
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true });

        if (cancelled) return;

        if (error) {
          setLoadError(
            "Could not load builders: " + error.message
          );
        } else {
          setBuilders(data ?? []);
        }
      } catch {
        if (!cancelled) {
          setLoadError(
            "Could not connect to Supabase."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadBuilders();

    return () => {
      cancelled = true;
    };
  }, []);

  // =====================================
  // RESET FORM
  // =====================================

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
    setLogoFile(null);
    setLogoPreview("");
    if (logoInputRef.current) logoInputRef.current.value = "";
    setSaveError("");
  }

  // =====================================
  // EDIT BUILDER
  // =====================================

  function editBuilder(builder: Builder) {
    if (busy) return;

    setEditingId(builder.id);
    setLogoFile(null);
    setLogoPreview("");
    if (logoInputRef.current) logoInputRef.current.value = "";

    setForm({
      name: builder.name,
      sortOrder: String(builder.sort_order),
      isActive: builder.is_active,
      logoUrl: builder.logo_url ?? "",
      logoScale: builder.logo_scale ?? 100,
    });

    setSaveError("");
    setFeedback("");

    formRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });

    nameRef.current?.focus({
      preventScroll: true,
    });
  }

  // =====================================
  // ADD OR UPDATE BUILDER
  // =====================================

  async function saveBuilder(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (busy || saveLock.current) return;

    const name = form.name.trim();
    const sortOrder = Number(form.sortOrder);

    setSaveError("");
    setFeedback("");

    if (!name || name.length > 100) {
      setSaveError(
        "Enter a builder name between 1 and 100 characters."
      );
      return;
    }

    if (
      form.sortOrder.trim() === "" ||
      !Number.isInteger(sortOrder) ||
      sortOrder < 0 ||
      sortOrder > 2147483647
    ) {
      setSaveError(
        "Enter a valid non-negative whole number for display order."
      );
      return;
    }

    saveLock.current = true;
    setSaving(true);

    const values = {
      name,
      sort_order: sortOrder,
      is_active: form.isActive,
      logo_url: form.logoUrl || null,
      logo_scale: form.logoScale,
    };

    const wasEditing = Boolean(editingId);

    try {
      if (logoFile) {
        const extension = logoFile.type === "image/png" ? "png" : logoFile.type === "image/webp" ? "webp" : "jpg";
        const path = `${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("builder-logos")
          .upload(path, logoFile, { contentType: logoFile.type, upsert: false });
        if (uploadError) {
          setSaveError("Logo upload failed: " + uploadError.message);
          return;
        }
        values.logo_url = supabase.storage.from("builder-logos").getPublicUrl(path).data.publicUrl;
      }
      const query = editingId
        ? supabase
            .from("builders")
            .update(values)
            .eq("id", editingId)
        : supabase
            .from("builders")
            .insert(values);

      const { data, error } = await query
        .select(builderColumns)
        .single();

      if (error) {
        setSaveError(
          error.code === "23505"
            ? "That builder name already exists."
            : "Could not save builder: " + error.message
        );

        return;
      }

      setBuilders((current) =>
        [
          ...current.filter(
            (builder) => builder.id !== data.id
          ),
          data,
        ].sort(
          (first, second) =>
            first.sort_order - second.sort_order ||
            first.name.localeCompare(second.name)
        )
      );

      resetForm();

      setFeedback(
        wasEditing
          ? "Builder updated successfully."
          : "Builder added successfully."
      );
    } catch {
      setSaveError(
        "Could not reach Supabase. Please try again."
      );
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }

  // =====================================
  // DELETE BUILDER
  // =====================================

  async function deleteBuilder() {
    if (!deleteTarget || busy) return;

    const builder = deleteTarget;

    setDeletingId(builder.id);
    setSaveError("");
    setFeedback("");

    try {
      const { data, error } = await supabase
        .from("builders")
        .delete()
        .eq("id", builder.id)
        .select("id")
        .single();

      if (error || !data) {
        setSaveError(
          "Could not delete builder. " +
            (error?.message ||
              "Check your Supabase permissions.")
        );

        return;
      }

      setBuilders((current) =>
        current.filter(
          (item) => item.id !== builder.id
        )
      );

      if (editingId === builder.id) {
        resetForm();
      }

      setFeedback(
        `${builder.name} deleted successfully.`
      );
    } catch {
      setSaveError(
        "Could not connect to Supabase. Please try again."
      );
    } finally {
      setDeletingId(null);
      setDeleteTarget(null);
    }
  }

  // =====================================
  // SEARCH AND STATISTICS
  // =====================================

  const filteredBuilders = builders.filter((builder) =>
    builder.name
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  const activeBuilders = builders.filter(
    (builder) => builder.is_active
  ).length;

  const hiddenBuilders =
    builders.length - activeBuilders;

  return (
    <section
      aria-labelledby="builders-heading"
      className="space-y-6"
    >

      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <h2
            id="builders-heading"
            className="font-serif text-3xl text-charcoal"
          >
            Manage Builders
          </h2>

          <p className="mt-2 text-sm text-charcoal-light">
            Add, edit and delete developers displayed
            on the homepage.
          </p>

        </div>

        <button
          type="button"
          disabled={busy || loading || Boolean(loadError)}
          onClick={() => {
            resetForm();
            setFeedback("");

            formRef.current?.scrollIntoView({
              behavior: "smooth",
              block: "center",
            });

            nameRef.current?.focus({
              preventScroll: true,
            });
          }}
          className="rounded-lg bg-charcoal px-5 py-3 text-sm font-medium text-warm-white transition-colors hover:bg-champagne hover:text-charcoal disabled:opacity-50"
        >
          + Add Builder
        </button>

      </div>

      {/* STATISTICS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        <div className="rounded-xl border border-charcoal/10 bg-warm-white p-5">

          <p className="text-sm text-charcoal-light">
            Total Builders
          </p>

          <p className="mt-2 font-serif text-3xl text-charcoal">
            {builders.length}
          </p>

        </div>

        <div className="rounded-xl border border-green-200 bg-green-50 p-5">

          <p className="text-sm text-green-700">
            Published
          </p>

          <p className="mt-2 font-serif text-3xl text-green-800">
            {activeBuilders}
          </p>

        </div>

        <div className="rounded-xl border border-charcoal/10 bg-beige p-5">

          <p className="text-sm text-charcoal-light">
            Hidden
          </p>

          <p className="mt-2 font-serif text-3xl text-charcoal">
            {hiddenBuilders}
          </p>

        </div>

      </div>

      {/* SUCCESS MESSAGE */}

      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800"
        >
          <span>{feedback}</span>

          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setFeedback("")}
            className="text-xl"
          >
            ×
          </button>
        </div>
      )}

      {/* ERROR MESSAGE */}

      {saveError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {saveError}
        </div>
      )}

      {/* ADD / EDIT FORM */}

      <form
        ref={formRef}
        onSubmit={saveBuilder}
        className={`rounded-xl border bg-warm-white p-5 sm:p-6 ${
          editingId
            ? "border-champagne"
            : "border-charcoal/15"
        }`}
      >

        <h3 className="mb-2 font-serif text-2xl text-charcoal">
          {editingId ? "Edit Builder" : "Add New Builder"}
        </h3>

        <p className="mb-5 text-sm text-charcoal-light">
          {editingId
            ? "Update the selected builder details."
            : "Add a developer to your homepage builder strip."}
        </p>

        <fieldset
          disabled={
            busy ||
            loading ||
            Boolean(loadError)
          }
          className="grid gap-5 sm:grid-cols-2"
        >

          {/* BUILDER NAME */}

          <label className="space-y-2 text-sm font-medium">

            <span>Builder Name</span>

            <input
              ref={nameRef}
              className={inputClass}
              placeholder="e.g. Prestige Group"
              required
              maxLength={100}
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
            />

          </label>

          {/* DISPLAY ORDER */}

          <label className="space-y-2 text-sm font-medium">

            <span>Display Order</span>

            <input
              className={inputClass}
              type="number"
              min={0}
              max={2147483647}
              step={1}
              required
              value={form.sortOrder}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  sortOrder: event.target.value,
                }))
              }
            />

            <span className="block text-xs font-normal text-charcoal-light">
              Lower numbers appear first.
            </span>

          </label>

          {/* BUILDER LOGO */}
          <div className="space-y-3 sm:col-span-2">
            <p className="text-sm font-medium">Builder Logo (optional)</p>
            <div
              className="rounded-xl border-2 border-dashed border-charcoal/20 bg-white p-4 text-center"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                if (!busy && !loading && !loadError) selectLogo(event.dataTransfer.files[0]);
              }}
            >
              {(logoPreview || form.logoUrl) && (
                <div className="mx-auto mb-4 flex w-full max-w-[240px] flex-col items-center gap-2 px-3 py-2">
                  <div className="flex h-[120px] w-full items-center justify-center">
                    <div className="relative" style={{ width: `${form.logoScale / 2}%`, height: `${form.logoScale / 2}%` }}>
                      <Image src={logoPreview || form.logoUrl} alt="Builder logo preview" fill unoptimized sizes="216px" className="object-contain" style={{ filter: "none", opacity: 1 }} />
                    </div>
                  </div>
                  <p className="break-words text-base font-semibold text-[#1D1945]">{form.name.trim() || "Builder Name"}</p>
                </div>
              )}
              <label className="inline-block cursor-pointer rounded-lg bg-charcoal px-5 py-3 text-sm text-warm-white focus-within:ring-2 focus-within:ring-champagne">
                {logoPreview || form.logoUrl ? "Replace Logo" : "Upload Logo"}
                <input ref={logoInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => { selectLogo(event.target.files?.[0]); event.target.value = ""; }} />
              </label>
              <p className="mt-2 text-xs text-charcoal-light">Choose from gallery or drag and drop. PNG, JPG or WebP, max 2 MB.</p>
              {logoFile && <p className="mt-2 break-all text-xs">{logoFile.name}</p>}
              {(logoPreview || form.logoUrl) && (
                <button type="button" className="mt-3 text-sm text-red-700 underline" onClick={() => {
                  setLogoFile(null);
                  setLogoPreview("");
                  setForm((current) => ({ ...current, logoUrl: "" }));
                }}>Remove Logo</button>
              )}
            </div>
          </div>

          {/* INDIVIDUAL LOGO SIZE */}
          <div className="space-y-3 rounded-xl border border-charcoal/10 bg-white p-4 sm:col-span-2">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="builder-logo-scale" className="text-sm font-semibold text-charcoal">Logo Size</label>
              <span className="rounded-md bg-[#F7F4ED] px-3 py-1 text-sm font-semibold tabular-nums text-[#1D1945]">{form.logoScale}%</span>
            </div>
            <div className="flex items-center gap-3">
              <button type="button" aria-label="Decrease logo size" disabled={form.logoScale <= 50}
                onClick={() => setForm((current) => ({ ...current, logoScale: Math.max(50, current.logoScale - 5) }))}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-charcoal/20 text-xl disabled:opacity-40">−</button>
              <input id="builder-logo-scale" type="range" min={50} max={200} step={5}
                value={form.logoScale} aria-valuetext={`${form.logoScale}%`}
                onChange={(event) => setForm((current) => ({ ...current, logoScale: Number(event.target.value) }))}
                className="min-w-0 flex-1 cursor-pointer accent-[#087D23]" />
              <button type="button" aria-label="Increase logo size" disabled={form.logoScale >= 200}
                onClick={() => setForm((current) => ({ ...current, logoScale: Math.min(200, current.logoScale + 5) }))}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-charcoal/20 text-xl disabled:opacity-40">+</button>
            </div>
            <div className="flex items-center justify-between text-xs text-charcoal-light">
              <span>50%</span>
              <button type="button" className="font-semibold text-[#087D23] underline" onClick={() => setForm((current) => ({ ...current, logoScale: 100 }))}>Reset to 100%</button>
              <span>200%</span>
            </div>
            <p className="text-xs text-charcoal-light">Adjust the logo using the preview above, then save the builder. The size applies to the homepage and builders directory without changing the original image.</p>
          </div>

          {/* VISIBILITY */}

          <label className="flex items-center gap-3 rounded-lg border border-charcoal/10 bg-beige/50 p-4 text-sm sm:col-span-2">

            <input
              type="checkbox"
              checked={form.isActive}
              className="h-5 w-5 accent-charcoal"
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  isActive: event.target.checked,
                }))
              }
            />

            <div>

              <p className="font-medium">
                Show on Homepage
              </p>

              <p className="mt-1 text-xs text-charcoal-light">
                Uncheck to hide this builder without
                deleting it.
              </p>

            </div>

          </label>

          {/* FORM BUTTONS */}

          <div className="flex flex-wrap gap-3 sm:col-span-2">

            <button
              type="submit"
              className="rounded-lg bg-charcoal px-6 py-3 text-sm font-medium text-warm-white transition-colors hover:bg-champagne hover:text-charcoal disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Save Changes"
                  : "Add Builder"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-charcoal/20 px-6 py-3 text-sm transition-colors hover:bg-beige"
              >
                Cancel
              </button>
            )}

          </div>

        </fieldset>

      </form>

      {/* LOADING */}

      {loading && (
        <p
          role="status"
          className="py-8 text-center text-sm text-charcoal-light"
        >
          Loading builders...
        </p>
      )}

      {/* LOAD ERROR */}

      {loadError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-5 text-sm text-red-700"
        >
          <p>{loadError}</p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-3 underline underline-offset-4"
          >
            Refresh Page
          </button>
        </div>
      )}

      {/* BUILDER LIST */}

      {!loading && !loadError && (

        <div className="overflow-hidden rounded-xl border border-charcoal/15 bg-warm-white">

          {/* TABLE HEADER */}

          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-charcoal/10 p-5">

            <div>

              <h3 className="font-serif text-xl">
                All Builders
              </h3>

              <p className="mt-1 text-xs text-charcoal-light">
                Showing {filteredBuilders.length} of{" "}
                {builders.length} builders
              </p>

            </div>

            <input
              type="search"
              aria-label="Search builders"
              placeholder="Search builders..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              className="w-full rounded-lg border border-charcoal/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-champagne sm:w-64"
            />

          </div>

          {/* EMPTY STATE */}

          {filteredBuilders.length === 0 ? (

            <div className="px-5 py-12 text-center">

              <h4 className="font-serif text-xl">
                {search
                  ? "No Matching Builders"
                  : "No Builders Added Yet"}
              </h4>

              <p className="mt-2 text-sm text-charcoal-light">
                {search
                  ? "Try searching for another builder."
                  : "Use the form above to add your first builder."}
              </p>

            </div>

          ) : (

            <div className="divide-y divide-charcoal/10">

              {filteredBuilders.map((builder) => (

                <div
                  key={builder.id}
                  className={`flex flex-col gap-4 p-5 transition-colors hover:bg-beige/40 sm:flex-row sm:items-center sm:justify-between ${
                    editingId === builder.id
                      ? "bg-beige/60"
                      : ""
                  }`}
                >

                  {/* BUILDER DETAILS */}

                  <div className="flex min-w-0 items-center gap-4">

                    <div className="relative flex h-14 w-20 shrink-0 items-center justify-center rounded-lg border border-charcoal/10 bg-white font-serif text-xl text-charcoal">
                      {builder.logo_url ? (
                        <Image src={builder.logo_url} alt={`${builder.name} logo`} fill unoptimized sizes="80px" className="object-contain p-1" />
                      ) : builder.name.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0">

                      <h4 className="break-words font-medium text-charcoal">
                        {builder.name}
                      </h4>

                      <div className="mt-2 flex flex-wrap items-center gap-2">

                        <span className="text-xs text-charcoal-light">
                          Order: {builder.sort_order} · Logo: {builder.logo_scale ?? 100}%
                        </span>

                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            builder.is_active
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-200 text-gray-700"
                          }`}
                        >
                          {builder.is_active
                            ? "Published"
                            : "Hidden"}
                        </span>

                        {editingId === builder.id && (
                          <span className="text-xs font-medium text-charcoal">
                            Editing
                          </span>
                        )}

                      </div>

                    </div>

                  </div>

                  {/* ACTION BUTTONS */}

                  <div className="flex shrink-0 flex-wrap gap-2">

                    {/* EDIT BUTTON */}

                    <button
                      type="button"
                      aria-label={`Edit ${builder.name}`}
                      disabled={busy}
                      onClick={() => editBuilder(builder)}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-100 disabled:opacity-50 sm:flex-none"
                    >

                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="m16 3 5 5L9 20l-6 1 1-6Z" />
                        <path d="m14 5 5 5" />
                      </svg>

                      Edit

                    </button>

                    {/* DELETE BUTTON */}

                    <button
                      type="button"
                      aria-label={`Delete ${builder.name}`}
                      disabled={busy}
                      onClick={() => {
                        setSaveError("");
                        setFeedback("");
                        setDeleteTarget(builder);
                      }}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700 transition-colors hover:bg-red-100 disabled:opacity-50 sm:flex-none"
                    >

                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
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

                      {deletingId === builder.id
                        ? "Deleting..."
                        : "Delete"}

                    </button>

                  </div>

                </div>

              ))}

            </div>

          )}

        </div>

      )}

      {/* DELETE CONFIRMATION */}

      {deleteTarget && (

        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-5 backdrop-blur-sm">

          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            aria-describedby="delete-description"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
          >

            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600">

              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="26"
                height="26"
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

            </div>

            <h3
              id="delete-title"
              className="font-serif text-2xl text-charcoal"
            >
              Delete Builder?
            </h3>

            <p
              id="delete-description"
              className="mt-3 text-sm leading-relaxed text-gray-600"
            >
              Are you sure you want to permanently delete{" "}
              <strong>{deleteTarget.name}</strong>?
              This action cannot be undone.
            </p>

            <div className="mt-5 rounded-lg bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
              If you only want to remove this builder
              from the homepage, use Edit and uncheck
              Show on Homepage instead.
            </div>

            <div className="mt-7 flex gap-3">

              <button
                type="button"
                autoFocus
                disabled={deletingId !== null}
                onClick={() => setDeleteTarget(null)}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-3 text-sm font-medium text-charcoal hover:bg-gray-100 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deletingId !== null}
                onClick={deleteBuilder}
                className="flex-1 rounded-lg bg-red-600 px-4 py-3 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deletingId
                  ? "Deleting..."
                  : "Delete Builder"}
              </button>

            </div>

          </div>

        </div>

      )}

    </section>
  );
}
