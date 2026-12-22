"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronDown, LockKeyhole, Maximize2, X } from "lucide-react";
import PropertyEnquiryButton from "@/components/PropertyEnquiryButton";
import FloorPlanEnquiryPopup, { type UnlockedFloorPlan } from "@/components/FloorPlanEnquiryPopup";

export type FloorPlan = {
  id: string;
  configuration: string;
  area?: string;
  price?: string;
  hasImage?: boolean;
  description?: string;
};

type Props = {
  propertyId: string;
  propertyName: string;
  floorPlans?: FloorPlan[] | null;
};

type CachedAccess = { images: UnlockedFloorPlan[]; expiresAt: number };

function readCachedAccess(key: string): CachedAccess | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<CachedAccess>;
    if (
      typeof value.expiresAt !== "number" ||
      !Number.isFinite(value.expiresAt) ||
      value.expiresAt <= Date.now() ||
      value.expiresAt > Date.now() + 3600000 ||
      !Array.isArray(value.images)
    ) {
      sessionStorage.removeItem(key);
      return null;
    }
    const images = value.images.filter(image =>
      image && typeof image.id === "string" &&
      /^floor-plan-\d+$/.test(image.id) &&
      typeof image.url === "string" && /^https:\/\//i.test(image.url)
    );
    if (!images.length) {
      sessionStorage.removeItem(key);
      return null;
    }
    return { images, expiresAt: value.expiresAt };
  } catch {
    return null;
  }
}

function removeCachedAccess(key: string) {
  try { sessionStorage.removeItem(key); } catch { /* storage may be disabled */ }
}

