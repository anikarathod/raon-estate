"use client";

import { useEffect, useState, type FormEvent } from "react";

import { supabase } from "@/lib/supabase";

type Builder = {
  id: string;
  name: string;
  sort_order: number;
  is_active: boolean;
};

const builderColumns = "id, name, sort_order, is_active";

const emptyForm = {
  name: "",
  sortOrder: "0",
  isActive: true,
};

const inputClass =
  "w-full rounded border border-charcoal/20 bg-warm-white px-3 py-2 text-charcoal";

export default function AdminBuilders() {
  const [builders, setBuilders] = useState<Builder[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadBuilders() {
      const { data, error } = await supabase
        .from("builders")
        .select(builderColumns)
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true });

      if (cancelled) return;

      if (error) {
        setLoadError("Could not load builders. Refresh the page to try again.");
      } else {
        setBuilders(data ?? []);
      }

      setLoading(false);
    }

    void loadBuilders();

    return () => {
      cancelled = true;
    };
  }, []);

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
    setSaveError("");
  }

  function editBuilder(builder: Builder) {
    setEditingId(builder.id);
    setForm({
      name: builder.name,
      sortOrder: String(builder.sort_order),
      isActive: builder.is_active,
    });
    setSaveError("");
    setFeedback("");
  }

  async function saveBuilder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const name = form.name.trim();
    const sortOrder = Number(form.sortOrder);

    setSaveError("");
    setFeedback("");

    if (!name || name.length > 100) {
      setSaveError("Enter a builder name between 1 and 100 characters.");
      return;
    }

    if (
      form.sortOrder === "" ||
      !Number.isInteger(sortOrder) ||
      sortOrder < 0 ||
      sortOrder > 2147483647
    ) {
      setSaveError("Enter a valid non-negative whole number for display order.");
      return;
    }

    setSaving(true);

    const values = {
      name,
      sort_order: sortOrder,
      is_active: form.isActive,
    };

    try {
      const query = editingId
        ? supabase.from("builders").update(values).eq("id", editingId)
        : supabase.from("builders").insert(values);

      const { data, error } = await query.select(builderColumns).single();

      if (error) {
        setSaveError(
          error.code === "23505"
            ? "That builder name already exists."
            : "Could not save the builder. Check your admin access and try again.",
        );
        return;
      }

      setBuilders((current) =>
        [...current.filter((builder) => builder.id !== data.id), data].sort(
          (first, second) =>
            first.sort_order - second.sort_order ||
            first.name.localeCompare(second.name),
        ),
      );

      resetForm();
      setFeedback(data.is_active ? "Builder published." : "Builder saved as hidden.");
    } catch {
      setSaveError("Could not reach Supabase. Try saving again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="builders-heading" className="space-y-6">
      <div>
        <h2 id="builders-heading" className="font-serif text-3xl text-charcoal">
          Builders
        </h2>
        <p className="mt-1 text-sm text-charcoal-light">
          Manage the names shown in the homepage strip. Lower order numbers appear first.
        </p>
      </div>

      <form
        onSubmit={saveBuilder}
        className="rounded-lg border border-charcoal/15 bg-warm-white p-5 sm:p-6"
      >
        <h3 className="mb-4 font-serif text-xl">
          {editingId ? "Edit builder" : "Add builder"}
        </h3>

        <fieldset
          disabled={saving || loading || Boolean(loadError)}
          className="grid gap-4 sm:grid-cols-2"
        >
          <label className="space-y-1 text-sm font-medium">
            <span>Builder name</span>
            <input
              className={inputClass}
              required
              maxLength={100}
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({ ...current, name: event.target.value }))
              }
            />
          </label>

          <label className="space-y-1 text-sm font-medium">
            <span>Display order</span>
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
          </label>

          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  isActive: event.target.checked,
                }))
              }
            />
            Show on homepage
          </label>

          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <button
              type="submit"
              className="rounded bg-charcoal px-4 py-2 text-sm text-warm-white disabled:opacity-60"
            >
              {saving ? "Saving…" : editingId ? "Save changes" : "Add builder"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded border border-charcoal/20 px-4 py-2 text-sm"
              >
                Cancel
              </button>
            )}
          </div>
        </fieldset>

        {saveError && <p role="alert" className="mt-4 text-sm text-red-700">{saveError}</p>}
        {feedback && <p role="status" className="mt-4 text-sm text-green-800">{feedback}</p>}
      </form>

      {loading && <p role="status">Loading builders…</p>}
      {loadError && <p role="alert" className="text-red-700">{loadError}</p>}

      {!loading && !loadError && (
        <div className="overflow-x-auto rounded-lg border border-charcoal/15 bg-warm-white">
          {builders.length === 0 ? (
            <p className="p-6 text-sm">No builders added yet.</p>
          ) : (
            <table className="w-full min-w-[28rem] text-left text-sm">
              <thead className="bg-beige">
                <tr>
                  <th scope="col" className="px-4 py-3">Builder</th>
                  <th scope="col" className="px-4 py-3">Order</th>
                  <th scope="col" className="px-4 py-3">Visibility</th>
                  <th scope="col" className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/10">
                {builders.map((builder) => (
                  <tr key={builder.id}>
                    <td className="px-4 py-3 font-medium">{builder.name}</td>
                    <td className="px-4 py-3">{builder.sort_order}</td>
                    <td className="px-4 py-3">
                      {builder.is_active ? "Published" : "Hidden"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        aria-label={`Edit ${builder.name}`}
                        disabled={saving}
                        onClick={() => editBuilder(builder)}
                        className="underline underline-offset-4 disabled:opacity-60"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </section>
  );
}