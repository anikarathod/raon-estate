
"use client";

type PropertyEnquiryButtonProps = {
  label?: string;
  variant?: "primary" | "outline";
  className?: string;
};

export default function PropertyEnquiryButton({
  label = "Enquire Now",
  variant = "primary",
  className = "",
}: PropertyEnquiryButtonProps) {

  function handleClick() {
    window.dispatchEvent(
      new Event("raon:open-property-enquiry")
    );
  }

  const baseClass =
    "group inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-3 py-3.5 text-xs font-semibold transition-all duration-300 sm:px-6 sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#087D23] motion-reduce:transition-none";

  const variantClass =
    variant === "primary"
      ? "bg-[#087D23] text-white shadow-sm hover:bg-[#06651C] hover:shadow-md active:scale-[0.98]"
      : "border border-[#087D23] bg-white text-[#087D23] hover:bg-[#E3F6E7] active:scale-[0.98]";

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-haspopup="dialog"
      className={`${baseClass} ${variantClass} ${className}`}
    >

      <span>{label}</span>

      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="hidden shrink-0 transition-transform duration-300 group-hover:translate-x-1 sm:block motion-reduce:transform-none motion-reduce:transition-none"
      >
        <path d="M5 12h14" />
        <path d="m12 5 7 7-7 7" />
      </svg>

    </button>
  );
}
