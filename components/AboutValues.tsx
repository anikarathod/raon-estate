import { Target, Eye, Gem } from "lucide-react";

const values = [
  {
    title: "Our Mission",
    description:
      "To simplify real estate decisions through transparency, personalised guidance and carefully selected properties.",
    Icon: Target,
  },
  {
    title: "Our Vision",
    description:
      "To become a trusted real estate advisory brand connecting people with exceptional homes across India.",
    Icon: Eye,
  },
  {
    title: "Our Values",
    description:
      "Integrity, transparency, professionalism, commitment and a customer-first approach.",
    Icon: Gem,
  },
];

export default function AboutValues() {
  return (
    <section aria-labelledby="about-values-heading">
      <h2
        id="about-values-heading"
        className="mb-8 text-center font-serif text-3xl text-brand-navy dark:text-white sm:text-4xl"
      >
        What Drives Us
      </h2>

      <div className="grid gap-5 md:grid-cols-3">
        {values.map(({ title, description, Icon }) => (
          <article
            key={title}
            className="group h-full rounded-2xl border border-[#C5A572]/35 bg-[#1D1945] p-6 text-white hover:border-[#E2C58F] hover:shadow-xl motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:-translate-y-1 sm:p-8"
          >
            <Icon
              size={36}
              strokeWidth={1.6}
              aria-hidden="true"
              className="mb-5 text-[#E2C58F]"
            />

            <h3 className="mb-4 font-serif text-2xl text-white">
              {title}
            </h3>

            <p className="text-base leading-relaxed text-[#E7E5F0]">
              {description}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}