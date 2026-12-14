
"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import PropertyEnquiryButton from "@/components/PropertyEnquiryButton";
import BrochureEnquiryPopup from "@/components/BrochureEnquiryPopup";

const BrochureFlipbook = dynamic(
  () => import("@/components/BrochureFlipbook"),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[300px] items-center justify-center rounded-2xl bg-[#F7F4ED]">
        <p className="text-sm text-[#1D1945]">
          Preparing interactive brochure...
        </p>
      </div>
    ),
  }
);

type Props = {
  propertyId: string;
  propertyName: string;
  hasBrochure: boolean;
};

export default function PropertyBrochure({
  propertyId,
  propertyName,
  hasBrochure,
}: Props) {
  const [showPopup, setShowPopup] = useState(false);
  const [unlockedUrl, setUnlockedUrl] = useState<string | null>(null);

  function handleUnlock(url: string) {
    setUnlockedUrl(url);
    setShowPopup(false);
  }

  return (
    <section
      id="brochure"
      className="scroll-mt-32 space-y-6"
    >
      {/* Section heading */}

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-[#087D23]">
          Discover More
        </p>

        <h2 className="font-serif text-3xl text-[#1D1945] sm:text-4xl">
          Project Brochure
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-[#687085]">
          Explore the detailed specifications, floor plans
          and lifestyle offerings for {propertyName}.
        </p>
      </div>

      {/* Unlocked interactive brochure */}

      {unlockedUrl ? (
        <BrochureFlipbook
          brochureUrl={unlockedUrl}
          propertyName={propertyName}
        />
      ) : (
        <div className="relative isolate overflow-hidden rounded-2xl border border-[#34305C] bg-[#1D1945] px-6 py-10 text-white sm:px-10 sm:py-14">

          {/* Decorative circles */}

          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full border border-[#F2D927]/10" />

          <div className="pointer-events-none absolute -right-10 -top-10 h-52 w-52 rounded-full border border-[#F2D927]/10" />

          <div className="relative flex flex-col items-center gap-8 lg:flex-row">

            {/* Premium book cover */}

            <div className="relative w-[190px] shrink-0 sm:w-[220px]">

              <div className="absolute inset-0 translate-x-2 translate-y-2 rounded-r-lg bg-[#C8C5BA]" />

              <div className="absolute inset-0 translate-x-1 translate-y-1 rounded-r-lg bg-[#F7F4ED]" />

              <div className="relative flex aspect-[3/4] flex-col items-center justify-between overflow-hidden rounded-r-lg border border-[#F2D927]/30 border-l-[8px] border-l-[#087D23] bg-gradient-to-br from-[#34305C] to-[#15112F] px-5 py-7 text-center shadow-2xl">

                <p className="text-[10px] font-semibold tracking-[0.2em] text-[#F2D927]">
                  RAON ESTATE
                </p>

                <div>
                  <svg
                    width="46"
                    height="46"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="mx-auto mb-5 text-[#F2D927]"
                    aria-hidden="true"
                  >
                    <path d="M12 7v14M3 18V5c4-2 7-1 9 2 2-3 5-4 9-2v13c-4-2-7-1-9 3-2-4-5-5-9-3Z" />
                  </svg>

                  <h3 className="break-words font-serif text-xl leading-tight text-white">
                    {propertyName}
                  </h3>

                  <div className="mx-auto my-4 h-px w-12 bg-[#F2D927]" />

                  <p className="text-[10px] uppercase tracking-[0.2em] text-white/70">
                    Project Brochure
                  </p>
                </div>

                <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] tracking-widest text-[#F2D927]">
                  PDF
                </span>

              </div>

              {hasBrochure && (
                <div className="absolute -bottom-3 -right-3 flex h-12 w-12 items-center justify-center rounded-full border-4 border-[#1D1945] bg-[#F2D927] text-[#1D1945]">

                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="3" y="11" width="18" height="11" rx="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4M12 15v3" />
                  </svg>

                </div>
              )}

            </div>

            {/* Brochure information */}

            <div className="flex-1 text-center lg:text-left">

              <span className="inline-flex rounded-full border border-[#F2D927]/30 bg-[#F2D927]/10 px-4 py-2 text-[10px] font-semibold uppercase tracking-widest text-[#F2D927]">
                Exclusive Project Access
              </span>

              <h3 className="mt-5 font-serif text-3xl leading-tight sm:text-4xl">
                Discover Your Future Home
              </h3>

              <p className="mt-4 text-sm leading-relaxed text-white/70">
                {hasBrochure
                  ? "Unlock the interactive project brochure and explore every page in a premium digital book experience."
                  : "Contact our property experts to request the latest project brochure and additional information."}
              </p>

              {hasBrochure && (
                <div className="mt-6 flex flex-wrap justify-center gap-2 lg:justify-start">

                  {[
                    "Interactive Flipbook",
                    "HD Pages",
                    "Mobile Friendly",
                    "Fullscreen View",
                  ].map((feature) => (
                    <span
                      key={feature}
                      className="rounded-full border border-white/15 bg-white/5 px-3 py-2 text-xs text-white/80"
                    >
                      {feature}
                    </span>
                  ))}

                </div>
              )}

              <div className="mt-8">

                {hasBrochure ? (
                  <button
                    type="button"
                    onClick={() => setShowPopup(true)}
                    className="inline-flex w-full items-center justify-center gap-3 rounded-xl bg-[#F2D927] px-6 py-4 text-sm font-bold text-[#1D1945] transition hover:bg-[#FFE65B] sm:w-auto"
                  >

                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="3" y="11" width="18" height="11" rx="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>

                    Unlock & View Brochure

                  </button>
                ) : (
                  <PropertyEnquiryButton
                    label="Request Brochure"
                  />
                )}

              </div>

              {hasBrochure && (
                <p className="mt-4 text-xs leading-relaxed text-white/50">
                  Submit your contact details to unlock
                  the complete brochure.
                </p>
              )}

            </div>

          </div>

        </div>
      )}

      {/* Customer details popup */}

      {showPopup && (
        <BrochureEnquiryPopup
          propertyId={propertyId}
          propertyName={propertyName}
          onClose={() => setShowPopup(false)}
          onUnlock={handleUnlock}
        />
      )}

    </section>
  );
}
