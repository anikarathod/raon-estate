"use client";

import { useId } from "react";
import PropertyEnquiryPopup from "@/components/PropertyEnquiryPopup";

type Props = {
  propertyId: string;
  propertyName: string;
  city?: string;
  location?: string;
  price?: string;
  image?: string;
  builderName?: string;
  builderLogo?: string | null;
};

export default function PropertyCardEnquiry(props: Props) {
  const instanceId = useId();

  return (
    <>
      <button
        type="button"
        onClick={() =>
          window.dispatchEvent(
            new Event(
              `raon:open-card-enquiry:${instanceId}`
            )
          )
        }
        className="flex min-h-11 w-full items-center justify-center rounded-full bg-brand-green-dark px-2 py-3 text-center text-xs font-semibold text-white shadow-sm transition-all duration-300 hover:bg-brand-navy hover:shadow-md sm:text-sm"
      >
        Enquire Now
      </button>

      <PropertyEnquiryPopup
        {...props}
        manualOnly
        instanceId={instanceId}
      />
    </>
  );
}