export default function PropertyFloorPlans({ propertyId, propertyName, floorPlans }: Props) {
  const plans = floorPlans ?? [];
  const [selected, setSelected] = useState("All");
  const [pendingPlan, setPendingPlan] = useState<FloorPlan | null>(null);
  const [activePlan, setActivePlan] = useState<FloorPlan | null>(null);
  const [images, setImages] = useState<UnlockedFloorPlan[]>([]);
  const [expiresAt, setExpiresAt] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const cacheKey = `raon-floor-plans-access-v1:${propertyId}`;
  const availablePlans = plans.filter(plan => plan.hasImage);
  const hasAccess = expiresAt > 0 && images.length > 0;

  const configurations = ["All", ...Array.from(new Set(plans.map(plan => plan.configuration)))];
  const filteredPlans = selected === "All"
    ? plans
    : plans.filter(plan => plan.configuration === selected);
  const activeImage = images.find(image => image.id === activePlan?.id);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!activeImage || !dialog) return;
    if (!dialog.open) dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, [activeImage]);

  // Recover the signed URLs from the same browser tab after a refresh,
  // without saving the visitor's name, phone number or email.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const cached = readCachedAccess(cacheKey);
      if (cached) {
        setImages(cached.images);
        setExpiresAt(cached.expiresAt);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [cacheKey]);

  // Preserve the server-issued access duration with a fixed expiration time.
  useEffect(() => {
    if (!expiresAt) return;
    const timer = window.setTimeout(() => {
      setImages([]);
      setActivePlan(null);
      setExpiresAt(0);
      removeCachedAccess(cacheKey);
    }, Math.max(0, expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expiresAt, cacheKey]);

  useEffect(() => {
    if (stripRef.current) stripRef.current.scrollLeft = 0;
  }, [selected]);

  function openUnlock(plan?: FloorPlan) {
    // One enquiry requests ALL images for the property.
    const first = plan?.hasImage ? plan :
      filteredPlans.find(item => item.hasImage) ?? availablePlans[0];
    if (!first) return;
    if (expiresAt > Date.now() && images.length) {
      // An active grant must not trigger another lead submission.
      if (images.some(image => image.id === first.id)) setActivePlan(first);
      return;
    }
    setImages([]);
    setActivePlan(null);
    setExpiresAt(0);
    removeCachedAccess(cacheKey);
    setPendingPlan(first);
  }

  function viewPlan(plan: FloorPlan) {
    if (expiresAt > Date.now() && images.some(image => image.id === plan.id)) {
      setActivePlan(plan);
    } else if (expiresAt <= Date.now()) {
      openUnlock(plan);
    }
  }

  function unlock(newImages: UnlockedFloorPlan[], seconds: number) {
    if (!Number.isFinite(seconds) || seconds <= 0 || !newImages.length) {
      setImages([]);
      setActivePlan(null);
      setExpiresAt(0);
      setPendingPlan(null);
      removeCachedAccess(cacheKey);
      return;
    }
    const expiry = Date.now() + Math.min(seconds, 3600) * 1000;
    const access = { images: newImages, expiresAt: expiry };
    try { sessionStorage.setItem(cacheKey, JSON.stringify(access)); } catch { /* storage may be disabled */ }
    setImages(newImages);
    setExpiresAt(expiry);
    setActivePlan(pendingPlan);
    setPendingPlan(null);
  }

  if (!plans.length) return null;

  return (
    <section
      id="floor-plans"
      className="scroll-mt-28 min-w-0 rounded-xl border border-border-main bg-background p-3.5 sm:scroll-mt-32 sm:rounded-2xl sm:p-9"
    >
      <p className="mb-3 hidden text-xs font-semibold uppercase tracking-[0.25em] text-champagne sm:block">
        Designed Around You
      </p>
      <h2 className="break-words [overflow-wrap:anywhere] font-serif text-xl font-semibold leading-tight text-foreground sm:text-4xl">
        Floor Plans &amp; Configurations
      </h2>
      <div className="mb-3 mt-2 h-px w-10 bg-champagne sm:my-5 sm:w-14" />
      <p className="mb-3 text-[13px] leading-relaxed text-muted sm:mb-7 sm:text-sm">
        Submit your details once to view all available floor plans for this property.
      </p>

      {/* One property-level unlock control, not one form per floor plan. */}
      {availablePlans.length > 0 && (
        hasAccess ? (
          <div role="status" className="mb-3 flex min-w-0 items-start gap-2 rounded-xl border border-[#C9E9CE] bg-[#E3F6E7] p-3 text-[#087D23] sm:mb-6 sm:items-center">
            <CheckCircle2 size={21} className="shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">{images.length} floor {images.length === 1 ? "plan" : "plans"} unlocked</p>
              <p className="mt-0.5 text-xs">You can view all unlocked images without submitting your details again during this access period.</p>
            </div>
          </div>
        ) : (
          <div className="mb-3 flex min-w-0 flex-col gap-2.5 rounded-xl border border-border-main bg-card p-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between sm:p-4">
            <div className="flex min-w-0 items-center gap-2">
              <LockKeyhole size={20} className="shrink-0 text-[#087D23]" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold">Unlock All Floor Plans</p>
                <p className="text-xs text-muted">One enquiry for {availablePlans.length} available {availablePlans.length === 1 ? "plan" : "plans"}.</p>
              </div>
            </div>
            <button type="button" onClick={() => openUnlock()} className="min-h-11 w-full shrink-0 rounded-lg bg-[#087D23] px-4 py-2 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:w-auto">
              Unlock All Floor Plans
            </button>
          </div>
        )
      )}

      {/* Configuration chips: native touch scrolling on phones, wrapping on desktop. */}
      <div
        role="group"
        aria-label="Filter floor plan configurations"
        className="mb-3 flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mb-8 sm:flex-wrap sm:gap-3 sm:overflow-visible sm:pb-0"
      >
        {configurations.map(configuration => (
          <button
            key={configuration}
            type="button"
            aria-pressed={selected === configuration}
            onClick={() => setSelected(configuration)}
            className={`min-h-11 shrink-0 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#087D23] sm:px-5 sm:py-2.5 sm:text-sm ${selected === configuration ? "border-champagne bg-champagne text-charcoal" : "border-border-main bg-card text-foreground hover:border-champagne"}`}
          >
            {configuration}
          </button>
        ))}
      </div>

      <div className="mb-2 flex items-center justify-between gap-2 sm:hidden">
        <p className="text-xs text-muted">
          {filteredPlans.length} {filteredPlans.length === 1 ? "floor plan" : "floor plans"}
        </p>
        {filteredPlans.length > 1 && (
          <p className="text-[11px] font-medium text-muted">Swipe to explore</p>
        )}
      </div>

      {/* Horizontal snap list on mobile; original two-column layout on desktop. */}
      <div
        ref={stripRef}
        tabIndex={filteredPlans.length > 1 ? 0 : undefined}
        aria-label="Floor plan cards"
        className="flex min-w-0 max-w-full snap-x snap-proximity items-stretch gap-3 overflow-x-auto overscroll-x-contain pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#087D23] sm:grid sm:snap-none sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:pb-0"
      >
        {filteredPlans.map(plan => {
          const image = images.find(item => item.id === plan.id);
          const description = plan.description?.trim() || "";
          const longDescription = description.length > 125;
          const preview = longDescription
            ? description.slice(0, 125).replace(/\s+\S*$/, "") + "…"
            : description;

          return (
            <article
              key={plan.id}
              className={`flex min-w-0 shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-border-main bg-card sm:w-auto ${filteredPlans.length > 1 ? "w-[92%]" : "w-full"}`}
            >
              {image ? (
                <button
                  type="button"
                  onClick={() => viewPlan(plan)}
                  className="group relative block aspect-[4/3] w-full overflow-hidden bg-white sm:aspect-[4/3]"
                  aria-label={`View ${plan.configuration} floor plan`}
                >
                  <Image
                    src={image.url}
                    alt={`${plan.configuration} floor plan`}
                    fill
                    unoptimized
                    sizes="(min-width: 768px) 400px, 80vw"
                    className="object-contain p-2 sm:p-5"
                  />
                  <span className="absolute bottom-2 right-2 inline-flex items-center gap-1.5 rounded-md bg-charcoal px-2.5 py-2 text-[11px] font-medium text-white sm:bottom-3 sm:right-3 sm:px-3 sm:py-2 sm:text-xs">
                    <Maximize2 size={12} aria-hidden="true" /> View Fullscreen
                  </span>
                </button>
              ) : plan.hasImage && !hasAccess ? (
                <div className="flex min-h-[96px] w-full flex-col items-center justify-center gap-1.5 bg-background p-2.5 text-center sm:aspect-[4/3] sm:min-h-[138px] sm:gap-3 sm:p-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border-main bg-card text-[#087D23] sm:h-14 sm:w-14">
                    <LockKeyhole className="h-5 w-5 sm:h-[26px] sm:w-[26px]" strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <span className="font-serif text-sm font-semibold sm:text-xl">Floor Plan Locked</span>
                  <span className="text-xs text-muted">Use Unlock All Floor Plans above.</span>
                </div>
              ) : (
                <div className="flex min-h-[96px] items-center justify-center bg-background p-3 text-center text-xs text-muted sm:aspect-[4/3] sm:min-h-[100px] sm:p-6 sm:text-sm">
                  Request the floor plan from our team.
                </div>
              )}

              <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-6">
                <h3 className="mb-2 break-words [overflow-wrap:anywhere] font-serif text-lg font-semibold leading-tight sm:mb-4 sm:text-2xl">
                  {plan.configuration}
                </h3>

                <div className="mb-2 grid grid-cols-2 gap-2 border-y border-border-main py-2 sm:mb-5 sm:gap-4 sm:py-4">
                  <div className="min-w-0">
                    <p className="mb-1 text-[11px] font-medium text-muted sm:mb-2 sm:text-xs">Unit Size</p>
                    <p className="break-words [overflow-wrap:anywhere] text-[13px] font-semibold leading-snug sm:text-sm">{plan.area || "On Request"}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="mb-1 text-[11px] font-medium text-muted sm:mb-2 sm:text-xs">Price</p>
                    <p className="break-words [overflow-wrap:anywhere] text-[13px] font-semibold leading-snug text-champagne sm:text-sm">{plan.price || "On Request"}</p>
                  </div>
                </div>

                {description && (
                  longDescription ? (
                    <>
                      <details className="group mb-2 sm:hidden">
                        <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                          <span className="block break-words text-xs leading-relaxed text-muted group-open:hidden">{preview}</span>
                          <span className="inline-flex min-h-10 items-center gap-1 text-xs font-semibold text-[#087D23] group-open:hidden">
                            Read More <ChevronDown size={12} aria-hidden="true" />
                          </span>
                          <span className="hidden min-h-10 items-center gap-1 text-xs font-semibold text-[#087D23] group-open:inline-flex">
                            Read Less <ChevronDown size={12} className="rotate-180" aria-hidden="true" />
                          </span>
                        </summary>
                        <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-xs leading-relaxed text-muted">{description}</p>
                      </details>
                      <p className="mb-5 hidden whitespace-pre-wrap break-words text-sm leading-relaxed text-muted sm:block">{description}</p>
                    </>
                  ) : (
                    <p className="mb-3 whitespace-pre-wrap break-words text-xs leading-relaxed text-muted sm:mb-5 sm:text-sm">{description}</p>
                  )
                )}

                <div className="mt-auto pt-1 [&>*]:min-w-0 [&>*]:min-h-11 [&>*]:w-full">
                  <PropertyEnquiryButton label="Enquire About This Plan" className="w-full" />
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Keep the existing enquiry and server-side unlock flow unchanged. */}
      {pendingPlan && (
        <FloorPlanEnquiryPopup
          propertyId={propertyId}
          propertyName={propertyName}
          planId={pendingPlan.id}
          onClose={() => setPendingPlan(null)}
          onUnlock={unlock}
        />
      )}

      {activePlan && activeImage && (
        <dialog
          ref={dialogRef}
          onCancel={event => { event.preventDefault(); setActivePlan(null); }}
          aria-label={`${activePlan.configuration} floor plan`}
          className="fixed inset-0 m-auto max-h-[95dvh] w-[95vw] max-w-6xl overflow-auto rounded-xl bg-background p-2.5 text-foreground backdrop:bg-black/90 max-sm:h-[100dvh] max-sm:max-h-none max-sm:w-full max-sm:max-w-none max-sm:overflow-hidden max-sm:rounded-none max-sm:p-0 sm:p-4"
        >
          <div className="max-sm:flex max-sm:h-full max-sm:min-h-0 max-sm:flex-col max-sm:pb-[env(safe-area-inset-bottom,0px)]">
          <div className="mb-2 flex min-w-0 items-center justify-between gap-2 max-sm:mb-0 max-sm:shrink-0 max-sm:border-b max-sm:border-border-main max-sm:px-3 max-sm:pt-[calc(8px+env(safe-area-inset-top,0px))] max-sm:pb-2 sm:mb-4 sm:gap-4">
            <h3 className="min-w-0 break-words [overflow-wrap:anywhere] font-serif text-base sm:text-xl">
              {activePlan.configuration} Floor Plan
            </h3>
            <button
              type="button"
              onClick={() => setActivePlan(null)}
              aria-label="Close floor plan"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-card"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <div className="relative min-h-0 min-w-0 bg-white max-sm:flex-1 sm:h-[70dvh]">
            <Image
              src={activeImage.url}
              alt={`${activePlan.configuration} floor plan`}
              fill
              unoptimized
              sizes="95vw"
              className="object-contain p-2 sm:p-3"
            />
          </div>
          </div>
        </dialog>
      )}
    </section>
  );
}
