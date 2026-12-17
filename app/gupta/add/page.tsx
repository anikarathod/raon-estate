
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
  const brochureInputRef = useRef<HTMLInputElement>(null);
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

  const [amenities, setAmenities] = useState("");
  const [sellingPoints, setSellingPoints] = useState("");
  const [highlights, setHighlights] = useState<{id:string; label:string; value:string}[]>([]);
  const [nearby, setNearby] = useState<{id:string; name:string; distance:string; category:string}[]>([]);
  const [plans, setPlans] = useState<{id:string; configuration:string; area:string; price:string; description:string; file:File|null}[]>([]);
  const [brochures, setBrochures] = useState<{id:string; name:string; file:File}[]>([]);
  const lines = (value:string) => [...new Set(value.split("\n").map(v=>v.trim()).filter(Boolean))];
  // Property form

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "apartment",
    listing_type: "buy",
    builder_id: "",
    price_label: "",
    configuration: "",
    min_area_sqft: "",
    max_area_sqft: "",
    project_area: "",
    total_towers: "",
    handover: "",
    total_floors: "",
    total_units: "",
    clubhouse_area: "",
    open_space: "",
    location_city: "Goa",
    location_area: "",
    address: "",
    latitude: "",
    longitude: "",
    rera_number: "",
    status: "available",
    possession_status: "",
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

  function validPdf(file: File) {
    return file.type === "application/pdf" && /\.pdf$/i.test(file.name) && file.size > 0 && file.size <= 50 * 1024 * 1024;
  }

  function addBrochures(files: FileList | File[]) {
    if (submitting.current) return;
    const selected = Array.from(files);
    if (selected.some(file => !validPdf(file))) {
      setError("Choose non-empty PDF files up to 25 MB each.");
      return;
    }
    setError(null);
    setBrochures(old => [...old, ...selected.map(file => ({id:crypto.randomUUID(), name:file.name.replace(/\.pdf$/i, "").slice(0,150), file}))]);
  }

  function moveBrochure(index: number, offset: number) {
    setBrochures(old => {
      const next = [...old];
      const target = index + offset;
      if (target < 0 || target >= next.length) return old;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function previewBrochure(file: File) {
    const url = URL.createObjectURL(file);
    window.open(url, "_blank", "noopener,noreferrer");
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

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
    let insertStarted = false;
    const extraUploads: {bucket:string; path:string}[] = [];

    try {
      // Verify logged-in user

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session) {
        router.push("/gupta/login");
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

      const minArea = formData.min_area_sqft.trim() ? Number(formData.min_area_sqft) : null;
      const maxArea = formData.max_area_sqft.trim() ? Number(formData.max_area_sqft) : null;
      const towerInput = formData.total_towers.trim() ? Number(formData.total_towers) : null;
      if ([minArea, maxArea].some(n => n !== null && (!Number.isSafeInteger(n) || n <= 0 || n > 2147483647)) ||
          (minArea !== null && maxArea !== null && maxArea < minArea)) {
        throw new Error("Enter a valid size. Maximum size cannot be smaller than minimum size.");
      }
      if (towerInput !== null && (!Number.isSafeInteger(towerInput) || towerInput < 0 || towerInput > 2147483647)) {
        throw new Error("Enter a valid tower count, 0 for no towers, or leave it blank.");
      }
      // An empty value or zero means towers are not applicable.
      const towers = towerInput === 0 ? null : towerInput;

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
      const latitude = formData.latitude.trim() ? Number(formData.latitude) : null;
      const longitude = formData.longitude.trim() ? Number(formData.longitude) : null;
      if ((latitude === null) !== (longitude === null) || (latitude !== null && (!Number.isFinite(latitude) || Math.abs(latitude)>90)) || (longitude !== null && (!Number.isFinite(longitude) || Math.abs(longitude)>180))) throw new Error("Enter valid latitude and longitude together.");
      if (highlights.some(h=>!h.label.trim() || !h.value.trim())) throw new Error("Complete or remove unfinished highlights.");
      if (nearby.some(n=>!n.name.trim() || !n.distance.trim())) throw new Error("Complete or remove unfinished landmarks.");
      if (plans.some(p=>!p.configuration.trim() || !p.file)) throw new Error("Each floor plan needs a configuration and image.");
      for (const p of plans) if (p.file && (!["image/jpeg","image/png","image/webp"].includes(p.file.type) || p.file.size>10*1024*1024)) throw new Error("Floor plans must be JPG, PNG or WebP, up to 10 MB.");
      if (brochures.some(b => !validPdf(b.file) || !b.name.trim() || b.name.trim().length > 150)) throw new Error("Each brochure needs a name and a valid PDF up to 25 MB.");
      const totalFiles = images.length + plans.length + brochures.length;
      let completed = 0;
      const progress = () => {
        completed++;
        setUploadProgress(Math.round(completed / Math.max(totalFiles, 1) * 95));
        setUploadStatus(`Uploaded ${completed} of ${totalFiles} files...`);
      };

      // Optimize photographs only; preserve floor plans and PDFs exactly.
      async function optimizeImage(file: File): Promise<File> {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size < 500 * 1024) return file;
        let bitmap: ImageBitmap | undefined;
        const canvas = document.createElement('canvas');
        try {
          bitmap = await createImageBitmap(file);
          const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
          canvas.width = Math.max(1, Math.round(bitmap.width * scale));
          canvas.height = Math.max(1, Math.round(bitmap.height * scale));
          const context = canvas.getContext('2d');
          if (!context) return file;
          context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
          const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', 0.88));
          if (!blob || blob.type !== 'image/webp' || blob.size >= file.size) return file;
          return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' });
        } catch {
          return file;
        } finally {
          bitmap?.close();
          canvas.width = canvas.height = 0;
        }
      }

      async function uploadExtra(bucket: string, file: File) {
        const ext = file.type === 'application/pdf' ? 'pdf' : file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
        const path = `${propertyFolder}/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
        if (error) throw new Error(`${file.name}: ${error.message}`);
        extraUploads.push({ bucket, path });
        progress();
        return bucket === 'property-brochures' || bucket === 'floor-plans'
          ? path
          : supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
      }

      const floorPlans: { id: string; configuration: string; area: string; price: string; description: string; image: string }[] = [];
      const savedBrochures: {id:string; name:string; path:string}[] = [];
      const jobs: (() => Promise<void>)[] = [
        ...images.map((image, index) => async () => {
          const file = await optimizeImage(image.file);
          const ext = file.type === 'image/webp' ? 'webp' : file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
          const path = `${propertyFolder}/${crypto.randomUUID()}.${ext}`;
          const { error } = await supabase.storage.from('property-images').upload(path, file, { cacheControl: '3600', contentType: file.type, upsert: false });
          if (error) throw new Error(`Failed to upload ${image.file.name}: ${error.message}`);
          uploadedFilePaths.push(path);
          uploadedImageUrls[index] = supabase.storage.from('property-images').getPublicUrl(path).data.publicUrl;
          progress();
        }),
        ...plans.map((plan, index) => async () => {
          const image = await uploadExtra('floor-plans', plan.file!);
          floorPlans[index] = { id: plan.id, configuration: plan.configuration.trim(), area: plan.area.trim(), price: plan.price.trim(), description: plan.description.trim(), image };
        }),
      ];
      brochures.forEach((brochure, index) => {
        jobs.push(async () => {
          const path = await uploadExtra('property-brochures', brochure.file);
          savedBrochures[index] = {id:brochure.id, name:brochure.name.trim(), path};
        });
      });
      setUploadStatus(`Optimizing and uploading ${totalFiles} files...`);
      // Wait for every in-flight upload before cleanup; never exceed three.
      let cursor = 0;
      let failed = false;
      let failure: unknown;
      async function worker() {
        while (!failed && cursor < jobs.length) {
          const job = jobs[cursor++];
          try { await job(); }
          catch (error) { if (!failed) { failed = true; failure = error; } }
        }
      }
      await Promise.all(Array.from({ length: Math.min(3, jobs.length) }, () => worker()));
      if (failed) throw failure;
      setUploadStatus("Saving property details...");
      insertStarted = true;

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

            bedrooms: 0,
            bathrooms: 0,
            area_sqft: minArea ?? 0,
            configuration: formData.configuration.trim() || null,
            min_area_sqft: minArea,
            max_area_sqft: maxArea,
            project_area: formData.project_area.trim() || null,
            total_towers: towers,
            handover: formData.handover.trim() || null,
            total_floors: formData.total_floors.trim() || null,
            total_units: formData.total_units.trim() || null,
            clubhouse_area: formData.clubhouse_area.trim() || null,
            open_space: formData.open_space.trim() || null,

            location_city:
              formData.location_city,

            location_area:
              formData.location_area.trim(),

            // Save every image URL.
            // First image is the cover image.

            images: uploadedImageUrls,
            address: formData.address.trim() || null,
            latitude, longitude,
            rera_number: formData.rera_number.trim() || null,
            status: formData.status.trim().toLowerCase() || "available",
            possession_status: formData.possession_status || null,
            amenities: lines(amenities),
            selling_points: lines(sellingPoints),
            highlights: highlights.map(({label,value})=>({label:label.trim(),value:value.trim()})),
            nearby_places: nearby.map(({name,distance,category})=>({name:name.trim(),distance:distance.trim(),category:category.trim()})),
            floor_plans: floorPlans,
            brochure_url: savedBrochures[0]?.path ?? null,
            brochures: savedBrochures,
            is_featured: formData.is_featured,
            is_trending: formData.is_trending,
          },
        ]);

      if (dbError) { insertStarted = false; throw dbError; }

      propertySaved = true;

      setUploadProgress(100);

      setUploadStatus(
        "Property saved successfully!"
      );

      router.push("/gupta");
      router.refresh();

    } catch (err: unknown) {
      let cleanupFailed = false;
      if (!propertySaved && !insertStarted) {
        for (const {bucket,path} of extraUploads) {
          try { const {error} = await supabase.storage.from(bucket).remove([path]); if(error) cleanupFailed=true; } catch { cleanupFailed=true; }
        }
      }

      // Remove uploaded files if saving fails

      if (
        !propertySaved && !insertStarted &&
        uploadedFilePaths.length > 0
      ) {
        try {
          const { error: cleanupError } =
            await supabase.storage
              .from("property-images")
              .remove(uploadedFilePaths);

          cleanupFailed = cleanupFailed || !!cleanupError;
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
          : insertStarted && !propertySaved ? `${message} Check the dashboard before retrying; the save outcome is uncertain.` : message
      );

      setUploadStatus("");
      setUploadProgress(0);
      window.scrollTo({ top: 0, behavior: "smooth" });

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
              href="/gupta"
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

            <section className="rounded-xl border border-border-main bg-background p-5 space-y-4"><h2 className="font-serif text-2xl">01. Basic Property Information</h2>{/* Property Title and Category */}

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

            <label className={labelClass}>RERA Number<input name="rera_number" type="text" value={formData.rera_number} onChange={handleChange} className={inputClass} placeholder="" /></label></section>
<section className="rounded-xl border border-border-main bg-background p-5 space-y-4"><h2 className="font-serif text-2xl">02. Location Details</h2>{/* Location */}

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

            <label className={labelClass}>Full Address<input name="address" type="text" value={formData.address} onChange={handleChange} className={inputClass} placeholder="" /></label><div className="grid gap-4 sm:grid-cols-2"><label className={labelClass}>Latitude<input name="latitude" type="text" value={formData.latitude} onChange={handleChange} className={inputClass} placeholder="" /></label><label className={labelClass}>Longitude<input name="longitude" type="text" value={formData.longitude} onChange={handleChange} className={inputClass} placeholder="" /></label></div></section>
<section className="rounded-xl border border-border-main bg-background p-5 space-y-4"><h2 className="font-serif text-2xl">03. Pricing & Configuration</h2>{/* Price and Listing Type */}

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

            <label className={labelClass}>BHK Configuration<input name="configuration" type="text" value={formData.configuration} onChange={handleChange} className={inputClass} placeholder="3 & 4 BHK" /></label><div className="grid gap-4 sm:grid-cols-2"><label className={labelClass}>Minimum Size (SFT)<input name="min_area_sqft" type="number" min="1" step="1" value={formData.min_area_sqft} onChange={handleChange} className={inputClass} placeholder="2067" /></label><label className={labelClass}>Maximum Size (SFT)<input name="max_area_sqft" type="number" min="1" step="1" value={formData.max_area_sqft} onChange={handleChange} className={inputClass} placeholder="3164" /></label></div></section>
<section className="rounded-xl border border-border-main bg-background p-5 space-y-4"><h2 className="font-serif text-2xl">04. Project Specifications</h2><p className="text-sm text-muted">Project details are optional. Leave any unknown or non-applicable specification blank.</p><div className="grid gap-4 sm:grid-cols-2"><label className={labelClass}>Total Project Area<input name="project_area" type="text" value={formData.project_area} onChange={handleChange} className={inputClass} placeholder="4.5 Acres" /></label><label className={labelClass}>Total Towers<input name="total_towers" type="number" min="0" max="2147483647" step="1" value={formData.total_towers} onChange={handleChange} className={inputClass} placeholder="Optional" /></label><label className={labelClass}>Total Floors<input name="total_floors" type="text" value={formData.total_floors} onChange={handleChange} className={inputClass} placeholder="G + 35" /></label><label className={labelClass}>Total Units<input name="total_units" type="text" value={formData.total_units} onChange={handleChange} className={inputClass} placeholder="156" /></label><label className={labelClass}>Clubhouse Area<input name="clubhouse_area" type="text" value={formData.clubhouse_area} onChange={handleChange} className={inputClass} placeholder="50,000 SFT" /></label><label className={labelClass}>Open Space<input name="open_space" type="text" value={formData.open_space} onChange={handleChange} className={inputClass} placeholder="70%" /></label><label className={labelClass}>Expected Handover<input name="handover" type="text" value={formData.handover} onChange={handleChange} className={inputClass} placeholder="December 2030" /></label><label className={labelClass}>Listing Status<select name="status" value={formData.status} onChange={handleChange} className={inputClass}><option value="available">Available</option><option value="sold">Sold</option><option value="upcoming">Upcoming</option></select></label><label className={labelClass}>Possession status<select name="possession_status" value={formData.possession_status} onChange={handleChange} className={inputClass}><option value="">Not specified</option><option value="ready_to_move">Ready to move</option><option value="under_construction">Under construction</option><option value="new_launch">New launch</option><option value="pre_launch">Pre-launch</option><option value="upcoming">Upcoming</option></select></label></div></section>
<section className="rounded-xl border border-border-main bg-background p-5 space-y-4"><h2 className="font-serif text-2xl">05. Description</h2>{/* Description */}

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

            </section>
<section className="rounded-xl border border-border-main bg-background p-5 space-y-4">
              <h2 className="font-serif text-2xl">Project Highlights</h2>
              {highlights.map(h=><div key={h.id} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">{(["label","value"] as const).map(k=><input key={k} aria-label={`Highlight ${k}`} placeholder={k==="label"?"e.g. Towers":"e.g. 5"} className={inputClass} value={h[k]} onChange={e=>setHighlights(old=>old.map(x=>x.id===h.id?{...x,[k]:e.target.value}:x))}/>)}<button type="button" className="text-red-600" onClick={()=>setHighlights(old=>old.filter(x=>x.id!==h.id))}>Remove</button></div>)}
              <button type="button" className="btn-outline" onClick={()=>setHighlights(old=>[...old,{id:crypto.randomUUID(),label:"",value:""}])}>+ Add Highlight</button>
            </section><section className="rounded-xl border border-border-main bg-background p-5 space-y-4">
              <h2 className="font-serif text-2xl">Amenities</h2>
              <label className={labelClass}>Amenities (one per line)<textarea rows={5} className={inputClass} value={amenities} onChange={e=>setAmenities(e.target.value)} placeholder={"Swimming Pool\nGym\nClubhouse"}/></label>
              
            </section>{/* ========================================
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
                    JPG, PNG, WEBP and supported image formats · Large photos optimized automatically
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
                            <span className="absolute bottom-2 left-2 rounded bg-champagne px-3 py-1 text-xs font-semibold text-white">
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
                                className="rounded border border-champagne px-2 py-1.5 text-xs text-champagne hover:bg-champagne hover:text-white"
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

            <section className="rounded-xl border border-border-main bg-background p-5 space-y-4">
              <h2 className="font-serif text-2xl">Floor Plans</h2>
              {plans.map((p,i)=><div key={p.id} className="rounded-lg border border-border-main bg-card p-4 space-y-3"><div className="flex justify-between"><h3>Floor Plan {i+1}</h3><button type="button" className="text-red-600" onClick={()=>setPlans(old=>old.filter(x=>x.id!==p.id))}>Remove</button></div><div className="grid gap-3 sm:grid-cols-2">{(["configuration","area","price","description"] as const).map(k=><label key={k} className={labelClass}>{k}<input className={inputClass} value={p[k]} onChange={e=>setPlans(old=>old.map(x=>x.id===p.id?{...x,[k]:e.target.value}:x))}/></label>)}</div><label className={labelClass}>Plan image (JPG, PNG, WebP; max 10 MB)<input type="file" accept="image/jpeg,image/png,image/webp" className={inputClass} onChange={e=>{const file=e.target.files?.[0]??null;setPlans(old=>old.map(x=>x.id===p.id?{...x,file}:x));}}/></label></div>)}
              <button type="button" className="btn-outline" onClick={()=>setPlans(old=>[...old,{id:crypto.randomUUID(),configuration:"",area:"",price:"",description:"",file:null}])}>+ Add Floor Plan</button>
            </section><section className="rounded-xl border border-border-main bg-background p-5 space-y-4">
              <h2 className="font-serif text-2xl">Project Brochures</h2>
              <p className="text-sm text-foreground/60">Upload multiple official project PDFs (optional).</p>
              <input ref={brochureInputRef} type="file" multiple accept="application/pdf,.pdf" className="hidden" aria-label="Choose PDF brochures" onChange={e=>{if(e.target.files) addBrochures(e.target.files); e.target.value="";}} />
              <div className="rounded-xl border-2 border-dashed border-border-main p-6 text-center hover:border-champagne" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault(); addBrochures(e.dataTransfer.files);}}>
                <p className="font-medium">Drag &amp; drop your brochures here</p>
                <p className="mt-2 text-xs text-foreground/60">PDF only · Maximum 25 MB per file</p>
                <button type="button" onClick={()=>brochureInputRef.current?.click()} className="mt-4 rounded-lg bg-[#087D23] px-5 py-3 text-sm font-semibold text-white hover:bg-[#06651C]">{brochures.length ? "+ Add Another Brochure" : "Choose PDF Brochures"}</button>
              </div>
              {brochures.map((b,i)=><div key={b.id} className="space-y-3 rounded-lg border border-border-main bg-card p-4">
                <div className="flex justify-between gap-3"><h3>Brochure {i+1}</h3><button type="button" className="text-red-600" onClick={()=>setBrochures(old=>old.filter(x=>x.id!==b.id))}>Remove</button></div>
                <label className={labelClass}>Brochure Name<input className={inputClass} required maxLength={150} value={b.name} onChange={e=>setBrochures(old=>old.map(x=>x.id===b.id?{...x,name:e.target.value}:x))}/></label>
                <p className="break-all text-sm">{b.file.name} · {(b.file.size/1048576).toFixed(2)} MB</p>
                <div className="flex flex-wrap gap-3 items-center">
                  <button type="button" className="btn-outline" onClick={()=>previewBrochure(b.file)}>Preview PDF</button>
                  <label className="cursor-pointer text-sm underline">Replace PDF<input type="file" accept="application/pdf,.pdf" className="sr-only" onChange={e=>{const file=e.target.files?.[0]; e.target.value=""; if(!file)return; if(!validPdf(file)){setError("Choose a PDF up to 25 MB.");return;} setError(null);setBrochures(old=>old.map(x=>x.id===b.id?{...x,file}:x));}}/></label>
                  <button type="button" className="btn-outline disabled:opacity-40" disabled={i===0} onClick={()=>moveBrochure(i,-1)}>Move up</button>
                  <button type="button" className="btn-outline disabled:opacity-40" disabled={i===brochures.length-1} onClick={()=>moveBrochure(i,1)}>Move down</button>
                </div>
              </div>)}
              <div className="rounded-lg border border-[#087D23]/20 bg-[#E3F6E7] p-4 text-[#1D1945]"><p className="text-sm font-semibold">Protected Brochure Access</p><p className="mt-1 text-xs leading-relaxed">PDFs are stored privately. Customers must submit their contact details to unlock the brochures.</p></div>
            </section><section className="rounded-xl border border-border-main bg-background p-5 space-y-4">
              <h2 className="font-serif text-2xl">Nearby Landmarks</h2>
              {nearby.map(n=><div key={n.id} className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">{(["name","distance","category"] as const).map(k=><input key={k} aria-label={`Landmark ${k}`} placeholder={k} className={inputClass} value={n[k]} onChange={e=>setNearby(old=>old.map(x=>x.id===n.id?{...x,[k]:e.target.value}:x))}/>)}<button type="button" className="text-red-600" onClick={()=>setNearby(old=>old.filter(x=>x.id!==n.id))}>Remove</button></div>)}
              <button type="button" className="btn-outline" onClick={()=>setNearby(old=>[...old,{id:crypto.randomUUID(),name:"",distance:"",category:""}])}>+ Add Landmark</button>
            </section><section className="rounded-xl border border-border-main bg-background p-5 space-y-4"><h2 className="font-serif text-2xl">Key Selling Points</h2><label className={labelClass}>Unique selling points (one per line)<textarea rows={4} className={inputClass} value={sellingPoints} onChange={e=>setSellingPoints(e.target.value)}/></label></section>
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
                aria-label="File upload progress"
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
            className="mt-8 w-full rounded-md bg-charcoal py-4 text-sm font-semibold uppercase tracking-widest text-warm-white transition-all duration-300 hover:bg-champagne hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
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
