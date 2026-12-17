"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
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
type Props = { propertyId: string; propertyName: string; floorPlans?: FloorPlan[] | null };

export default function PropertyFloorPlans({ propertyId, propertyName, floorPlans }: Props) {
  const plans = floorPlans ?? [];
  const [selected, setSelected] = useState("All");
  const [pendingPlan, setPendingPlan] = useState<FloorPlan | null>(null);
  const [activePlan, setActivePlan] = useState<FloorPlan | null>(null);
  const [images, setImages] = useState<UnlockedFloorPlan[]>([]);
  const [accessDuration, setAccessDuration] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const configurations = ["All", ...Array.from(new Set(plans.map(plan => plan.configuration)))];
  const filteredPlans = selected === "All" ? plans : plans.filter(plan => plan.configuration === selected);
  const activeImage = images.find(image => image.id === activePlan?.id);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!activeImage || !dialog) return;
    if (!dialog.open) dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, [activeImage]);

  useEffect(() => {
    if (!accessDuration) return;
    const timer = window.setTimeout(() => {
      setImages([]);
      setActivePlan(null);
      setAccessDuration(0);
    }, accessDuration);
    return () => window.clearTimeout(timer);
  }, [accessDuration]);

  function viewPlan(plan: FloorPlan) {
    if (accessDuration > 0 && images.some(image => image.id === plan.id)) {
      setActivePlan(plan);
    } else {
      setImages([]);
      setActivePlan(null);
      setAccessDuration(0);
      setPendingPlan(plan);
    }
  }

  function unlock(newImages: UnlockedFloorPlan[], seconds: number) {
    setImages(newImages);
    setAccessDuration(seconds * 1000);
    setActivePlan(pendingPlan);
    setPendingPlan(null);
  }

  if (!plans.length) return null;
  return (
    <section id="floor-plans" className="scroll-mt-32 rounded-2xl border border-border-main bg-background p-6 sm:p-9">
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-champagne">Designed Around You</p>
      <h2 className="font-serif text-3xl sm:text-4xl">Floor Plans &amp; Configurations</h2>
      <div className="my-5 h-px w-14 bg-champagne"/>
      <p className="mb-7 text-sm leading-relaxed text-muted">Explore available configurations and unlock the floor plans to view each layout.</p>
      <div className="mb-8 flex flex-wrap gap-3">
        {configurations.map(configuration => (
          <button key={configuration} type="button" aria-pressed={selected === configuration} onClick={() => setSelected(configuration)}
            className={`rounded-lg border px-5 py-2.5 text-sm font-medium transition-colors ${selected === configuration ? "border-champagne bg-champagne text-charcoal" : "border-border-main bg-card text-foreground hover:border-champagne"}`}>
            {configuration}
          </button>
        ))}
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        {filteredPlans.map(plan => {
          const image = images.find(item => item.id === plan.id);
          return (
            <article key={plan.id} className="overflow-hidden rounded-xl border border-border-main bg-card">
              {image ? (
                <button type="button" onClick={() => viewPlan(plan)} className="group relative block aspect-[4/3] w-full overflow-hidden bg-white" aria-label={`View ${plan.configuration} floor plan`}>
                  <Image src={image.url} alt={`${plan.configuration} floor plan`} fill unoptimized sizes="(min-width: 768px) 400px, 100vw" className="object-contain p-5"/>
                  <span className="absolute bottom-3 right-3 rounded-lg bg-charcoal px-3 py-2 text-xs text-white">View Fullscreen</span>
                </button>
              ) : plan.hasImage ? (
                <button type="button" onClick={() => viewPlan(plan)} className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 bg-background p-5 text-center hover:bg-[#EDE8DC]">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full border border-border-main bg-card text-champagne">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4M12 15v3"/></svg>
                  </span>
                  <span className="font-serif text-xl font-semibold">Floor Plan Locked</span>
                  <span className="rounded-lg bg-[#087D23] px-4 py-3 text-sm font-semibold text-white">Unlock Floor Plan</span>
                </button>
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center bg-background p-6 text-center text-sm text-muted">Request the floor plan from our team.</div>
              )}
              <div className="p-6">
                <h3 className="mb-4 font-serif text-2xl">{plan.configuration}</h3>
                <div className="mb-5 grid grid-cols-2 gap-4 border-y border-border-main py-4">
                  <div><p className="mb-2 text-xs text-muted">Unit Size</p><p className="text-sm font-semibold">{plan.area || "On Request"}</p></div>
                  <div><p className="mb-2 text-xs text-muted">Price</p><p className="text-sm font-semibold text-champagne">{plan.price || "On Request"}</p></div>
                </div>
                {plan.description && <p className="mb-5 text-sm leading-relaxed text-muted">{plan.description}</p>}
                <PropertyEnquiryButton label="Enquire About This Plan" className="w-full"/>
              </div>
            </article>
          );
        })}
      </div>
      {pendingPlan && <FloorPlanEnquiryPopup propertyId={propertyId} propertyName={propertyName} planId={pendingPlan.id} onClose={() => setPendingPlan(null)} onUnlock={unlock}/>}
      {activePlan && activeImage && (
        <dialog ref={dialogRef} onCancel={event => { event.preventDefault(); setActivePlan(null); }} aria-label={`${activePlan.configuration} floor plan`}
          className="fixed inset-0 m-auto max-h-[95dvh] w-[95vw] max-w-6xl overflow-auto rounded-xl bg-background p-4 text-foreground backdrop:bg-black/90">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h3 className="font-serif text-xl">{activePlan.configuration} Floor Plan</h3>
            <button type="button" onClick={() => setActivePlan(null)} aria-label="Close floor plan" className="flex h-10 w-10 items-center justify-center rounded-full bg-card text-2xl">×</button>
          </div>
          <div className="relative h-[70dvh] bg-white">
            <Image src={activeImage.url} alt={`${activePlan.configuration} floor plan`} fill unoptimized sizes="95vw" className="object-contain p-3"/>
          </div>
        </dialog>
      )}
    </section>
  );
}
