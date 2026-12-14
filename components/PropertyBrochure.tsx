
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
      <div className="flex min-h-[300px] items-center justify-center rounded-xl bg-[#F7F4ED]">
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

  const [unlockedUrl, setUnlockedUrl] =
    useState<string | null>(null);

  function handleUnlock(url: string) {
    setUnlockedUrl(url);
    setShowPopup(false);
  }

  return (
    <section
      id="brochure"
      className="scroll-mt-32 space-y-5"
    >
      {/* Section heading */}

      <h2 className="font-serif text-3xl text-[#1D1945] sm:text-4xl">
        Project Brochure
      </h2>

      {/* Interactive brochure after enquiry */}

      {unlockedUrl ? (
        <BrochureFlipbook
          brochureUrl={unlockedUrl}
          propertyName={propertyName}
        />
      ) : hasBrochure ? (

        /* View Brochure Button */

        <button
          type="button"
          onClick={() => setShowPopup(true)}
          className="inline-flex w-full items-center justify-center gap-3 rounded-lg bg-[#087D23] px-6 py-4 text-sm font-semibold text-white transition-colors hover:bg-[#06651C] sm:w-auto"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 7v14M3 18V5c4-2 7-1 9 2 2-3 5-4 9-2v13c-4-2-7-1-9 3-2-4-5-5-9-3Z" />
          </svg>

          View Brochure
        </button>

      ) : (

        /* If brochure is unavailable */

        <PropertyEnquiryButton
          label="Request Brochure"
        />

      )}

      {/* Mandatory customer details popup */}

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
