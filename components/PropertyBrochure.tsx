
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

// ==========================================
// SMALL BROCHURE ILLUSTRATION
// ==========================================

function BrochureIllustration() {
  return (
    <svg
      viewBox="0 0 130 165"
      className="h-auto w-[100px] shrink-0 drop-shadow-lg transition-transform duration-300 group-hover:-translate-y-1 sm:w-[130px]"
      aria-hidden="true"
    >
      {/* Book shadow */}

      <rect
        x="20"
        y="16"
        width="98"
        height="140"
        rx="5"
        fill="#DEDBD1"
      />

      {/* Book pages */}

      <rect
        x="16"
        y="11"
        width="98"
        height="140"
        rx="4"
        fill="#F7F4ED"
        stroke="#C6C3BA"
      />

      {/* Navy cover */}

      <rect
        x="10"
        y="6"
        width="99"
        height="140"
        rx="4"
        fill="#1D1945"
      />

      {/* Green spine */}

      <rect
        x="10"
        y="6"
        width="7"
        height="140"
        rx="2"
        fill="#087D23"
      />

      {/* Brand name */}

      <text
        x="63"
        y="24"
        fontSize="7"
        fontWeight="bold"
        textAnchor="middle"
        fill="#F2D927"
        letterSpacing="1"
      >
        RAON ESTATE
      </text>

      {/* Architectural illustration */}

      <rect
        x="24"
        y="35"
        width="73"
        height="65"
        fill="#B8D4DD"
      />

      <circle
        cx="85"
        cy="45"
        r="6"
        fill="#FFF4CD"
      />

      {[30, 53, 76].map((x, i) => (
        <g key={x}>
          <rect
            x={x}
            y={49 - i * 5}
            width="19"
            height={43 + i * 5}
            fill="#E9E4D6"
          />

          {[0, 1, 2, 3, 4].map((j) => (
            <g key={j}>
              <rect
                x={x + 3}
                y={54 - i * 5 + j * 7}
                width="5"
                height="4"
                fill="#6C8999"
              />

              <rect
                x={x + 11}
                y={54 - i * 5 + j * 7}
                width="5"
                height="4"
                fill="#6C8999"
              />
            </g>
          ))}
        </g>
      ))}

      {/* Landscape */}

      <path
        d="M24 92 H97 V100 H24Z"
        fill="#658B6B"
      />

      {/* Cover title */}

      <text
        x="62"
        y="116"
        fill="#FFFFFF"
        fontSize="8"
        textAnchor="middle"
        letterSpacing="1"
      >
        PROJECT
      </text>

      <text
        x="62"
        y="128"
        fill="#FFFFFF"
        fontSize="9"
        textAnchor="middle"
        letterSpacing="1"
      >
        BROCHURE
      </text>

      <path
        d="M44 135 H80"
        stroke="#F2D927"
        strokeWidth="1"
      />
    </svg>
  );
}

// ==========================================
// MAIN BROCHURE COMPONENT
// ==========================================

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

      {/* Interactive brochure after submission */}

      {unlockedUrl ? (
        <BrochureFlipbook
          brochureUrl={unlockedUrl}
          propertyName={propertyName}
        />
      ) : (
        <div className="group flex items-center gap-4 rounded-2xl border border-[#E5DFD3] bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:gap-7 sm:p-6">

          {/* Clickable brochure illustration */}

          {hasBrochure ? (
            <button
              type="button"
              onClick={() => setShowPopup(true)}
              aria-label={`View brochure for ${propertyName}`}
              className="shrink-0 cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#087D23]"
            >
              <BrochureIllustration />
            </button>
          ) : (
            <BrochureIllustration />
          )}

          {/* Brochure information */}

          <div className="min-w-0 flex-1">

            <h3 className="font-serif text-xl font-semibold text-[#1D1945] sm:text-2xl">
              Explore the Project
            </h3>

            <p className="mt-2 text-xs leading-relaxed text-[#687085] sm:text-sm">
              Floor plans, specifications & amenities.
            </p>

            <div className="mt-4">

              {hasBrochure ? (
                <button
                  type="button"
                  onClick={() => setShowPopup(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#087D23] px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#06651C] sm:gap-3 sm:px-6 sm:py-3.5 sm:text-sm"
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
                    className="shrink-0"
                    aria-hidden="true"
                  >
                    <path d="M12 7v14M3 18V5c4-2 7-1 9 2 2-3 5-4 9-2v13c-4-2-7-1-9 3-2-4-5-5-9-3Z" />
                  </svg>

                  View Brochure
                </button>
              ) : (
                <PropertyEnquiryButton
                  label="Request Brochure"
                />
              )}

            </div>

          </div>

        </div>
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
