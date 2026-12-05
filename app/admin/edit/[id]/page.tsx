
"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Builder = {
  id: string;
  name: string;
  is_active: boolean;
};

type GalleryImage = {
  id: string;
  url: string;
  file?: File;
};

const inputClass =
  "w-full rounded-md border border-border-main bg-background p-3 text-foreground outline-none focus:border-champagne";

const labelClass =
  "mb-2 block text-sm font-medium text-foreground";

const controlClass =
  "rounded-md border border-border-main px-3 py-2 text-xs hover:border-champagne hover:text-champagne disabled:opacity-30";

const categories = [
  { value: "apartment", label: "Apartment" },
  { value: "villa", label: "Luxury Villa" },
  { value: "independent_house", label: "Independent House" },
  { value: "plot", label: "Residential Plot" },
  { value: "commercial", label: "Commercial" },
  { value: "new_project", label: "New Project" },
];

const initialForm = {
  title: "",
  description: "",
  category: "apartment",
  builder_id: "",
  price_label: "",
  bedrooms: "",
  bathrooms: "",
  area_sqft: "",
  location_city: "Goa",
  location_area: "",
  status: "",
  is_featured: false,
};

function getErrorMessage(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error
  ) {
    return String(error.message);
  }

  return "Something went wrong. Please try again.";
}

