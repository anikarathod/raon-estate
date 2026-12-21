import {
  Building2,
  ShieldCheck,
  MapPin,
  Handshake,
  House,
  HeartHandshake,
} from "lucide-react";

const advantages = [
  {
    icon: Building2,
    title: "Leading Developers",
    description:
      "Explore exceptional properties from reputed and established real estate developers.",
  },
  {
    icon: ShieldCheck,
    title: "Transparent Guidance",
    description:
      "Clear information, honest communication and professional guidance at every step.",
  },
  {
    icon: MapPin,
    title: "Expertise Across 3 Cities",
    description:
      "Discover premium property opportunities across Hyderabad, Goa and Bangalore.",
  },
  {
    icon: Handshake,
    title: "Personalised Assistance",
    description:
      "Property recommendations tailored to your lifestyle, preferences and budget.",
  },
  {
    icon: House,
    title: "Curated Properties",
    description:
      "Carefully selected apartments, luxury villas and residential plots.",
  },
  {
    icon: HeartHandshake,
    title: "End-to-End Support",
    description:
      "Dedicated assistance from your first enquiry and site visit to your purchase decision.",
  },
];

export default function WhyChooseUs() {
  return (
    <section
      aria-labelledby="why-choose-heading"
      className="bg-[#F5F2E9] px-5 py-12 sm:px-8 sm:py-20 dark:bg-[#15132E]"
    >
      <div className="mx-auto max-w-7xl">
        {/* Section heading */}
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <h2
            id="why-choose-heading"
            className="font-serif text-3xl text-[#1D1945] dark:text-white sm:text-4xl lg:text-5xl"
          >
            Why Choose RAON ESTATE?
          </h2>

          <div
            aria-hidden="true"
            className="mx-auto mt-5 flex h-1 w-20 overflow-hidden rounded-full"
          >
            <span className="w-1/4 bg-[#FF0808]" />
            <span className="w-1/2 bg-[#12B51C]" />
            <span className="w-1/4 bg-[#F2D927]" />
          </div>

          <p className="mt-5 text-base leading-relaxed text-[#42485A] dark:text-white/80">
            Your property journey deserves trusted guidance,
            personalised service and exceptional opportunities.
          </p>
        </div>

        {/* Advantage cards */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {advantages.map(({ icon: Icon, title, description }) => (
            <article
              key={title}
              className="group relative h-full overflow-hidden rounded-2xl border border-[#C5A572]/35 bg-white p-7 hover:border-[#C5A572] hover:shadow-lg dark:bg-[#1D1945] motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:-translate-y-1 sm:p-8"
            >
              {/* Icon */}
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-[#EAF5EA] text-[#075C1A] dark:bg-white/10 dark:text-[#E2C58F]">
                <Icon
                  size={28}
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              </div>

              <h3 className="mb-3 font-serif text-2xl text-[#1D1945] dark:text-white">
                {title}
              </h3>

              <p className="text-sm leading-relaxed text-[#42485A] dark:text-white/80 sm:text-base">
                {description}
              </p>

              {/* Animated gold accent */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-[#C5A572] motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-x-100"
              />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}