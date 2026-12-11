
"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Builder = {
  id: string;
  name: string;
};

type PropertyImage = {
  id: string;
  file: File;
  preview: string;
};

const inputClass =
  "w-full rounded-md border border-border-main bg-background p-3 text-foreground outline-none transition-colors focus:border-champagne";

const labelClass =
  "mb-2 block text-sm font-medium text-foreground";

export default function AddProperty() {
  const router = useRouter();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrls = useRef(new Set<string>());
  const submitting = useRef(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Multiple image states

  const [images, setImages] = useState<PropertyImage[]>([]);
  const [dragging, setDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState("");

  // Builder states

  const [builders, setBuilders] = useState<Builder[]>([]);
  const [buildersLoading, setBuildersLoading] = useState(true);
  const [builderError, setBuilderError] = useState<string | null>(null);

  // Property form

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "apartment",
    listing_type: "buy",
    builder_id: "",
    price_label: "",
    bedrooms: "",
    bathrooms: "",
    area_sqft: "",
    location_city: "Goa",
    location_area: "",
    is_featured: false,
    is_trending: false,
  });

  // ========================================
  // FETCH BUILDERS
  // ========================================

  useEffect(() => {
    let cancelled = false;

    async function fetchBuilders() {
      try {
        const { data, error } = await supabase
          .from("builders")
          .select("id, name")
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true });

        if (cancelled) return;

        if (error) throw error;

        setBuilders(data ?? []);

      } catch {
        if (!cancelled) {
          setBuilderError("Unable to load builders.");
        }
      } finally {
        if (!cancelled) {
          setBuildersLoading(false);
        }
      }
    }

    fetchBuilders();

    return () => {
      cancelled = true;
    };
  }, []);

  // Release image previews when leaving the page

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

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement |
      HTMLSelectElement |
      HTMLTextAreaElement
    >
  ) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // ========================================
  // ADD MULTIPLE IMAGES
  // ========================================

  function addImages(files: FileList | File[]) {
    if (submitting.current) return;

    setError(null);

    const selectedFiles = Array.from(files);

    const validFiles = selectedFiles.filter(
      (file) => file.type.startsWith("image/")
    );

    if (validFiles.length !== selectedFiles.length) {
      setError("Non-image files were skipped.");
    }

    const newImages = validFiles.map((file) => {
      const preview = URL.createObjectURL(file);

      previewUrls.current.add(preview);

      return {
        id: crypto.randomUUID(),
        file,
        preview,
      };
    });

    // Append images instead of replacing them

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

    // Allow the same file to be selected again

    e.target.value = "";
  }

  // ========================================
  // DRAG AND DROP IMAGES
  // ========================================

  function handleDrop(
    e: React.DragEvent<HTMLDivElement>
  ) {
    e.preventDefault();
    setDragging(false);

    if (submitting.current) return;

    addImages(e.dataTransfer.files);
  }

  // ========================================
  // REMOVE INDIVIDUAL IMAGE
  // ========================================

  function removeImage(id: string) {
    if (submitting.current) return;

    const image = images.find(
      (item) => item.id === id
    );

    if (image) {
      URL.revokeObjectURL(image.preview);
      previewUrls.current.delete(image.preview);
    }

    setImages((previous) =>
      previous.filter((item) => item.id !== id)
    );
  }

  // ========================================
  // REMOVE ALL IMAGES
  // ========================================

  function removeAllImages() {
    if (submitting.current) return;

    if (!window.confirm("Remove all selected images?")) {
      return;
    }

    images.forEach((image) => {
      URL.revokeObjectURL(image.preview);
      previewUrls.current.delete(image.preview);
    });

    setImages([]);
  }

  // ========================================
  // SELECT COVER IMAGE
  // ========================================

  function setCoverImage(index: number) {
    if (submitting.current) return;

    setImages((previous) => {
      if (!previous[index]) return previous;

      const updated = [...previous];

      const [selected] = updated.splice(index, 1);

      updated.unshift(selected);

      return updated;
    });
  }

  // ========================================
  // REARRANGE IMAGE ORDER
  // ========================================

  function moveImage(
    index: number,
    direction: "left" | "right"
  ) {
    if (submitting.current) return;

    setImages((previous) => {
      const updated = [...previous];

      const newIndex =
        direction === "left"
          ? index - 1
          : index + 1;

      if (
        newIndex < 0 ||
        newIndex >= updated.length
      ) {
        return previous;
      }

      [updated[index], updated[newIndex]] = [
        updated[newIndex],
        updated[index],
      ];

      return updated;
    });
  }

  // ========================================
  // SAVE PROPERTY
  // ========================================

  const handleSubmit = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    if (
      submitting.current ||
      buildersLoading ||
      builderError
    ) {
      return;
    }

    submitting.current = true;

    setLoading(true);
    setError(null);
    setUploadProgress(0);
    setUploadStatus("Preparing property...");

    const uploadedImageUrls: string[] = [];
    const uploadedFilePaths: string[] = [];

    let propertySaved = false;

    try {
      // Verify logged-in user

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session) {
        router.push("/admin/login");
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

      // Validate builder

      if (
        formData.builder_id &&
        !builders.some(
          (builder) =>
            builder.id === formData.builder_id
        )
      ) {
        throw new Error(
          "Please select a valid builder."
        );
      }

      // Generate property slug

      const slug = formData.title
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^\w-]+/g, "");

      if (!slug) {
        throw new Error(
          "Please enter a valid property title."
        );
      }

      // ========================================
      // UPLOAD ALL PROPERTY IMAGES
      // ========================================

      const propertyFolder = crypto.randomUUID();

      for (let i = 0; i < images.length; i++) {
        const image = images[i];

        setUploadStatus(
          `Uploading image ${i + 1} of ${images.length}...`
        );

        const fileExt =
          image.file.name
            .split(".")
            .pop()
            ?.toLowerCase()
            .replace(/[^a-z0-9]/g, "") || "jpg";

        const fileName =
          `${crypto.randomUUID()}.${fileExt}`;

        const filePath =
          `${propertyFolder}/${fileName}`;

        // Upload image to Supabase Storage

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
            `Failed to upload ${image.file.name}: ${uploadError.message}`
          );
        }

        uploadedFilePaths.push(filePath);

        // Get public image URL

        const {
          data: { publicUrl },
        } = supabase.storage
          .from("property-images")
          .getPublicUrl(filePath);

        uploadedImageUrls.push(publicUrl);

        // Progress based on completed images

        setUploadProgress(
          Math.round(
            ((i + 1) / images.length) * 100
          )
        );
      }

      // ========================================
      // SAVE PROPERTY TO DATABASE
      // ========================================

      setUploadStatus("Saving property details...");

      const { error: dbError } = await supabase
        .from("properties")
        .insert([
          {
            title: formData.title.trim(),

            slug,

            description:
              formData.description.trim(),

            category: formData.category,

            listing_type: "buy",

            builder_id:
              formData.builder_id || null,

            price_label:
              formData.price_label.trim(),

            bedrooms:
              parseInt(formData.bedrooms, 10) || 0,

            bathrooms:
              parseInt(formData.bathrooms, 10) || 0,

            area_sqft:
              parseInt(formData.area_sqft, 10) || 0,

            location_city:
              formData.location_city,

            location_area:
              formData.location_area.trim(),

            // Save every image URL.
            // First image is the cover image.

            images: uploadedImageUrls,
            is_featured: formData.is_featured,
            is_trending: formData.is_trending,
          },
        ]);

      if (dbError) throw dbError;

      propertySaved = true;

      setUploadProgress(100);

      setUploadStatus(
        "Property saved successfully!"
      );

      router.push("/admin");
      router.refresh();

    } catch (err: unknown) {
      let cleanupFailed = false;

      // Remove uploaded files if saving fails

      if (
        !propertySaved &&
        uploadedFilePaths.length > 0
      ) {
        try {
          const { error: cleanupError } =
            await supabase.storage
              .from("property-images")
              .remove(uploadedFilePaths);

          cleanupFailed = !!cleanupError;
        } catch {
          cleanupFailed = true;
        }
      }

      const message =
        err instanceof Error
          ? err.message
          : typeof err === "object" &&
              err !== null &&
              "message" in err
            ? String(err.message)
            : "Unable to save property.";

      setError(
        cleanupFailed
          ? `${message} Some uploaded files could not be cleaned up. Check Supabase Storage.`
          : message
      );

      setUploadStatus("");
      setUploadProgress(0);

    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  // ========================================
  // TOTAL IMAGE SIZE
  // ========================================

  const totalImageSize = images.reduce(
    (total, image) => total + image.file.size,
    0
  );

  const totalSizeMB = (
    totalImageSize / (1024 * 1024)
  ).toFixed(2);

  // ========================================
  // PAGE DESIGN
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
              Add New Property
            </h1>

            <p className="mt-2 text-sm text-foreground/60">
              Create and publish a new property listing.
            </p>

          </div>

          {!loading && (
            <Link
              href="/admin"
              className="rounded-md border border-border-main px-4 py-2 text-sm hover:border-champagne hover:text-champagne"
            >
              Cancel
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
            disabled={loading}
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
                  type="text"
                  name="title"
                  required
                  value={formData.title}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="e.g. Prestige Ocean Towers"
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
                  <option value="apartment">
                    Apartment
                  </option>

                  <option value="villa">
                    Luxury Villa
                  </option>

                  <option value="independent_house">
                    Independent House
                  </option>

                  <option value="plot">
                    Residential Plot
                  </option>

                  <option value="commercial">
                    Commercial
                  </option>

                  <option value="new_project">
                    New Project
                  </option>
                </select>
              </div>

            </div>

            {/* Builder Selection */}

            <div className="rounded-lg border border-champagne/40 bg-background p-5">

              <h2 className="mb-2 font-serif text-xl text-foreground">
                Builder / Developer
              </h2>

              <p className="mb-4 text-sm text-foreground/60">
                Associate this property with a builder.
              </p>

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
                disabled={
                  buildersLoading ||
                  !!builderError
                }
                className={inputClass}
              >

                <option value="">
                  {buildersLoading
                    ? "Loading builders..."
                    : "No Builder / Independent Property"}
                </option>

                {builders.map((builder) => (
                  <option
                    key={builder.id}
                    value={builder.id}
                  >
                    {builder.name}
                  </option>
                ))}

              </select>

              {builderError ? (
                <p className="mt-3 text-sm text-red-600">
                  {builderError}
                </p>
              ) : (
                <p className="mt-3 text-xs text-foreground/60">
                  {builders.length} active builders available
                </p>
              )}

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
                  type="text"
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

                <select
                  id="listing_type"
                  value="buy"
                  disabled
                  className={inputClass}
                >
                  <option value="buy">
                    For Sale (Buy)
                  </option>
                </select>

              </div>

            </div>

            {/* Property Specifications */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

              <div>

                <label
                  htmlFor="bedrooms"
                  className={labelClass}
                >
                  Bedrooms
                </label>

                <input
                  id="bedrooms"
                  type="number"
                  name="bedrooms"
                  min="0"
                  step="1"
                  value={formData.bedrooms}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="3"
                />

              </div>

              <div>

                <label
                  htmlFor="bathrooms"
                  className={labelClass}
                >
                  Bathrooms
                </label>

                <input
                  id="bathrooms"
                  type="number"
                  name="bathrooms"
                  min="0"
                  step="1"
                  value={formData.bathrooms}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="3"
                />

              </div>

              <div>

                <label
                  htmlFor="area_sqft"
                  className={labelClass}
                >
                  Area (sq.ft)
                </label>

                <input
                  id="area_sqft"
                  type="number"
                  name="area_sqft"
                  min="0"
                  step="1"
                  value={formData.area_sqft}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="2500"
                />

              </div>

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
                  type="text"
                  name="location_area"
                  required
                  value={formData.location_area}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="e.g. Kokapet"
                />

              </div>

            </div>

            {/* Property Visibility */}
            <div className="rounded-xl border border-border-main bg-background p-5 sm:p-6">
              <h2 className="font-serif text-2xl font-semibold text-brand-navy">Property Visibility</h2>
              <p className="mb-6 mt-2 text-sm text-muted">Choose where this property appears on the homepage.</p>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {([
                  { key: "is_featured", title: "Featured Property", description: "Display in the Featured Properties section.", active: "border-brand-green-dark bg-green-50" },
                  { key: "is_trending", title: "Trending Property", description: "Display in the Trending Properties gallery under its selected city.", active: "border-[#D4B800] bg-yellow-50" },
                ] as const).map((option) => (
                  <label key={option.key} className={`flex cursor-pointer items-start gap-4 rounded-xl border p-5 transition-colors ${formData[option.key] ? option.active : "border-border-main bg-white hover:border-brand-green-dark"}`}>
                    <input type="checkbox" name={option.key} checked={formData[option.key]} onChange={(e) => {
                      const checked = e.target.checked;
                      setFormData((previous) => ({ ...previous, [option.key]: checked }));
                    }} className="mt-1 h-5 w-5 shrink-0 accent-[#087D23]" />
                    <span>
                      <span className="block font-semibold text-brand-navy">{option.title}</span>
                      <span className="mt-2 block text-sm leading-relaxed text-muted">{option.description}</span>
                    </span>
                  </label>
                ))}
              </div>
              <p className="mt-5 text-xs leading-relaxed text-muted">Enable either, both, or neither. These settings do not remove the property from regular listings.</p>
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
                placeholder="Enter property details, amenities, project highlights and location advantages..."
              />

            </div>

            {/* ========================================
                MULTIPLE IMAGE UPLOAD SECTION
            ======================================== */}

            <div className="rounded-xl border border-border-main bg-background p-4 sm:p-6">

              {/* Image Section Header */}

              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                <div>

                  <h2 className="font-serif text-2xl text-foreground">
                    Property Images
                  </h2>

                  <p className="mt-2 text-sm text-foreground/60">
                    Upload elevations, interiors,
                    amenities and floor plans.
                  </p>

                </div>

                <div className="rounded-full border border-champagne/40 px-4 py-2 text-xs font-medium text-champagne">
                  {images.length} Images
                </div>

              </div>

              {/* Hidden Multiple File Input */}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageChange}
                className="hidden"
                aria-label="Select property images"
              />

              {/* Drag and Drop Upload Area */}

              <div
                onDragOver={(e) => {
                  e.preventDefault();

                  if (!loading) {
                    setDragging(true);
                  }
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className={`rounded-xl border-2 border-dashed transition-all duration-300 ${
                  dragging
                    ? "border-champagne bg-champagne/10"
                    : "border-border-main hover:border-champagne hover:bg-champagne/5"
                }`}
              >

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full cursor-pointer flex-col items-center justify-center px-5 py-10 text-center"
                >

                  <svg
                    width="48"
                    height="48"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="mb-4 text-champagne"
                    aria-hidden="true"
                  >
                    <path d="M12 16V4" />
                    <path d="m7 9 5-5 5 5" />
                    <path d="M4 16v4h16v-4" />
                  </svg>

                  <h3 className="text-lg font-medium text-foreground">
                    Click to upload or drag and drop
                  </h3>

                  <p className="mt-2 text-sm text-foreground/60">
                    Select multiple images at once
                  </p>

                  <p className="mt-2 text-xs text-foreground/50">
                    JPG, PNG, WEBP and supported image formats
                  </p>

                  <span className="mt-5 rounded-md bg-charcoal px-6 py-3 text-xs font-semibold uppercase tracking-widest text-warm-white">
                    Browse Images
                  </span>

                </button>

              </div>

              {/* Image Preview Gallery */}

              {images.length > 0 && (

                <div className="mt-6">

                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

                    <div>

                      <h3 className="font-medium text-foreground">
                        Selected Images
                      </h3>

                      <p className="mt-1 text-xs text-foreground/60">
                        {images.length} images · {totalSizeMB} MB
                      </p>

                    </div>

                    <button
                      type="button"
                      onClick={removeAllImages}
                      className="rounded-md border border-red-300 px-3 py-2 text-xs text-red-600 transition-colors hover:bg-red-50"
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
                            src={image.preview}
                            alt={`Property preview ${index + 1}`}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />

                          {/* Image Number */}

                          <span className="absolute left-2 top-2 rounded bg-black/70 px-2 py-1 text-xs text-white">
                            {index + 1}
                          </span>

                          {/* Cover Image Badge */}

                          {index === 0 && (
                            <span className="absolute bottom-2 left-2 rounded bg-champagne px-3 py-1 text-xs font-semibold text-charcoal">
                              COVER IMAGE
                            </span>
                          )}

                          {/* Remove Button */}

                          <button
                            type="button"
                            onClick={() => removeImage(image.id)}
                            aria-label={`Remove image ${index + 1}`}
                            className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg text-red-600 shadow-md hover:bg-red-600 hover:text-white"
                          >
                            ×
                          </button>

                        </div>

                        {/* Image Details */}

                        <div className="p-3">

                          <p
                            title={image.file.name}
                            className="truncate text-xs font-medium text-foreground"
                          >
                            {image.file.name}
                          </p>

                          <p className="mt-1 text-xs text-foreground/50">
                            {(image.file.size / (1024 * 1024)).toFixed(2)} MB
                          </p>

                          {/* Image Controls */}

                          <div className="mt-3 flex flex-wrap items-center gap-2">

                            {index !== 0 && (
                              <button
                                type="button"
                                onClick={() => setCoverImage(index)}
                                className="rounded border border-champagne px-2 py-1.5 text-xs text-champagne hover:bg-champagne hover:text-charcoal"
                              >
                                Set Cover
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() => moveImage(index, "left")}
                              aria-label="Move image left"
                              className="rounded border border-border-main px-3 py-1.5 text-sm hover:border-champagne disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              ←
                            </button>

                            <button
                              type="button"
                              disabled={index === images.length - 1}
                              onClick={() => moveImage(index, "right")}
                              aria-label="Move image right"
                              className="rounded border border-border-main px-3 py-1.5 text-sm hover:border-champagne disabled:cursor-not-allowed disabled:opacity-30"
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
                      className="flex min-h-[180px] flex-col items-center justify-center rounded-lg border-2 border-dashed border-border-main p-5 text-champagne transition-colors hover:border-champagne hover:bg-champagne/5"
                    >

                      <span className="mb-2 text-4xl">
                        +
                      </span>

                      <span className="text-sm font-medium">
                        Add More Images
                      </span>

                    </button>

                  </div>

                  <p className="mt-5 text-xs leading-relaxed text-foreground/60">
                    The first image is saved as the cover image.
                    Use the arrow buttons to rearrange the gallery.
                    You can add more images whenever needed before saving.
                  </p>

                </div>

              )}

            </div>

          </fieldset>

          {/* ========================================
              UPLOAD PROGRESS
          ======================================== */}

          {loading && (

            <div
              aria-live="polite"
              className="mt-6 rounded-lg border border-champagne/30 bg-background p-5"
            >

              <div className="mb-3 flex items-center justify-between gap-3">

                <p className="text-sm font-medium text-foreground">
                  {uploadStatus}
                </p>

                <span className="text-sm font-semibold text-champagne">
                  {uploadProgress}%
                </span>

              </div>

              <div
                role="progressbar"
                aria-label="Image upload progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={uploadProgress}
                className="h-3 overflow-hidden rounded-full bg-card"
              >

                <div
                  className="h-full rounded-full bg-champagne transition-all duration-500"
                  style={{
                    width: `${uploadProgress}%`,
                  }}
                />

              </div>

              <p className="mt-3 text-xs text-foreground/60">
                Please do not close or refresh this page while uploading.
              </p>

            </div>

          )}

          {/* Save Property Button */}

          <button
            type="submit"
            disabled={
              loading ||
              buildersLoading ||
              !!builderError
            }
            className="mt-8 w-full rounded-md bg-charcoal py-4 text-sm font-semibold uppercase tracking-widest text-warm-white transition-all duration-300 hover:bg-champagne hover:text-charcoal disabled:cursor-not-allowed disabled:opacity-50"
          >

            {loading
              ? uploadStatus || "Saving Property..."
              : buildersLoading
                ? "Loading Builders..."
                : `Save Property${images.length ? ` (${images.length} Images)` : ""}`}

          </button>

        </form>

      </div>

    </div>
  );
}