export default function EditProperty() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrls = useRef(new Set<string>());
  const savingRef = useRef(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState("");

  const [builders, setBuilders] = useState<Builder[]>([]);
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [formData, setFormData] = useState(initialForm);

  const originalStatus = useRef<string | null>(null);

  // ========================================
  // LOAD PROPERTY AND BUILDERS
  // ========================================

  useEffect(() => {
    let cancelled = false;

    async function loadProperty() {
      setLoading(true);
      setLoadError("");

      try {
        const {
          data: { session },
          error: authError,
        } = await supabase.auth.getSession();

        if (cancelled) return;

        if (authError || !session) {
          router.replace("/admin/login");
          return;
        }

        const [propertyResult, builderResult] =
          await Promise.all([
            supabase
              .from("properties")
              .select("*")
              .eq("id", id)
              .single(),

            supabase
              .from("builders")
              .select("id, name, is_active")
              .order("sort_order", { ascending: true })
              .order("name", { ascending: true }),
          ]);

        if (cancelled) return;

        if (propertyResult.error) {
          throw propertyResult.error;
        }

        if (builderResult.error) {
          throw builderResult.error;
        }

        const property = propertyResult.data;

        if (!property) {
          throw new Error("Property not found.");
        }

        originalStatus.current = property.status ?? null;

        setFormData({
          title: property.title ?? "",
          description: property.description ?? "",
          category: property.category ?? "apartment",
          builder_id: property.builder_id
            ? String(property.builder_id)
            : "",
          price_label: property.price_label ?? "",
          bedrooms: String(property.bedrooms ?? ""),
          bathrooms: String(property.bathrooms ?? ""),
          area_sqft: String(property.area_sqft ?? ""),
          location_city: property.location_city ?? "Goa",
          location_area: property.location_area ?? "",
          status: property.status ?? "",
          is_featured: property.is_featured ?? false,
        });

        setBuilders(builderResult.data ?? []);

        const existingImages = Array.isArray(property.images)
          ? property.images.filter(
              (url: unknown): url is string =>
                typeof url === "string" && url.length > 0
            )
          : [];

        setImages(
          existingImages.map((url: string, index: number) => ({
            id: `existing-${index}`,
            url,
          }))
        );

      } catch (err: unknown) {
        if (!cancelled) {
          setLoadError(getErrorMessage(err));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadProperty();

    return () => {
      cancelled = true;
    };
  }, [id, router]);

  // Release temporary preview URLs

  useEffect(() => {
    const urls = previewUrls.current;

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  // ========================================
  // HANDLE FORM CHANGES
  // ========================================

  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement |
      HTMLSelectElement |
      HTMLTextAreaElement
    >
  ) {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // ========================================
  // ADD MULTIPLE IMAGES
  // ========================================

  function addImages(files: FileList | File[]) {
    if (savingRef.current) return;

    setError("");

    const selectedFiles = Array.from(files);

    const validFiles = selectedFiles.filter(
      (file) => file.type.startsWith("image/")
    );

    if (validFiles.length !== selectedFiles.length) {
      setError("Non-image files were skipped.");
    }

    const newImages = validFiles.map((file) => {
      const url = URL.createObjectURL(file);

      previewUrls.current.add(url);

      return {
        id: crypto.randomUUID(),
        url,
        file,
      };
    });

    // Keep existing photos and append new photos

    setImages((previous) => [
      ...previous,
      ...newImages,
    ]);
  }

  function handleImageChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    if (e.target.files) {
      addImages(e.target.files);
    }

    e.target.value = "";
  }

  // ========================================
  // DRAG AND DROP
  // ========================================

  function handleDrop(
    e: React.DragEvent<HTMLDivElement>
  ) {
    e.preventDefault();
    setDragging(false);

    addImages(e.dataTransfer.files);
  }

  // ========================================
  // REMOVE INDIVIDUAL IMAGE
  // ========================================

  function removeImage(imageId: string) {
    if (savingRef.current) return;

    const image = images.find(
      (item) => item.id === imageId
    );

    if (image?.file) {
      URL.revokeObjectURL(image.url);
      previewUrls.current.delete(image.url);
    }

    setImages((previous) =>
      previous.filter((item) => item.id !== imageId)
    );
  }

  // ========================================
  // REMOVE ALL IMAGES
  // ========================================

  function removeAllImages() {
    if (savingRef.current) return;

    if (!window.confirm(
      "Remove all images from this property?"
    )) {
      return;
    }

    images.forEach((image) => {
      if (image.file) {
        URL.revokeObjectURL(image.url);
        previewUrls.current.delete(image.url);
      }
    });

    setImages([]);
  }

  // ========================================
  // SELECT COVER IMAGE
  // ========================================

  function setCoverImage(index: number) {
    if (savingRef.current) return;

    setImages((previous) => {
      if (!previous[index]) return previous;

      const updated = [...previous];

      const [selected] = updated.splice(index, 1);

      updated.unshift(selected);

      return updated;
    });
  }

  // ========================================
  // REARRANGE IMAGES
  // ========================================

  function moveImage(
    index: number,
    direction: "left" | "right"
  ) {
    if (savingRef.current) return;

    setImages((previous) => {
      const updated = [...previous];

      const nextIndex =
        direction === "left"
          ? index - 1
          : index + 1;

      if (
        nextIndex < 0 ||
        nextIndex >= updated.length
      ) {
        return previous;
      }

      [updated[index], updated[nextIndex]] = [
        updated[nextIndex],
        updated[index],
      ];

      return updated;
    });
  }

  // ========================================
  // SAVE PROPERTY CHANGES
  // ========================================

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (savingRef.current || loading || loadError) {
      return;
    }

    savingRef.current = true;

    setSaving(true);
    setError("");
    setProgress(0);
    setUploadStatus("Preparing changes...");

    const uploadedPaths: string[] = [];
    const finalImageUrls: string[] = [];

    let updateAttempted = false;
    let propertySaved = false;

    try {
      const {
        data: { session },
        error: authError,
      } = await supabase.auth.getSession();

      if (authError || !session) {
        router.replace("/admin/login");
        return;
      }

      // Validate required fields

      if (
        !formData.title.trim() ||
        !formData.price_label.trim() ||
        !formData.location_area.trim()
      ) {
        throw new Error(
          "Please complete all required fields."
        );
      }

      if (
        formData.builder_id &&
        !builders.some(
          (builder) =>
            String(builder.id) === formData.builder_id
        )
      ) {
        throw new Error("Please select a valid builder.");
      }

      const newImagesCount = images.filter(
        (image) => image.file
      ).length;

      let completedUploads = 0;

      const uploadFolder = crypto.randomUUID();

      // ========================================
      // UPLOAD NEW IMAGES ONLY
      // ========================================

      for (const image of images) {

        // Preserve previously uploaded images

        if (!image.file) {
          finalImageUrls.push(image.url);
          continue;
        }

        setUploadStatus(
          `Uploading image ${completedUploads + 1} of ${newImagesCount}...`
        );

        const fileExt =
          image.file.name
            .split(".")
            .pop()
            ?.toLowerCase()
            .replace(/[^a-z0-9]/g, "") || "jpg";

        const filePath =
          `${uploadFolder}/${crypto.randomUUID()}.${fileExt}`;

        const { error: uploadError } =
          await supabase.storage
            .from("property-images")
            .upload(filePath, image.file, {
              cacheControl: "3600",
              contentType: image.file.type,
              upsert: false,
            });

        if (uploadError) {
          throw new Error(
            `Could not upload ${image.file.name}: ${uploadError.message}`
          );
        }

        uploadedPaths.push(filePath);

        const {
          data: { publicUrl },
        } = supabase.storage
          .from("property-images")
          .getPublicUrl(filePath);

        finalImageUrls.push(publicUrl);

        completedUploads++;

        setProgress(
          Math.round(
            (completedUploads / newImagesCount) * 100
          )
        );
      }

      // ========================================
      // UPDATE PROPERTY IN DATABASE
      // ========================================

      setUploadStatus("Saving property changes...");

      updateAttempted = true;

      const { data, error: updateError } =
        await supabase
          .from("properties")
          .update({
            title: formData.title.trim(),

            description: formData.description.trim(),

            category: formData.category,

            listing_type: "buy",

            builder_id: formData.builder_id || null,

            price_label: formData.price_label.trim(),

            bedrooms:
              parseInt(formData.bedrooms, 10) || 0,

            bathrooms:
              parseInt(formData.bathrooms, 10) || 0,

            area_sqft:
              parseInt(formData.area_sqft, 10) || 0,

            location_city: formData.location_city,

            location_area: formData.location_area.trim(),

            status:
              formData.status.trim() ||
              originalStatus.current,

            is_featured: formData.is_featured,

            images: finalImageUrls,
          })
          .eq("id", id)
          .select("id")
          .single();

      if (updateError || !data) {
        throw updateError ||
          new Error("Could not confirm property update.");
      }

      propertySaved = true;

      setProgress(100);
      setUploadStatus("Property updated successfully!");

      router.push("/admin");
      router.refresh();

    } catch (err: unknown) {

      let cleanupFailed = false;

      // Clean up uploads if database update was not attempted.
      // If an update was attempted, preserve files because
      // the database result may be uncertain.

      if (
        !propertySaved &&
        !updateAttempted &&
        uploadedPaths.length > 0
      ) {
        try {
          const { error: cleanupError } =
            await supabase.storage
              .from("property-images")
              .remove(uploadedPaths);

          cleanupFailed = !!cleanupError;

        } catch {
          cleanupFailed = true;
        }
      }

      let message = getErrorMessage(err);

      if (updateAttempted && !propertySaved) {
        message +=
          " Refresh the property to verify whether changes were saved before retrying.";
      }

      if (cleanupFailed) {
        message +=
          " Some uploaded files could not be cleaned up.";
      }

      setError(message);
      setUploadStatus("");
      setProgress(0);

    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  // ========================================
  // LOADING SCREEN
  // ========================================

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">

        <div className="text-center">

          <div className="mx-auto mb-5 h-10 w-10 animate-spin rounded-full border-2 border-border-main border-t-champagne" />

          <p className="font-serif text-2xl text-foreground">
            Loading property...
          </p>

        </div>

      </div>
    );
  }

  // ========================================
  // ERROR SCREEN
  // ========================================

  if (loadError) {
    return (
      <div className="min-h-screen bg-background p-8">

        <p
          role="alert"
          className="mb-5 rounded-md border border-red-200 bg-red-50 p-4 text-red-700"
        >
          {loadError}
        </p>

        <Link
          href="/admin"
          className="text-champagne hover:underline"
        >
          ← Back to Dashboard
        </Link>

      </div>
    );
  }

  const visibleBuilders = builders.filter(
    (builder) =>
      builder.is_active ||
      String(builder.id) === formData.builder_id
  );

  const existingImageCount = images.filter(
    (image) => !image.file
  ).length;

  const newImageCount = images.filter(
    (image) => image.file
  ).length;

  // ========================================
  // EDIT PROPERTY PAGE
  // ========================================

  return (
    <div className="min-h-screen bg-background px-4 py-12">

      <div className="mx-auto max-w-5xl rounded-xl border border-border-main bg-card p-5 shadow-lg sm:p-8">

        {/* Page Header */}

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-border-main pb-5">

          <div>

            <p className="mb-2 text-xs uppercase tracking-widest text-champagne">
              RAON ESTATE ADMIN
            </p>

            <h1 className="font-serif text-3xl text-foreground">
              Edit Property
            </h1>

            <p className="mt-2 text-sm text-foreground/60">
              Update property details, builder and images.
            </p>

          </div>

          {!saving && (
            <Link
              href="/admin"
              className="rounded-md border border-border-main px-4 py-2 text-sm hover:border-champagne hover:text-champagne"
            >
              ← Back to Dashboard
            </Link>
          )}

        </div>

        {/* Error Message */}

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>

          <fieldset
            disabled={saving}
            className="space-y-6 disabled:opacity-80"
          >

            {/* Property Title and Category */}

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">

              <div>

                <label htmlFor="title" className={labelClass}>
                  Property Title *
                </label>

                <input
                  id="title"
                  name="title"
                  required
                  value={formData.title}
                  onChange={handleChange}
                  className={inputClass}
                />

              </div>

              <div>

                <label htmlFor="category" className={labelClass}>
                  Category
                </label>

                <select
                  id="category"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className={inputClass}
                >

                  {!categories.some(
                    (category) =>
                      category.value === formData.category
                  ) && (
                    <option value={formData.category}>
                      {formData.category}
                    </option>
                  )}

                  {categories.map((category) => (
                    <option
                      key={category.value}
                      value={category.value}
                    >
                      {category.label}
                    </option>
                  ))}

                </select>

              </div>

            </div>

            {/* Builder Selection */}

            <div className="rounded-lg border border-champagne/40 bg-background p-5">

              <h2 className="mb-4 font-serif text-xl text-foreground">
                Builder / Developer
              </h2>

              <label
                htmlFor="builder_id"
                className={labelClass}
              >
                Select Builder
              </label>

              <select
                id="builder_id"
                name="builder_id"
                value={formData.builder_id}
                onChange={handleChange}
                className={inputClass}
              >

                <option value="">
                  No Builder / Independent Property
                </option>

                {formData.builder_id &&
                  !visibleBuilders.some(
                    (builder) =>
                      String(builder.id) === formData.builder_id
                  ) && (
                    <option value={formData.builder_id}>
                      Current builder unavailable
                    </option>
                  )}

                {visibleBuilders.map((builder) => (
                  <option
                    key={builder.id}
                    value={builder.id}
                  >
                    {builder.name}
                    {!builder.is_active ? " (Hidden)" : ""}
                  </option>
                ))}

              </select>

              <p className="mt-3 text-xs text-foreground/60">
                Assign this property to the correct builder.
              </p>

            </div>

            {/* Price and Listing Type */}

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">

              <div>

                <label
                  htmlFor="price_label"
                  className={labelClass}
                >
                  Price Label *
                </label>

                <input
                  id="price_label"
                  name="price_label"
                  required
                  value={formData.price_label}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="e.g. ₹2.50 Cr"
                />

              </div>

              <div>

                <label
                  htmlFor="listing_type"
                  className={labelClass}
                >
                  Listing Type
                </label>

                <input
                  id="listing_type"
                  value="For Sale (Buy)"
                  readOnly
                  className={inputClass}
                />

              </div>

            </div>

            {/* Property Specifications */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

              {([
                { name: "bedrooms", label: "Bedrooms" },
                { name: "bathrooms", label: "Bathrooms" },
                { name: "area_sqft", label: "Area (sq.ft)" },
              ] as const).map((field) => (

                <div key={field.name}>

                  <label
                    htmlFor={field.name}
                    className={labelClass}
                  >
                    {field.label}
                  </label>

                  <input
                    id={field.name}
                    name={field.name}
                    type="number"
                    min="0"
                    step="1"
                    value={formData[field.name]}
                    onChange={handleChange}
                    className={inputClass}
                  />

                </div>

              ))}

            </div>

            {/* Location */}

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">

              <div>

                <label
                  htmlFor="location_city"
                  className={labelClass}
                >
                  City
                </label>

                <select
                  id="location_city"
                  name="location_city"
                  value={formData.location_city}
                  onChange={handleChange}
                  className={inputClass}
                >

                  <option value="Goa">
                    Goa
                  </option>

                  <option value="Hyderabad">
                    Hyderabad
                  </option>

                  <option value="Bengaluru">
                    Bangalore
                  </option>

                  {!["Goa", "Hyderabad", "Bengaluru"].includes(
                    formData.location_city
                  ) && (
                    <option value={formData.location_city}>
                      {formData.location_city}
                    </option>
                  )}

                </select>

              </div>

              <div>

                <label
                  htmlFor="location_area"
                  className={labelClass}
                >
                  Locality / Area *
                </label>

                <input
                  id="location_area"
                  name="location_area"
                  required
                  value={formData.location_area}
                  onChange={handleChange}
                  className={inputClass}
                />

              </div>

            </div>

            {/* Property Status and Featured Option */}

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">

              <div>

                <label
                  htmlFor="status"
                  className={labelClass}
                >
                  Property Status
                </label>

                <input
                  id="status"
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Availability status"
                />

                <p className="mt-2 text-xs text-foreground/60">
                  Enter a status supported by your database.
                </p>

              </div>

              <div className="flex items-center">

                <label className="flex w-full cursor-pointer items-center gap-4 rounded-lg border border-champagne/40 bg-background p-4">

                  <input
                    type="checkbox"
                    checked={formData.is_featured}
                    onChange={(e) =>
                      setFormData((previous) => ({
                        ...previous,
                        is_featured: e.target.checked,
                      }))
                    }
                    className="h-5 w-5 accent-[#A88A58]"
                  />

                  <span>

                    <span className="block text-sm font-medium">
                      Featured Property
                    </span>

                    <span className="mt-1 block text-xs text-foreground/60">
                      Include in homepage featured listings.
                    </span>

                  </span>

                </label>

              </div>

            </div>

            {/* Description */}

            <div>

              <label
                htmlFor="description"
                className={labelClass}
              >
                Property Description
              </label>

              <textarea
                id="description"
                name="description"
                rows={6}
                value={formData.description}
                onChange={handleChange}
                className={inputClass}
                placeholder="Property details, amenities, highlights and location advantages..."
              />

            </div>

            {/* ========================================
                MULTIPLE IMAGE MANAGEMENT
            ======================================== */}

            <div className="rounded-xl border border-border-main bg-background p-4 sm:p-6">

              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                <div>

                  <h2 className="font-serif text-2xl text-foreground">
                    Property Images
                  </h2>

                  <p className="mt-2 text-sm text-foreground/60">
                    Manage existing photos and upload additional images.
                  </p>

                </div>

                <span className="rounded-full border border-champagne/40 px-4 py-2 text-xs text-champagne">
                  {images.length} Images
                </span>

              </div>

              {/* Multiple File Input */}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageChange}
                className="hidden"
                aria-label="Upload property images"
              />

              {/* Drag and Drop Upload Area */}

              <div
                onDragOver={(e) => {
                  e.preventDefault();

                  if (!saving) {
                    setDragging(true);
                  }
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className={`rounded-xl border-2 border-dashed transition-colors ${
                  dragging
                    ? "border-champagne bg-champagne/10"
                    : "border-border-main hover:border-champagne"
                }`}
              >

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full flex-col items-center justify-center px-5 py-10 text-center"
                >

                  <svg
                    width="44"
                    height="44"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="mb-4 text-champagne"
                    aria-hidden="true"
                  >
                    <path d="M12 16V4" />
                    <path d="m7 9 5-5 5 5" />
                    <path d="M4 16v4h16v-4" />
                  </svg>

                  <span className="text-lg font-medium">
                    Add More Images
                  </span>

                  <span className="mt-2 text-sm text-foreground/60">
                    Click to browse or drag and drop multiple images.
                  </span>

                  <span className="mt-2 text-xs text-foreground/50">
                    JPG, PNG, WEBP and supported image formats
                  </span>

                  <span className="mt-5 rounded-md bg-charcoal px-6 py-3 text-xs font-semibold uppercase tracking-widest text-warm-white">
                    Browse Images
                  </span>

                </button>

              </div>

              {/* Image Gallery */}

              {images.length > 0 && (

                <div className="mt-6">

                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

                    <div>

                      <h3 className="font-medium text-foreground">
                        Image Gallery
                      </h3>

                      <p className="mt-1 text-xs text-foreground/60">
                        {existingImageCount} existing
                        {" · "}
                        {newImageCount} new
                      </p>

                    </div>

                    <button
                      type="button"
                      onClick={removeAllImages}
                      className="rounded-md border border-red-300 px-3 py-2 text-xs text-red-600 hover:bg-red-50"
                    >
                      Remove All
                    </button>

                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">

                    {images.map((image, index) => (

                      <div
                        key={image.id}
                        className="overflow-hidden rounded-lg border border-border-main bg-card"
                      >

                        {/* Image Preview */}

                        <div className="relative aspect-[4/3] overflow-hidden">

                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={image.url}
                            alt={`Property image ${index + 1}`}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />

                          {/* Image Number */}

                          <span className="absolute left-2 top-2 rounded bg-black/70 px-2 py-1 text-xs text-white">
                            {index + 1}
                          </span>

                          {/* Cover Image */}

                          {index === 0 && (

                            <span className="absolute bottom-2 left-2 rounded bg-champagne px-3 py-1 text-xs font-semibold text-charcoal">
                              COVER IMAGE
                            </span>

                          )}

                          {/* Remove Image */}

                          <button
                            type="button"
                            aria-label={`Remove image ${index + 1}`}
                            onClick={() => removeImage(image.id)}
                            className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg text-red-600 shadow-md hover:bg-red-600 hover:text-white"
                          >
                            ×
                          </button>

                        </div>

                        {/* Image Information */}

                        <div className="p-3">

                          <p className="truncate text-xs font-medium text-foreground">

                            {image.file?.name ||
                              `Existing image ${index + 1}`}

                          </p>

                          <p className="mt-1 text-xs text-foreground/50">

                            {image.file
                              ? "New image — not uploaded yet"
                              : "Already uploaded"}

                          </p>

                          {/* Image Controls */}

                          <div className="mt-3 flex flex-wrap items-center gap-2">

                            {index !== 0 && (

                              <button
                                type="button"
                                onClick={() => setCoverImage(index)}
                                className="rounded border border-champagne px-2 py-2 text-xs text-champagne hover:bg-champagne hover:text-charcoal"
                              >
                                Set Cover
                              </button>

                            )}

                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() => moveImage(index, "left")}
                              aria-label="Move image left"
                              className={controlClass}
                            >
                              ←
                            </button>

                            <button
                              type="button"
                              disabled={index === images.length - 1}
                              onClick={() => moveImage(index, "right")}
                              aria-label="Move image right"
                              className={controlClass}
                            >
                              →
                            </button>

                          </div>

                        </div>

                      </div>

                    ))}

                    {/* Add More Images Card */}

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex min-h-[180px] flex-col items-center justify-center rounded-lg border-2 border-dashed border-border-main p-5 text-champagne hover:border-champagne hover:bg-champagne/5"
                    >

                      <span className="mb-2 text-4xl">
                        +
                      </span>

                      <span className="text-sm font-medium">
                        Add More Images
                      </span>

                    </button>

                  </div>

                </div>

              )}

              <p className="mt-5 text-xs leading-relaxed text-foreground/60">
                The first image is the cover image.
                Existing images are retained unless removed.
                You can add multiple batches of images before saving.
              </p>

            </div>

          </fieldset>

          {/* ========================================
              UPLOAD PROGRESS
          ======================================== */}

          {saving && (

            <div
              aria-live="polite"
              className="mt-6 rounded-lg border border-champagne/30 bg-background p-5"
            >

              <div className="mb-3 flex items-center justify-between gap-3">

                <span className="text-sm font-medium text-foreground">
                  {uploadStatus}
                </span>

                <span className="text-sm text-champagne">
                  {progress}%
                </span>

              </div>

              <div
                role="progressbar"
                aria-label="Image upload progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                className="h-3 overflow-hidden rounded-full bg-card"
              >

                <div
                  className="h-full rounded-full bg-champagne transition-all duration-300"
                  style={{
                    width: `${progress}%`,
                  }}
                />

              </div>

              <p className="mt-3 text-xs text-foreground/60">
                Please do not close or refresh the page while saving.
              </p>

            </div>

          )}

          {/* Save and Cancel Buttons */}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">

            {!saving && (

              <Link
                href="/admin"
                className="flex items-center justify-center rounded-md border border-border-main px-8 py-4 text-sm font-medium hover:border-champagne hover:text-champagne"
              >
                Cancel
              </Link>

            )}

            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-md bg-charcoal py-4 text-sm font-semibold uppercase tracking-widest text-warm-white transition-colors hover:bg-champagne hover:text-charcoal disabled:cursor-not-allowed disabled:opacity-50"
            >

              {saving
                ? uploadStatus || "Saving Changes..."
                : "Save Property Changes"}

            </button>

          </div>

        </form>

      </div>

    </div>
  );
}
