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

type FloorPlan = {
  id: string;
  configuration: string;
  area: string;
  price: string;
  description: string;
  image: string;
  file?: File;
};

type Highlight = {
  label: string;
  value: string;
  icon?: string;
};

type NearbyPlace = {
  name: string;
  distance: string;
  category?: string;
};

type UploadedFile = {
  bucket: string;
  path: string;
};

const inputClass =
  "w-full min-w-0 rounded-lg border border-border-main bg-white px-4 py-3 text-sm text-brand-navy outline-none transition-colors placeholder:text-muted focus:border-brand-green-dark focus:ring-1 focus:ring-brand-green-dark";

const labelClass =
  "block text-sm font-medium text-brand-navy";

const sectionClass =
  "rounded-xl border border-border-main bg-white p-5 sm:p-7";

const actionClass =
  "rounded-lg border border-brand-green-dark px-4 py-3 text-sm font-medium text-brand-green-dark hover:bg-green-50";

const removeClass =
  "rounded-lg border border-red-200 px-4 py-2 text-sm text-red-600 hover:bg-red-50";

const controlClass =
  "rounded-lg border border-border-main px-3 py-2 text-xs hover:border-brand-green-dark hover:text-brand-green-dark disabled:opacity-30";

const categories = [
  { value: "apartment", label: "Apartment" },
  { value: "villa", label: "Luxury Villa" },
  { value: "independent_house", label: "Independent House" },
  { value: "plot", label: "Residential Plot" },
  { value: "commercial", label: "Commercial Property" },
  { value: "new_project", label: "New Project" },
];

const cities = [
  { value: "Hyderabad", label: "Hyderabad" },
  { value: "Goa", label: "Goa" },
  { value: "Bengaluru", label: "Bangalore" },
];

const amenityOptions = [
  "Swimming Pool",
  "Gymnasium",
  "Clubhouse",
  "Landscaped Gardens",
  "Children's Play Area",
  "Indoor Games",
  "Outdoor Sports",
  "Jogging Track",
  "Yoga Deck",
  "Spa",
  "24/7 Security",
  "CCTV Surveillance",
  "Power Backup",
  "Covered Parking",
  "Visitor Parking",
  "EV Charging",
  "Lift",
  "Gated Community",
  "Multipurpose Hall",
  "Tennis Court",
  "Basketball Court",
  "Badminton Court",
  "Pet Park",
  "Mini Theatre",
  "Co-working Space",
  "Senior Citizen Area",
  "Library",
  "Amphitheatre",
  "Kids Pool",
  "Rainwater Harvesting",
  "Intercom",
  "Private Garden",
];

const allowedPlanTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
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
  location_city: "Hyderabad",
  location_area: "",
  status: "",
  is_featured: false,
  is_trending: false,
  address: "",
  rera_number: "",
  latitude: "",
  longitude: "",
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

function str(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);

  return "";
}

// Accept legacy public URLs and new private object paths.
function floorPlanStoragePath(value: string): string | null {
  let path = value.trim();
  if (/^https?:\/\//i.test(path)) {
    try {
      const url = new URL(path);
      const origin = process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (!origin || url.origin !== new URL(origin).origin) return null;
      const prefix = "/storage/v1/object/public/floor-plans/";
      if (!url.pathname.startsWith(prefix)) return null;
      path = decodeURIComponent(url.pathname.slice(prefix.length));
    } catch { return null; }
  }
  return path.length <= 500 &&
    /^[a-zA-Z0-9_./-]+\.(jpg|jpeg|png|webp)$/i.test(path) &&
    !path.split("/").some(part => !part || part === "." || part === "..")
    ? path : null;
}

function strings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter(
        (item): item is string =>
          typeof item === "string"
      )
    : [];
}

function records(
  value: unknown
): Record<string, unknown>[] {
  return Array.isArray(value)
    ? value.filter(
        (item): item is Record<string, unknown> =>
          item !== null &&
          typeof item === "object" &&
          !Array.isArray(item)
      )
    : [];
}

function SectionHeading({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-6 flex items-start gap-4">

      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-50 text-sm font-semibold text-brand-green-dark">
        {number}
      </span>

      <div>

        <h2 className="font-serif text-2xl text-brand-navy">
          {title}
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-muted">
          {description}
        </p>

      </div>

    </div>
  );
}

// Optimize ordinary photos only; keep original if conversion is not beneficial.
async function optimizePropertyPhoto(file: File): Promise<File> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return file;
  let bitmap: ImageBitmap | undefined;
  let canvas: HTMLCanvasElement | undefined;
  try {
    bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= 500 * 1024) return file;
    canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>(resolve => canvas!.toBlob(resolve, "image/webp", 0.88));
    if (!blob || blob.type !== "image/webp" || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", { type: "image/webp" });
  } catch {
    return file;
  } finally {
    bitmap?.close();
    if (canvas) { canvas.width = 0; canvas.height = 0; }
  }
}

