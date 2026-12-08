
"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import PropertyEnquiryButton from "@/components/PropertyEnquiryButton";

export type FloorPlan = {
  id?: string;
  configuration: string;
  area?: string;
  price?: string;
  image?: string;
  description?: string;
};

type Props = {
  floorPlans?: FloorPlan[] | null;
};

export default function PropertyFloorPlans({
  floorPlans,
}: Props) {
  const plans = floorPlans ?? [];

  const [selected, setSelected] = useState("All");
  const [activeImage, setActiveImage] =
    useState<FloorPlan | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);

  const configurations = [
    "All",
    ...Array.from(
      new Set(
        plans.map((plan) => plan.configuration)
      )
    ),
  ];

  const filteredPlans =
    selected === "All"
      ? plans
      : plans.filter(
          (plan) => plan.configuration === selected
        );

  useEffect(() => {
    const dialog = dialogRef.current;

    if (activeImage && dialog && !dialog.open) {
      dialog.showModal();
    }
  }, [activeImage]);

  function closeGallery() {
    dialogRef.current?.close();
    setActiveImage(null);
  }

  if (plans.length === 0) return null;

  return (
    <section
      id="floor-plans"
      className="scroll-mt-32 rounded-2xl border border-border-main bg-background p-6 sm:p-9"
    >

      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-champagne">
        Designed Around You
      </p>

      <h2 className="font-serif text-3xl sm:text-4xl">
        Floor Plans & Configurations
      </h2>

      <div className="my-5 h-px w-14 bg-champagne" />

      <p className="mb-7 text-sm leading-relaxed text-muted">
        Explore available configurations and find
        a layout that suits your lifestyle.
      </p>

      {/* CONFIGURATION FILTERS */}

      <div className="mb-8 flex flex-wrap gap-3">

        {configurations.map((configuration) => (

          <button
            key={configuration}
            type="button"
            aria-pressed={selected === configuration}
            onClick={() => setSelected(configuration)}
            className={`rounded-lg border px-5 py-2.5 text-sm font-medium transition-colors ${
              selected === configuration
                ? "border-champagne bg-champagne text-charcoal"
                : "border-border-main bg-card text-foreground hover:border-champagne"
            }`}
          >
            {configuration}
          </button>

        ))}

      </div>

      {/* FLOOR PLAN CARDS */}

      <div className="grid gap-6 sm:grid-cols-2">

        {filteredPlans.map((plan, index) => (

          <article
            key={plan.id ?? index}
            className="overflow-hidden rounded-xl border border-border-main bg-card"
          >

            {plan.image ? (

              <button
                type="button"
                onClick={() => setActiveImage(plan)}
                className="group relative block aspect-[4/3] w-full overflow-hidden bg-white"
                aria-label={`View ${plan.configuration} floor plan`}
              >

                <Image
                  src={plan.image}
                  alt={`${plan.configuration} floor plan`}
                  fill
                  unoptimized
                  sizes="(min-width: 768px) 400px, 100vw"
                  className="object-contain p-5 transition-transform duration-500 group-hover:scale-105"
                />

                <span className="absolute bottom-3 right-3 rounded-lg bg-charcoal px-3 py-2 text-xs text-white">
                  ⛶ View Fullscreen
                </span>

              </button>

            ) : (

              <div className="flex aspect-[4/3] items-center justify-center bg-background p-6 text-center text-sm text-muted">
                Request the floor plan from our team.
              </div>

            )}

            <div className="p-6">

              <h3 className="mb-4 font-serif text-2xl">
                {plan.configuration}
              </h3>

              <div className="mb-5 grid grid-cols-2 gap-4 border-y border-border-main py-4">

                <div>
                  <p className="mb-2 text-xs text-muted">
                    Unit Size
                  </p>

                  <p className="text-sm font-semibold">
                    {plan.area || "On Request"}
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-xs text-muted">
                    Price
                  </p>

                  <p className="text-sm font-semibold text-champagne">
                    {plan.price || "On Request"}
                  </p>
                </div>

              </div>

              {plan.description && (
                <p className="mb-5 text-sm leading-relaxed text-muted">
                  {plan.description}
                </p>
              )}

              <PropertyEnquiryButton
                label="Enquire About This Plan"
                className="w-full"
              />

            </div>

          </article>

        ))}

      </div>

      {/* FULLSCREEN FLOOR PLAN */}

      {activeImage && (

        <dialog
          ref={dialogRef}
          onCancel={(event) => {
            event.preventDefault();
            closeGallery();
          }}
          className="fixed inset-0 m-auto max-h-[95dvh] w-[95vw] max-w-6xl overflow-auto rounded-xl bg-background p-4 text-foreground backdrop:bg-black/90"
        >

          <div className="mb-4 flex items-center justify-between gap-4">

            <h3 className="font-serif text-xl">
              {activeImage.configuration} Floor Plan
            </h3>

            <button
              type="button"
              onClick={closeGallery}
              aria-label="Close floor plan"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-card text-2xl"
            >
              ×
            </button>

          </div>

          <div className="relative h-[70dvh] bg-white">

            <Image
              src={activeImage.image!}
              alt={`${activeImage.configuration} floor plan`}
              fill
              unoptimized
              sizes="95vw"
              className="object-contain p-3"
            />

          </div>

        </dialog>

      )}

    </section>
  );
}