export default function EditProperty() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const brochureRef = useRef<HTMLInputElement>(null);

  const previewUrls = useRef(new Set<string>());
  const savingRef = useRef(false);
  const originalStatus = useRef<string | null>(null);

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

  const [amenities, setAmenities] = useState<string[]>([]);
  const [customAmenity, setCustomAmenity] = useState("");

  const [floorPlans, setFloorPlans] =
    useState<FloorPlan[]>([]);
  const [previewingFloorPlan, setPreviewingFloorPlan] = useState<string | null>(null);
  const [floorPlanPreviewError, setFloorPlanPreviewError] = useState("");

  const [highlights, setHighlights] =
    useState<Highlight[]>([]);

  const [nearbyPlaces, setNearbyPlaces] =
    useState<NearbyPlace[]>([]);

  const [sellingPoints, setSellingPoints] = useState("");

  const [brochures, setBrochures] = useState<{id:string; name:string; path:string; file?:File}[]>([]);
  const [brochureDragging, setBrochureDragging] = useState(false);
  const [previewingBrochure, setPreviewingBrochure] = useState(false);
  const [brochureError, setBrochureError] = useState("");

  // ==========================================
  // LOAD EXISTING PROPERTY
  // ==========================================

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
          router.replace("/gupta/login");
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
              .order("sort_order", {
                ascending: true,
              })
              .order("name", {
                ascending: true,
              }),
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

        originalStatus.current =
          property.status ?? null;

        setFormData({
          title: property.title ?? "",

          description:
            property.description ?? "",

          category:
            property.category ?? "apartment",

          builder_id:
            property.builder_id
              ? String(property.builder_id)
              : "",

          price_label:
            property.price_label ?? "",

          bedrooms:
            String(property.bedrooms ?? ""),

          bathrooms:
            String(property.bathrooms ?? ""),

          area_sqft:
            String(property.area_sqft ?? ""),

          location_city:
            property.location_city ?? "Hyderabad",

          location_area:
            property.location_area ?? "",

          status:
            property.status ?? "",

          is_featured:
            property.is_featured ?? false,

          is_trending:
            property.is_trending ?? false,

          address:
            str(property.address),

          rera_number:
            str(property.rera_number),

          latitude:
            str(property.latitude),

          longitude:
            str(property.longitude),
        });

        setBuilders(builderResult.data ?? []);

        // Load existing property images

        setImages(
          strings(property.images)
            .filter(Boolean)
            .map((url, index) => ({
              id: `existing-${index}`,
              url,
            }))
        );

        // Load existing amenities

        setAmenities(
          strings(property.amenities)
        );

        // Load selling points

        setSellingPoints(
          strings(property.selling_points).join("\n")
        );

        // Load existing brochure

        const saved = records(property.brochures).filter(b => str(b.path).trim()).map(b => ({
          id: str(b.id) || crypto.randomUUID(), name: str(b.name) || "Project Brochure", path: str(b.path)
        }));
        const legacy = str(property.brochure_url).trim();
        setBrochures(saved.length ? saved : legacy ? [{id:crypto.randomUUID(), name:"Project Brochure", path:legacy}] : []);

        // Load existing floor plans
        // Supports both title and configuration

        setFloorPlans(
          records(property.floor_plans).map(
            (plan) => ({
              id:
                str(plan.id) ||
                crypto.randomUUID(),

              configuration:
                str(plan.configuration) ||
                str(plan.title),

              area:
                str(plan.area),

              price:
                str(plan.price),

              description:
                str(plan.description),

              image:
                str(plan.image),
            })
          )
        );

        // Load project highlights

        setHighlights(
          records(property.highlights).map(
            (item) => ({
              label: str(item.label),
              value: str(item.value),
              icon: str(item.icon),
            })
          )
        );

        // Load nearby landmarks

        setNearbyPlaces(
          records(property.nearby_places).map(
            (item) => ({
              name: str(item.name),
              distance: str(item.distance),
              category: str(item.category),
            })
          )
        );

      } catch (err: unknown) {
        if (!cancelled) {
          setLoadError(
            getErrorMessage(err)
          );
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

  // ==========================================
  // CLEAN UP IMAGE PREVIEWS
  // ==========================================

  useEffect(() => {
    const urls = previewUrls.current;

    return () => {
      urls.forEach((url) =>
        URL.revokeObjectURL(url)
      );

      urls.clear();
    };
  }, []);

  // ==========================================
  // HANDLE FORM CHANGES
  // ==========================================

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

  // ==========================================
  // PROPERTY IMAGES
  // ==========================================

  function addImages(files: FileList | File[]) {
    if (savingRef.current) return;

    setError("");

    const selectedFiles = Array.from(files);

    const validFiles = selectedFiles.filter(
      (file) => file.type.startsWith("image/")
    );

    if (
      validFiles.length !== selectedFiles.length
    ) {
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

  function handleDrop(
    e: React.DragEvent<HTMLDivElement>
  ) {
    e.preventDefault();

    setDragging(false);

    if (savingRef.current) return;

    addImages(e.dataTransfer.files);
  }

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
      previous.filter(
        (item) => item.id !== imageId
      )
    );
  }

  function removeAllImages() {
    if (savingRef.current) return;

    if (
      !window.confirm(
        "Remove all images from this property?"
      )
    ) {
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

  // ==========================================
  // AMENITIES
  // ==========================================

  function toggleAmenity(amenity: string) {
    setAmenities((previous) =>
      previous.includes(amenity)
        ? previous.filter(
            (item) => item !== amenity
          )
        : [...previous, amenity]
    );
  }

  function addCustomAmenity() {
    const value = customAmenity.trim();

    if (!value) return;

    setAmenities((previous) =>
      previous.some(
        (item) =>
          item.toLowerCase() === value.toLowerCase()
      )
        ? previous
        : [...previous, value]
    );

    setCustomAmenity("");
  }

  // ==========================================
  // FLOOR PLANS
  // ==========================================

  async function previewFloorPlan(plan: FloorPlan) {
    if (savingRef.current || previewingFloorPlan) return;
    setFloorPlanPreviewError("");
    const path = floorPlanStoragePath(plan.image);
    if (!path) {
      setFloorPlanPreviewError("This legacy image is outside the floor-plans bucket. Replace it with a floor plan image.");
      return;
    }
    const tab = window.open("about:blank", "_blank");
    if (!tab) {
      setFloorPlanPreviewError("Please allow popups to preview the floor plan.");
      return;
    }
    tab.opener = null;
    setPreviewingFloorPlan(plan.id);
    try {
      const { data, error } = await supabase.storage.from("floor-plans").createSignedUrl(path, 300);
      if (error || !data?.signedUrl) throw error || new Error("Floor plan preview unavailable.");
      tab.location.replace(data.signedUrl);
    } catch (err) {
      tab.close();
      setFloorPlanPreviewError(getErrorMessage(err));
    } finally {
      setPreviewingFloorPlan(null);
    }
  }

  function addFloorPlan() {
    setFloorPlans((previous) => [
      ...previous,
      {
        id: crypto.randomUUID(),
        configuration: "",
        area: "",
        price: "",
        description: "",
        image: "",
      },
    ]);
  }

  function updateFloorPlan(
    planId: string,
    field:
      | "configuration"
      | "area"
      | "price"
      | "description",
    value: string
  ) {
    setFloorPlans((previous) =>
      previous.map((plan) =>
        plan.id === planId
          ? { ...plan, [field]: value }
          : plan
      )
    );
  }

  function removeFloorPlan(planId: string) {
    setFloorPlans((previous) =>
      previous.filter(
        (plan) => plan.id !== planId
      )
    );
  }

  function handleFloorPlanFile(
    planId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];

    if (!file) return;

    if (
      !allowedPlanTypes.includes(file.type) ||
      file.size > 10 * 1024 * 1024
    ) {
      setError(
        "Floor plans must be JPG, PNG or WEBP files up to 10 MB."
      );

      e.target.value = "";

      return;
    }

    setError("");

    setFloorPlans((previous) =>
      previous.map((plan) =>
        plan.id === planId
          ? { ...plan, file }
          : plan
      )
    );
  }

  // ==========================================
  // PROPERTY BROCHURE
  // ==========================================

  function validBrochure(file: File) {
    return /\.pdf$/i.test(file.name) &&
      (file.type === "application/pdf" || file.type === "") &&
      file.size > 0 && file.size <= 50 * 1024 * 1024;
  }

  function addBrochures(files: FileList | File[]) {
    if (savingRef.current) return;
    const selected = Array.from(files);
    if (selected.some(file => !validBrochure(file))) { setBrochureError("Choose non-empty PDFs up to 25 MB each."); return; }
    setBrochureError("");
    setBrochures(old => [...old, ...selected.map(file => ({id:crypto.randomUUID(), name:file.name.replace(/\.pdf$/i, "").slice(0,150) || "Project Brochure", path:"", file}))]);
  }

  function moveBrochure(index:number, offset:number) {
    setBrochures(old => { const next = index + offset; if(next < 0 || next >= old.length) return old; const copy = [...old]; [copy[index],copy[next]] = [copy[next],copy[index]]; return copy; });
  }

  async function previewBrochure(b: typeof brochures[number]) {
    if (savingRef.current || previewingBrochure) return;
    const tab = window.open("about:blank", "_blank");
    if (!tab) { setBrochureError("Allow popups to preview the PDF."); return; }
    tab.opener = null;
    setPreviewingBrochure(true); setBrochureError("");
    try {
      if (b.file) { const url = URL.createObjectURL(b.file); tab.location.replace(url); window.setTimeout(() => URL.revokeObjectURL(url), 300000); return; }
      if (!/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_.-]+)*\.pdf$/i.test(b.path) || b.path.split("/").some(part => part === "." || part === "..")) throw new Error("Legacy brochure link detected. Replace it with a new PDF.");
      const {data,error} = await supabase.storage.from("property-brochures").createSignedUrl(b.path,300);
      if(error || !data?.signedUrl) throw error || new Error("Preview unavailable.");
      tab.location.replace(data.signedUrl);
    } catch(err) { tab.close(); setBrochureError(getErrorMessage(err)); }
    finally { setPreviewingBrochure(false); }
  }

  // ==========================================
  // PROJECT HIGHLIGHTS
  // ==========================================

  function addHighlight() {
    setHighlights((previous) => [
      ...previous,
      { label: "", value: "" },
    ]);
  }

  function updateHighlight(
    index: number,
    field: "label" | "value",
    value: string
  ) {
    setHighlights((previous) =>
      previous.map((item, i) =>
        i === index
          ? { ...item, [field]: value }
          : item
      )
    );
  }

  function removeHighlight(index: number) {
    setHighlights((previous) =>
      previous.filter((_, i) => i !== index)
    );
  }

  // ==========================================
  // NEARBY LANDMARKS
  // ==========================================

  function addNearbyPlace() {
    setNearbyPlaces((previous) => [
      ...previous,
      { name: "", distance: "" },
    ]);
  }

  function updateNearbyPlace(
    index: number,
    field: "name" | "distance",
    value: string
  ) {
    setNearbyPlaces((previous) =>
      previous.map((item, i) =>
        i === index
          ? { ...item, [field]: value }
          : item
      )
    );
  }

  function removeNearbyPlace(index: number) {
    setNearbyPlaces((previous) =>
      previous.filter((_, i) => i !== index)
    );
  }

  // ==========================================
  // SAVE PROPERTY CHANGES
  // ==========================================

  async function handleSubmit(
    e: React.FormEvent
  ) {
    e.preventDefault();

    if (
      savingRef.current ||
      loading ||
      loadError
    ) {
      return;
    }

    savingRef.current = true;

    setSaving(true);
    setError("");
    setProgress(0);
    setUploadStatus("Preparing changes...");

    const uploadedFiles: UploadedFile[] = [];

    let updateAttempted = false;
    let propertySaved = false;

    try {
      const {
        data: { session },
        error: authError,
      } = await supabase.auth.getSession();

      if (authError || !session) {
        router.replace("/gupta/login");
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
        throw new Error(
          "Please select a valid builder."
        );
      }

      // Validate coordinates

      const latitude =
        formData.latitude.trim()
          ? Number(formData.latitude)
          : null;

      const longitude =
        formData.longitude.trim()
          ? Number(formData.longitude)
          : null;

      if (
        (latitude === null) !==
          (longitude === null) ||
        (
          latitude !== null &&
          (
            !Number.isFinite(latitude) ||
            Math.abs(latitude) > 90
          )
        ) ||
        (
          longitude !== null &&
          (
            !Number.isFinite(longitude) ||
            Math.abs(longitude) > 180
          )
        )
      ) {
        throw new Error(
          "Please enter valid latitude and longitude together."
        );
      }

      // Validate floor plans

      for (
        let i = 0;
        i < floorPlans.length;
        i++
      ) {
        const plan = floorPlans[i];

        if (
          !plan.configuration.trim() ||
          (!plan.image && !plan.file)
        ) {
          throw new Error(
            `Please complete floor plan ${i + 1}.`
          );
        }

        if (
          plan.file &&
          (
            !allowedPlanTypes.includes(
              plan.file.type
            ) ||
            plan.file.size > 10 * 1024 * 1024
          )
        ) {
          throw new Error(
            `Invalid image for floor plan ${i + 1}.`
          );
        }
      }

      if (brochures.some(b => !b.name.trim() || b.name.trim().length > 150 || (b.file ? !validBrochure(b.file) : !b.path))) {
        throw new Error("Each brochure needs a name and a valid PDF up to 25 MB.");
      }

      // Validate highlights

      if (
        highlights.some(
          (item) =>
            Boolean(item.label.trim()) !==
            Boolean(item.value.trim())
        )
      ) {
        throw new Error(
          "Complete both fields for every project highlight."
        );
      }

      // Validate nearby landmarks

      if (
        nearbyPlaces.some(
          (item) =>
            Boolean(item.name.trim()) !==
            Boolean(item.distance.trim())
        )
      ) {
        throw new Error(
          "Complete the name and distance for every landmark."
        );
      }

      const uploadFolder = crypto.randomUUID();

      const totalFiles =
        images.filter((image) => image.file).length +
        floorPlans.filter((plan) => plan.file).length +
        brochures.filter(b => b.file).length;

      let completedFiles = 0;

      // Shared upload function

      async function uploadFile(
        bucket: string,
        file: File,
        extension: string
      ) {
        const path =
          `${uploadFolder}/${crypto.randomUUID()}.${extension}`;

        const { error: uploadError } =
          await supabase.storage
            .from(bucket)
            .upload(path, file, {
              cacheControl: "3600",
              contentType: bucket === "property-brochures" ? "application/pdf" : file.type,
              upsert: false,
            });

        if (uploadError) {
          throw new Error(
            `Failed to upload ${file.name}: ${uploadError.message}`
          );
        }

        uploadedFiles.push({
          bucket,
          path,
        });

        const storedValue = bucket === "property-brochures" || bucket === "floor-plans"
          ? path
          : supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;

        completedFiles++;
        setUploadStatus(`Uploading files (${completedFiles}/${totalFiles} completed)...`);

        setProgress(
          Math.round(
            (
              completedFiles /
              Math.max(totalFiles, 1)
            ) * 90
          )
        );

        return storedValue;
      }

      // Queue only new files; retain existing URLs and display order.
      const finalImageUrls = images.map(image => image.url);
      const finalFloorPlans = floorPlans.map(plan => ({
        id: plan.id,
        configuration: plan.configuration.trim(),
        title: plan.configuration.trim(),
        area: plan.area.trim(),
        price: plan.price.trim(),
        description: plan.description.trim(),
        image: floorPlanStoragePath(plan.image) ?? plan.image,
      }));
      const finalBrochures = brochures.map(b => ({id:b.id, name:b.name.trim(), path:b.path}));
      const jobs: (() => Promise<void>)[] = [];

      images.forEach((image, index) => {
        const original = image.file;
        if (!original) return;
        jobs.push(async () => {
          const file = await optimizePropertyPhoto(original);
          const extension = file.name.split(".").pop()?.toLowerCase()
            .replace(/[^a-z0-9]/g, "") || "jpg";
          finalImageUrls[index] = await uploadFile("property-images", file, extension);
        });
      });
      floorPlans.forEach((plan, index) => {
        const file = plan.file;
        if (!file) return;
        jobs.push(async () => {
          const extension = file.type === "image/png" ? "png" :
            file.type === "image/webp" ? "webp" : "jpg";
          finalFloorPlans[index].image = await uploadFile("floor-plans", file, extension);
        });
      });
      brochures.forEach((b,index) => {
        const file = b.file;
        if (file) jobs.push(async () => { finalBrochures[index].path = await uploadFile("property-brochures", file, "pdf"); });
      });
      // Stop scheduling after a failure and wait for active uploads before cleanup.
      let nextJob = 0;
      let failed = false;
      let failure: unknown;
      async function worker() {
        while (!failed && nextJob < jobs.length) {
          const job = jobs[nextJob++];
          try { await job(); }
          catch (err) { if (!failed) failure = err; failed = true; }
        }
      }
      if (jobs.length) {
        setUploadStatus(`Optimizing and uploading files (0/${totalFiles})...`);
        await Promise.all(Array.from({ length: Math.min(3, jobs.length) }, () => worker()));
        if (failed) throw failure;
      }

      // ======================================
      // UPDATE DATABASE
      // ======================================

      setUploadStatus(
        "Saving property changes..."
      );

      setProgress(95);

      updateAttempted = true;

      const {
        data,
        error: updateError,
      } = await supabase
        .from("properties")
        .update({
          title:
            formData.title.trim(),

          description:
            formData.description.trim(),

          category:
            formData.category,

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

          status:
            formData.status.trim().toLowerCase() ||
            originalStatus.current,

          is_featured:
            formData.is_featured,

          is_trending:
            formData.is_trending,

          images:
            finalImageUrls,

          amenities,

          floor_plans:
            finalFloorPlans,

          brochure_url: finalBrochures[0]?.path ?? null,
          brochures: finalBrochures,

          highlights:
            highlights
              .filter(
                (item) =>
                  item.label.trim() &&
                  item.value.trim()
              )
              .map((item) => ({
                label: item.label.trim(),
                value: item.value.trim(),

                ...(item.icon
                  ? { icon: item.icon }
                  : {}),
              })),

          selling_points:
            sellingPoints
              .split("\n")
              .map((item) => item.trim())
              .filter(Boolean),

          nearby_places:
            nearbyPlaces
              .filter(
                (item) =>
                  item.name.trim() &&
                  item.distance.trim()
              )
              .map((item) => ({
                name: item.name.trim(),
                distance: item.distance.trim(),

                ...(item.category
                  ? { category: item.category }
                  : {}),
              })),

          rera_number:
            formData.rera_number.trim() || null,

          address:
            formData.address.trim() || null,

          latitude,

          longitude,
        })
        .eq("id", id)
        .select("id")
        .single();

      if (updateError || !data) {
        throw (
          updateError ||
          new Error(
            "Could not confirm property update."
          )
        );
      }

      propertySaved = true;

      setProgress(100);

      setUploadStatus(
        "Property updated successfully!"
      );

      router.push("/gupta");
      router.refresh();

    } catch (err: unknown) {
      console.error(
        "Property update error:",
        err
      );

      let cleanupFailed = false;

      // Clean up only new uploads when no
      // database update has been attempted.

      if (
        !propertySaved &&
        !updateAttempted
      ) {
        for (const file of uploadedFiles) {
          try {
            const { error: cleanupError } =
              await supabase.storage
                .from(file.bucket)
                .remove([file.path]);

            if (cleanupError) {
              cleanupFailed = true;
            }
          } catch {
            cleanupFailed = true;
          }
        }
      }

      let message = getErrorMessage(err);

      if (
        updateAttempted &&
        !propertySaved
      ) {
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

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">

        <div className="text-center">

          <div className="mx-auto mb-5 h-10 w-10 animate-spin rounded-full border-2 border-border-main border-t-brand-green-dark" />

          <p className="font-serif text-2xl text-brand-navy">
            Loading property...
          </p>

          <p className="mt-2 text-sm text-muted">
            Retrieving property information
          </p>

        </div>

      </main>
    );
  }

  // ==========================================
  // ERROR SCREEN
  // ==========================================

  if (loadError) {
    return (
      <main className="min-h-screen bg-background p-8">

        <div className="mx-auto max-w-3xl rounded-xl border border-red-200 bg-white p-6">

          <h1 className="font-serif text-2xl text-brand-navy">
            Unable to Load Property
          </h1>

          <p
            role="alert"
            className="my-5 rounded-lg bg-red-50 p-4 text-sm text-red-700"
          >
            {loadError}
          </p>

          <Link
            href="/gupta"
            className="btn-primary"
          >
            ← Back to Dashboard
          </Link>

        </div>

      </main>
    );
  }

  const visibleBuilders = builders.filter(
    (builder) =>
      builder.is_active ||
      String(builder.id) === formData.builder_id
  );

  const allAmenities = Array.from(
    new Set([
      ...amenityOptions,
      ...amenities,
    ])
  );

  const existingImageCount =
    images.filter((image) => !image.file).length;

  const newImageCount =
    images.filter((image) => image.file).length;

  // ==========================================
  // EDIT PROPERTY PAGE
  // ==========================================

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-brand-navy sm:px-6 sm:py-12">

      <div className="mx-auto max-w-6xl">

        {/* PAGE HEADER */}

        <header className="mb-8 overflow-hidden rounded-2xl border border-border-main bg-white">

          <div className="brand-divider" />

          <div className="p-6 sm:p-8">

            {!saving && (
              <Link
                href="/gupta"
                className="mb-6 inline-flex items-center gap-2 text-sm text-muted hover:text-brand-green-dark"
              >
                ← Back to Dashboard
              </Link>
            )}

            <div className="flex flex-wrap items-center justify-between gap-5">

              <div>

                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-brand-green-dark">
                  RAON ESTATE ADMIN
                </p>

                <h1 className="font-serif text-3xl sm:text-4xl">
                  Edit Property
                </h1>

                <p className="mt-3 text-sm text-muted">
                  Update property details, images,
                  amenities, floor plans and brochures.
                </p>

              </div>

              <span className="rounded-full border border-green-200 bg-green-50 px-4 py-2 text-xs font-semibold text-brand-green-dark">
                FOR SALE ONLY
              </span>

            </div>

            <div className="mt-6 rounded-lg border border-border-main bg-background p-4">

              <p className="text-xs uppercase tracking-wider text-muted">
                Currently Editing
              </p>

              <p className="mt-2 font-serif text-xl">
                {formData.title}
              </p>

              <p className="mt-1 text-sm text-muted">
                {formData.location_area},{" "}
                {formData.location_city === "Bengaluru"
                  ? "Bangalore"
                  : formData.location_city}
              </p>

            </div>

          </div>

        </header>

        {/* ERROR MESSAGE */}

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
          >

            <p className="mb-2 font-semibold">
              Unable to complete action
            </p>

            {error}

            <button
              type="button"
              onClick={() => setError("")}
              className="mt-3 block text-xs underline"
            >
              Dismiss
            </button>

          </div>
        )}

        <form onSubmit={handleSubmit}>

          <fieldset
            disabled={saving}
            className="space-y-6 disabled:opacity-80"
          >

            {/* 01 BASIC INFORMATION */}

            <section className={sectionClass}>

              <SectionHeading
                number="01"
                title="Basic Information"
                description="Update the main property information and developer."
              />

              <div className="grid gap-5 md:grid-cols-2">

                <label className={labelClass}>

                  Property Title *

                  <input
                    name="title"
                    required
                    value={formData.title}
                    onChange={handleChange}
                    className={`${inputClass} mt-2`}
                  />

                </label>

                <label className={labelClass}>

                  Property Category

                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className={`${inputClass} mt-2`}
                  >

                    {!categories.some(
                      (category) =>
                        category.value ===
                        formData.category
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

                </label>

                <label className={labelClass}>

                  Builder / Developer

                  <select
                    name="builder_id"
                    value={formData.builder_id}
                    onChange={handleChange}
                    className={`${inputClass} mt-2`}
                  >

                    <option value="">
                      No Builder / Independent Property
                    </option>

                    {formData.builder_id &&
                      !visibleBuilders.some(
                        (builder) =>
                          String(builder.id) ===
                          formData.builder_id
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
                        {!builder.is_active
                          ? " (Hidden)"
                          : ""}
                      </option>
                    ))}

                  </select>

                </label>

                <label className={labelClass}>

                  Listing Type

                  <input
                    value="For Sale (Buy)"
                    readOnly
                    className={`${inputClass} mt-2 cursor-not-allowed bg-gray-50`}
                  />

                </label>

                <label className={`${labelClass} md:col-span-2`}>

                  Property Description

                  <textarea
                    name="description"
                    rows={7}
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Describe the property..."
                    className={`${inputClass} mt-2 resize-y`}
                  />

                </label>

              </div>

            </section>

            {/* 02 PRICING */}

            <section className={sectionClass}>

              <SectionHeading
                number="02"
                title="Pricing & Specifications"
                description="Update property pricing, status and configuration."
              />

              <div className="grid gap-5 sm:grid-cols-2">

                <label className={labelClass}>

                  Price Label *

                  <input
                    name="price_label"
                    required
                    value={formData.price_label}
                    onChange={handleChange}
                    placeholder="e.g. ₹2.50 Cr Onwards"
                    className={`${inputClass} mt-2`}
                  />

                </label>

                <label className={labelClass}>

                  Property Status

                  <select name="status" value={formData.status} onChange={handleChange} className={`${inputClass} mt-2`}>
                    <option value="">Keep existing status</option>
                    <option value="available">Available</option>
                    <option value="upcoming">Upcoming</option>
                    <option value="sold">Sold</option>
                  </select>

                  <span className="mt-2 block text-xs font-normal text-muted">
                    Use a status supported by your database.
                  </span>

                </label>

              </div>

              <div className="mt-5 grid gap-5 sm:grid-cols-3">

                {([
                  {
                    name: "bedrooms",
                    label: "Bedrooms",
                  },
                  {
                    name: "bathrooms",
                    label: "Bathrooms",
                  },
                  {
                    name: "area_sqft",
                    label: "Area (Sq. Ft.)",
                  },
                ] as const).map((field) => (

                  <label
                    key={field.name}
                    className={labelClass}
                  >

                    {field.label}

                    <input
                      type="number"
                      name={field.name}
                      min="0"
                      step="1"
                      value={formData[field.name]}
                      onChange={handleChange}
                      className={`${inputClass} mt-2`}
                    />

                  </label>

                ))}

              </div>

            </section>

            {/* 03 LOCATION */}

            <section className={sectionClass}>

              <SectionHeading
                number="03"
                title="Property Location"
                description="Update the city, address and Google Maps location."
              />

              <div className="grid gap-5 sm:grid-cols-2">

                <label className={labelClass}>

                  City

                  <select
                    name="location_city"
                    value={formData.location_city}
                    onChange={handleChange}
                    className={`${inputClass} mt-2`}
                  >

                    {cities.map((city) => (
                      <option
                        key={city.value}
                        value={city.value}
                      >
                        {city.label}
                      </option>
                    ))}

                    {!cities.some(
                      (city) =>
                        city.value ===
                        formData.location_city
                    ) && (
                      <option value={formData.location_city}>
                        {formData.location_city}
                      </option>
                    )}

                  </select>

                </label>

                <label className={labelClass}>

                  Locality / Area *

                  <input
                    name="location_area"
                    required
                    value={formData.location_area}
                    onChange={handleChange}
                    className={`${inputClass} mt-2`}
                  />

                </label>

                <label className={`${labelClass} sm:col-span-2`}>

                  Complete Property Address

                  <textarea
                    name="address"
                    rows={3}
                    value={formData.address}
                    onChange={handleChange}
                    className={`${inputClass} mt-2`}
                  />

                </label>

                <label className={labelClass}>

                  Latitude

                  <input
                    type="number"
                    name="latitude"
                    step="any"
                    min="-90"
                    max="90"
                    value={formData.latitude}
                    onChange={handleChange}
                    className={`${inputClass} mt-2`}
                  />

                </label>

                <label className={labelClass}>

                  Longitude

                  <input
                    type="number"
                    name="longitude"
                    step="any"
                    min="-180"
                    max="180"
                    value={formData.longitude}
                    onChange={handleChange}
                    className={`${inputClass} mt-2`}
                  />

                </label>

              </div>

              <div className="mt-5 rounded-lg bg-background p-4">

                <a
                  href="https://maps.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-brand-green-dark underline"
                >
                  Open Google Maps
                </a>

                <p className="mt-2 text-xs text-muted">
                  Right-click the exact property location
                  to find its latitude and longitude.
                </p>

              </div>

            </section>

            {/* 04 PROPERTY IMAGES */}

            <section className={sectionClass}>

              <SectionHeading
                number="04"
                title="Property Images"
                description="Manage existing images, upload new photographs and select the cover image."
              />

              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                <span className="rounded-full bg-green-50 px-4 py-2 text-xs font-medium text-brand-green-dark">
                  {existingImageCount} Existing ·{" "}
                  {newImageCount} New
                </span>

                {images.length > 0 && (
                  <button
                    type="button"
                    onClick={removeAllImages}
                    className={removeClass}
                  >
                    Remove All
                  </button>
                )}

              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageChange}
                className="hidden"
                aria-label="Upload property images"
              />

              <div
                onDragOver={(e) => {
                  e.preventDefault();

                  if (!saving) {
                    setDragging(true);
                  }
                }}
                onDragLeave={() =>
                  setDragging(false)
                }
                onDrop={handleDrop}
                className={`rounded-xl border-2 border-dashed transition-colors ${
                  dragging
                    ? "border-brand-green-dark bg-green-50"
                    : "border-border-main hover:border-brand-green-dark"
                }`}
              >

                <button
                  type="button"
                  onClick={() =>
                    fileInputRef.current?.click()
                  }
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
                    className="mb-4 text-brand-green-dark"
                    aria-hidden="true"
                  >
                    <path d="M12 16V4" />
                    <path d="m7 9 5-5 5 5" />
                    <path d="M4 16v4h16v-4" />
                  </svg>

                  <span className="text-lg font-medium">
                    Add More Images
                  </span>

                  <span className="mt-2 text-sm text-muted">
                    Click to browse or drag and drop
                    multiple images.
                  </span>

                  <span className="mt-5 rounded-lg bg-brand-navy px-6 py-3 text-sm font-semibold text-white">
                    Browse Images
                  </span>

                </button>

              </div>

              {images.length > 0 && (

                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                  {images.map((image, index) => (

                    <div
                      key={image.id}
                      className="overflow-hidden rounded-xl border border-border-main bg-white"
                    >

                      <div className="relative aspect-[4/3] overflow-hidden">

                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={image.url}
                          alt={`Property image ${index + 1}`}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />

                        <span className="absolute left-3 top-3 rounded-md bg-black/70 px-2.5 py-1 text-xs text-white">
                          {index + 1}
                        </span>

                        {index === 0 && (
                          <span className="absolute bottom-3 left-3 rounded-md bg-brand-yellow px-3 py-1.5 text-xs font-semibold text-brand-navy">
                            COVER IMAGE
                          </span>
                        )}

                        <button
                          type="button"
                          aria-label={`Remove image ${index + 1}`}
                          onClick={() =>
                            removeImage(image.id)
                          }
                          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white text-xl text-red-600 shadow-md hover:bg-red-600 hover:text-white"
                        >
                          ×
                        </button>

                      </div>

                      <div className="p-4">

                        <p className="truncate text-xs font-medium">

                          {image.file?.name ||
                            `Existing image ${index + 1}`}

                        </p>

                        <p className="mt-1 text-xs text-muted">

                          {image.file
                            ? "New image — not uploaded yet"
                            : "Already uploaded"}

                        </p>

                        <div className="mt-4 flex flex-wrap gap-2">

                          {index !== 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setCoverImage(index)
                              }
                              className="rounded-md border border-brand-green-dark px-3 py-2 text-xs text-brand-green-dark hover:bg-green-50"
                            >
                              Set Cover
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() =>
                              moveImage(index, "left")
                            }
                            aria-label="Move image left"
                            className={controlClass}
                          >
                            ←
                          </button>

                          <button
                            type="button"
                            disabled={
                              index === images.length - 1
                            }
                            onClick={() =>
                              moveImage(index, "right")
                            }
                            aria-label="Move image right"
                            className={controlClass}
                          >
                            →
                          </button>

                        </div>

                      </div>

                    </div>

                  ))}

                  <button
                    type="button"
                    onClick={() =>
                      fileInputRef.current?.click()
                    }
                    className="flex min-h-[200px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-border-main p-6 text-brand-green-dark hover:border-brand-green-dark hover:bg-green-50"
                  >

                    <span className="mb-3 text-4xl">
                      +
                    </span>

                    <span className="text-sm font-medium">
                      Add More Images
                    </span>

                  </button>

                </div>

              )}

              <p className="mt-5 text-xs leading-relaxed text-muted">
                The first image is the cover image.
                Existing images are retained unless
                you remove them.
              </p>

            </section>

            {/* 05 PROJECT HIGHLIGHTS */}

            <section className={sectionClass}>

              <SectionHeading
                number="05"
                title="Project Highlights"
                description="Manage project area, towers, floors, units and handover details."
              />

              {highlights.length === 0 && (
                <p className="mb-5 rounded-lg bg-background p-4 text-sm text-muted">
                  No project highlights added yet.
                </p>
              )}

              <div className="space-y-4">

                {highlights.map((item, index) => (

                  <div
                    key={index}
                    className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
                  >

                    <input
                      aria-label={`Highlight ${index + 1} label`}
                      value={item.label}
                      onChange={(e) =>
                        updateHighlight(
                          index,
                          "label",
                          e.target.value
                        )
                      }
                      placeholder="e.g. Project Area"
                      className={inputClass}
                    />

                    <input
                      aria-label={`Highlight ${index + 1} value`}
                      value={item.value}
                      onChange={(e) =>
                        updateHighlight(
                          index,
                          "value",
                          e.target.value
                        )
                      }
                      placeholder="e.g. 110 Acres"
                      className={inputClass}
                    />

                    <button
                      type="button"
                      onClick={() =>
                        removeHighlight(index)
                      }
                      className={removeClass}
                    >
                      Remove
                    </button>

                  </div>

                ))}

              </div>

              <button
                type="button"
                onClick={addHighlight}
                className={`${actionClass} mt-5`}
              >
                + Add Highlight
              </button>

            </section>

            {/* 06 AMENITIES */}

            <section className={sectionClass}>

              <SectionHeading
                number="06"
                title="Property Amenities"
                description="Select available amenities or add custom features."
              />

              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                <span className="rounded-full bg-green-50 px-4 py-2 text-xs font-medium text-brand-green-dark">
                  {amenities.length} Amenities Selected
                </span>

                {amenities.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setAmenities([])}
                    className="text-xs text-muted underline hover:text-red-600"
                  >
                    Clear Selection
                  </button>
                )}

              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">

                {allAmenities.map((amenity) => (

                  <label
                    key={amenity}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3.5 text-sm transition-colors ${
                      amenities.includes(amenity)
                        ? "border-brand-green-dark bg-green-50"
                        : "border-border-main hover:border-brand-green-dark"
                    }`}
                  >

                    <input
                      type="checkbox"
                      checked={
                        amenities.includes(amenity)
                      }
                      onChange={() =>
                        toggleAmenity(amenity)
                      }
                      className="h-4 w-4 shrink-0 accent-[#087D23]"
                    />

                    {amenity}

                  </label>

                ))}

              </div>

              <div className="mt-6 border-t border-border-main pt-5">

                <label
                  htmlFor="custom-amenity"
                  className={labelClass}
                >
                  Add Custom Amenity
                </label>

                <div className="mt-2 flex flex-col gap-3 sm:flex-row">

                  <input
                    id="custom-amenity"
                    value={customAmenity}
                    onChange={(e) =>
                      setCustomAmenity(e.target.value)
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustomAmenity();
                      }
                    }}
                    placeholder="e.g. Rooftop Infinity Pool"
                    className={`${inputClass} flex-1`}
                  />

                  <button
                    type="button"
                    onClick={addCustomAmenity}
                    className="shrink-0 rounded-lg bg-brand-green-dark px-5 py-3 text-sm font-semibold text-white hover:bg-green-800"
                  >
                    + Add Amenity
                  </button>

                </div>

              </div>

            </section>

            {/* 07 SELLING POINTS */}

            <section className={sectionClass}>

              <SectionHeading
                number="07"
                title="Unique Selling Points"
                description="Update the key advantages of this property."
              />

              <label
                htmlFor="selling-points"
                className={labelClass}
              >
                Why Choose This Property?
              </label>

              <textarea
                id="selling-points"
                rows={7}
                value={sellingPoints}
                onChange={(e) =>
                  setSellingPoints(e.target.value)
                }
                placeholder={
                  "Premium gated community\nExcellent connectivity\nLuxury residences\nClose to business hubs"
                }
                className={`${inputClass} mt-2`}
              />

              <p className="mt-3 text-xs text-muted">
                Enter one selling point per line.
              </p>

            </section>

            {/* 08 FLOOR PLANS */}

            <section className={sectionClass}>

              <SectionHeading
                number="08"
                title="Property Floor Plans"
                description="Manage existing floor plans and upload additional configurations."
              />

              <div className="mb-5 rounded-lg bg-background p-4 text-sm text-muted">

                {floorPlans.length} Floor Plans ·
                JPG, PNG or WEBP · Maximum 10 MB

              </div>

              {floorPlanPreviewError && (
                <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {floorPlanPreviewError}
                </p>
              )}

              <div className="space-y-5">

                {floorPlans.map((plan, index) => (

                  <div
                    key={plan.id}
                    className="rounded-xl border border-border-main bg-background p-5"
                  >

                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                      <h3 className="font-semibold">
                        Floor Plan {index + 1}
                      </h3>

                      <button
                        type="button"
                        onClick={() =>
                          removeFloorPlan(plan.id)
                        }
                        className={removeClass}
                      >
                        Remove Plan
                      </button>

                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">

                      <label className={labelClass}>

                        Configuration *

                        <input
                          required
                          value={plan.configuration}
                          onChange={(e) =>
                            updateFloorPlan(
                              plan.id,
                              "configuration",
                              e.target.value
                            )
                          }
                          placeholder="e.g. 3 BHK"
                          className={`${inputClass} mt-2`}
                        />

                      </label>

                      <label className={labelClass}>

                        Area

                        <input
                          value={plan.area}
                          onChange={(e) =>
                            updateFloorPlan(
                              plan.id,
                              "area",
                              e.target.value
                            )
                          }
                          placeholder="e.g. 2400 sq.ft"
                          className={`${inputClass} mt-2`}
                        />

                      </label>

                      <label className={labelClass}>

                        Starting Price

                        <input
                          value={plan.price}
                          onChange={(e) =>
                            updateFloorPlan(
                              plan.id,
                              "price",
                              e.target.value
                            )
                          }
                          placeholder="e.g. ₹2.50 Cr"
                          className={`${inputClass} mt-2`}
                        />

                      </label>

                    </div>

                    <label className={`${labelClass} mt-4`}>

                      Floor Plan Description

                      <textarea
                        rows={3}
                        value={plan.description}
                        onChange={(e) =>
                          updateFloorPlan(
                            plan.id,
                            "description",
                            e.target.value
                          )
                        }
                        className={`${inputClass} mt-2`}
                      />

                    </label>

                    {plan.image && (
                      <div className="mt-5 rounded-lg border border-border-main bg-white p-4">
                        <p className="mb-3 text-sm text-muted">Existing floor plan saved.</p>
                        <button
                          type="button"
                          disabled={saving || previewingFloorPlan !== null}
                          onClick={() => void previewFloorPlan(plan)}
                          className={`${actionClass} w-full disabled:opacity-50`}
                        >
                          {previewingFloorPlan === plan.id ? "Opening floor plan..." : "View Existing Floor Plan"}
                        </button>
                      </div>
                    )}

                    <label className="mt-5 block rounded-lg border-2 border-dashed border-border-main bg-white p-5">

                      <span className="mb-3 block text-sm font-medium">

                        {plan.image
                          ? "Replace Floor Plan Image"
                          : "Upload Floor Plan Image *"}

                      </span>

                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) =>
                          handleFloorPlanFile(
                            plan.id,
                            e
                          )
                        }
                        className="w-full text-sm file:mr-4 file:rounded-md file:border-0 file:bg-brand-navy file:px-4 file:py-2 file:text-xs file:text-white"
                      />

                      {plan.file && (

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">

                          <p className="break-all text-xs text-brand-green-dark">
                            Selected: {plan.file.name}
                          </p>

                          <button
                            type="button"
                            onClick={(e) => {
                              const input =
                                e.currentTarget
                                  .closest("label")
                                  ?.querySelector("input");

                              if (input) {
                                input.value = "";
                              }

                              setFloorPlans((previous) =>
                                previous.map((item) =>
                                  item.id === plan.id
                                    ? {
                                        ...item,
                                        file: undefined,
                                      }
                                    : item
                                )
                              );
                            }}
                            className="text-xs text-red-600 underline"
                          >
                            Cancel Replacement
                          </button>

                        </div>

                      )}

                    </label>

                  </div>

                ))}

              </div>

              <button
                type="button"
                onClick={addFloorPlan}
                className={`${actionClass} mt-5`}
              >
                + Add Floor Plan
              </button>

            </section>

            {/* 09 BROCHURE */}

            <section className={sectionClass}>

              <SectionHeading number="09" title="Property Brochures" description="Add, preview, rename, replace or reorder official project PDFs." />
              <input ref={brochureRef} type="file" multiple accept="application/pdf,.pdf" className="hidden" aria-label="Choose PDF brochures" onChange={e=>{if(e.target.files) addBrochures(e.target.files); e.target.value="";}} />
              <div onDragOver={e=>{e.preventDefault(); if(!saving) setBrochureDragging(true);}} onDragLeave={()=>setBrochureDragging(false)} onDrop={e=>{e.preventDefault();setBrochureDragging(false);addBrochures(e.dataTransfer.files);}} className={`mb-5 rounded-xl border-2 border-dashed p-8 text-center ${brochureDragging ? "border-brand-green-dark bg-green-50" : "border-border-main"}`}>
                <button type="button" onClick={()=>brochureRef.current?.click()} className="w-full"><span className="block font-semibold">Drag &amp; drop your brochures here</span><span className="mt-2 block text-sm text-muted">PDF only · Maximum 25 MB per file</span><span className="mt-4 inline-block rounded-lg bg-brand-green-dark px-5 py-3 text-sm text-white">{brochures.length ? "+ Add Another Brochure" : "Choose PDF Brochures"}</span></button>
              </div>
              {brochureError && <p role="alert" className="mb-4 text-sm text-red-600">{brochureError}</p>}
              <div className="space-y-4">
                {brochures.map((b,i)=><div key={b.id} className="space-y-3 rounded-xl border border-border-main bg-background p-5">
                  <div className="flex justify-between gap-3"><h3 className="font-semibold">Brochure {i+1}</h3><button type="button" className={removeClass} onClick={()=>{if(window.confirm("Remove this brochure when changes are saved?")) setBrochures(old=>old.filter(x=>x.id!==b.id));}}>Remove</button></div>
                  <label className={labelClass}>Brochure Name<input className={`${inputClass} mt-2`} required maxLength={150} value={b.name} onChange={e=>setBrochures(old=>old.map(x=>x.id===b.id?{...x,name:e.target.value}:x))}/></label>
                  <p className="break-all text-xs text-muted">{b.file ? `${b.file.name} · ${(b.file.size/1048576).toFixed(2)} MB · Pending upload` : "Already uploaded"}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" className={controlClass} disabled={previewingBrochure} onClick={()=>void previewBrochure(b)}>Preview PDF</button>
                    <label className={`${controlClass} cursor-pointer`}>Replace PDF<input type="file" accept="application/pdf,.pdf" className="sr-only" onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(!file)return;if(!validBrochure(file)){setBrochureError("Choose a PDF up to 25 MB.");return;}setBrochureError("");setBrochures(old=>old.map(x=>x.id===b.id?{...x,file}:x));}}/></label>
                    {b.path && b.file && <button type="button" className={controlClass} onClick={()=>setBrochures(old=>old.map(x=>x.id===b.id?{...x,file:undefined}:x))}>Cancel Replacement</button>}
                    <button type="button" className={controlClass} disabled={i===0} onClick={()=>moveBrochure(i,-1)}>Move up</button>
                    <button type="button" className={controlClass} disabled={i===brochures.length-1} onClick={()=>moveBrochure(i,1)}>Move down</button>
                  </div>
                </div>)}
              </div>
              <p className="mt-4 text-xs text-muted">Protected access: customers must submit contact details to unlock the brochures. Changes take effect after saving.</p>

            </section>

            {/* 10 NEARBY LANDMARKS */}

            <section className={sectionClass}>

              <SectionHeading
                number="10"
                title="Nearby Landmarks"
                description="Update nearby airports, schools, hospitals, malls and business districts."
              />

              <div className="space-y-4">

                {nearbyPlaces.map((place, index) => (

                  <div
                    key={index}
                    className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
                  >

                    <input
                      aria-label={`Landmark ${index + 1} name`}
                      value={place.name}
                      onChange={(e) =>
                        updateNearbyPlace(
                          index,
                          "name",
                          e.target.value
                        )
                      }
                      placeholder="e.g. International Airport"
                      className={inputClass}
                    />

                    <input
                      aria-label={`Landmark ${index + 1} distance`}
                      value={place.distance}
                      onChange={(e) =>
                        updateNearbyPlace(
                          index,
                          "distance",
                          e.target.value
                        )
                      }
                      placeholder="e.g. 8 km"
                      className={inputClass}
                    />

                    <button
                      type="button"
                      onClick={() =>
                        removeNearbyPlace(index)
                      }
                      className={removeClass}
                    >
                      Remove
                    </button>

                  </div>

                ))}

              </div>

              <button
                type="button"
                onClick={addNearbyPlace}
                className={`${actionClass} mt-5`}
              >
                + Add Nearby Landmark
              </button>

            </section>

            {/* 11 RERA REGISTRATION */}

            <section className={sectionClass}>

              <SectionHeading
                number="11"
                title="RERA Registration"
                description="Update the official project registration details."
              />

              <label className={labelClass}>

                RERA Registration Number

                <input
                  name="rera_number"
                  value={formData.rera_number}
                  onChange={handleChange}
                  placeholder="Enter RERA registration number"
                  className={`${inputClass} mt-2`}
                />

              </label>

              <p className="mt-3 text-xs leading-relaxed text-muted">
                Verify the registration number against
                the official state RERA records before
                publishing changes.
              </p>

            </section>

            {/* 12 LISTING SETTINGS */}

            <section className={sectionClass}>

              <SectionHeading
                number="12"
                title="Listing Settings"
                description="Manage property visibility in featured and trending listings."
              />

              <div className="grid gap-4 md:grid-cols-2">
                <label
                  className={`flex cursor-pointer items-start gap-4 rounded-xl border p-5 ${
                    formData.is_featured
                      ? "border-brand-green-dark bg-green-50"
                      : "border-border-main bg-background"
                  }`}
                >

                  <input
                    type="checkbox"
                    checked={formData.is_featured}
                    onChange={(e) =>
                      setFormData((previous) => ({
                        ...previous,
                        is_featured: e.target.checked,
                      }))
                    }
                    className="mt-1 h-5 w-5 shrink-0 accent-[#087D23]"
                  />

                  <div>

                    <p className="font-semibold">
                      Featured Property
                    </p>

                    <p className="mt-2 text-sm text-muted">
                      Include this property in the
                      featured properties section
                      on the homepage.
                    </p>

                  </div>

                </label>

                <label
                  className={`flex cursor-pointer items-start gap-4 rounded-xl border p-5 ${
                    formData.is_trending
                      ? "border-[#D4B800] bg-yellow-50"
                      : "border-border-main bg-background"
                  }`}
                >

                  <input
                    type="checkbox"
                    checked={formData.is_trending}
                    onChange={(e) =>
                      setFormData((previous) => ({
                        ...previous,
                        is_trending: e.target.checked,
                      }))
                    }
                    className="mt-1 h-5 w-5 shrink-0 accent-[#087D23]"
                  />

                  <div>

                    <p className="font-semibold">
                      Trending Property
                    </p>

                    <p className="mt-2 text-sm text-muted">
                      Include this property in the
                      trending properties gallery on the
                      homepage under its selected city.
                    </p>

                  </div>

                </label>
              </div>

              <p className="mt-4 text-xs text-muted">
                Both settings are independent. Disabling them does not
                remove the property from regular listings.
              </p>

            </section>

          </fieldset>

          {/* PROPERTY SUMMARY */}

          <section className="mt-6 rounded-xl border border-border-main bg-white p-5 sm:p-7">

            <h2 className="mb-5 font-serif text-2xl">
              Property Summary
            </h2>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">

              {[
                {
                  label: "Images",
                  value: images.length,
                },
                {
                  label: "Amenities",
                  value: amenities.length,
                },
                {
                  label: "Floor Plans",
                  value: floorPlans.length,
                },
                {
                  label: "Highlights",
                  value: highlights.filter(
                    (item) =>
                      item.label.trim() &&
                      item.value.trim()
                  ).length,
                },
                {
                  label: "Landmarks",
                  value: nearbyPlaces.filter(
                    (item) =>
                      item.name.trim() &&
                      item.distance.trim()
                  ).length,
                },
                {
                  label: "Brochures",
                  value: brochures.length,
                },
              ].map((item) => (

                <div
                  key={item.label}
                  className="rounded-lg border border-border-main bg-background p-4 text-center"
                >

                  <p className="font-serif text-2xl text-brand-green-dark">
                    {item.value}
                  </p>

                  <p className="mt-2 text-xs text-muted">
                    {item.label}
                  </p>

                </div>

              ))}

            </div>

          </section>

          {/* UPLOAD PROGRESS */}

          {saving && (

            <section
              aria-live="polite"
              className="mt-6 rounded-xl border border-green-200 bg-white p-6"
            >

              <div className="mb-4 flex items-center justify-between gap-4">

                <p className="text-sm font-medium">
                  {uploadStatus}
                </p>

                <span className="text-sm font-semibold text-brand-green-dark">
                  {progress}%
                </span>

              </div>

              <div
                role="progressbar"
                aria-label="Property update progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                className="h-3 overflow-hidden rounded-full bg-gray-100"
              >

                <div
                  className="h-full rounded-full bg-brand-green-dark transition-all duration-500"
                  style={{
                    width: `${progress}%`,
                  }}
                />

              </div>

              <p className="mt-4 text-xs text-muted">
                Please do not close or refresh this
                page while changes are being saved.
              </p>

            </section>

          )}

          {/* SAVE BUTTONS */}

          <div className="mt-6 flex flex-col-reverse gap-4 rounded-xl border border-border-main bg-white p-5 sm:flex-row sm:items-center sm:justify-between">

            {!saving && (

              <Link
                href="/gupta"
                className="rounded-lg border border-border-main px-8 py-4 text-center text-sm font-medium hover:border-brand-green-dark hover:text-brand-green-dark"
              >
                Cancel
              </Link>

            )}

            <button
              type="submit"
              disabled={saving}
              className="flex min-h-[54px] flex-1 items-center justify-center gap-3 rounded-lg bg-brand-navy px-8 py-4 text-sm font-semibold uppercase tracking-wider text-white transition-colors hover:bg-brand-green-dark disabled:cursor-not-allowed disabled:opacity-50"
            >

              {saving ? (

                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />

                  {uploadStatus ||
                    "Saving Changes..."}
                </>

              ) : (

                "Save Property Changes →"

              )}

            </button>

          </div>

        </form>

        <footer className="mt-8 text-center">

          <p className="text-xs text-muted">
            RAON ESTATE · Property Management System
          </p>

          <p className="mt-2 text-[10px] uppercase tracking-widest text-brand-navy">
            A Dream Home With Us For You
          </p>

        </footer>

      </div>

    </main>
  );
}
