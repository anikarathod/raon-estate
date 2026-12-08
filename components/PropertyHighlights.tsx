
export type ProjectHighlight = {
  label: string;
  value: string;
  icon?: string;
};

type Props = {
  highlights?: ProjectHighlight[] | null;
  sellingPoints?: string[] | null;
  reraNumber?: string | null;
};

const icons: Record<string, string> = {
  area: "◫",
  towers: "▥",
  floors: "▤",
  units: "⌂",
  clubhouse: "🏛️",
  possession: "▦",
  configuration: "⌂",
  price: "₹",
  parking: "P",
  status: "◉",
  vastu: "✧",
};

export default function PropertyHighlights({
  highlights,
  sellingPoints,
  reraNumber,
}: Props) {

  const items = (highlights ?? []).filter(
    (item) => item.label && item.value
  );

  const points = (sellingPoints ?? []).filter(Boolean);

  if (
    items.length === 0 &&
    points.length === 0 &&
    !reraNumber
  ) {
    return null;
  }

  return (
    <section
      id="highlights"
      className="scroll-mt-32 rounded-2xl border border-border-main bg-background p-6 sm:p-9"
    >

      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-champagne">
        Project At A Glance
      </p>

      <h2 className="font-serif text-3xl sm:text-4xl">
        Project Highlights
      </h2>

      <div className="my-5 h-px w-14 bg-champagne" />

      {items.length > 0 && (

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">

          {items.map((item, index) => (

            <article
              key={`${item.label}-${index}`}
              className="group rounded-xl border border-border-main bg-card p-5 transition-all duration-300 hover:border-champagne"
            >

              <div
                aria-hidden="true"
                className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-champagne/10 text-2xl text-champagne"
              >
                {icons[item.icon ?? ""] || "✦"}
              </div>

              <p className="mb-2 text-xs text-muted">
                {item.label}
              </p>

              <p className="font-serif text-xl leading-snug text-foreground sm:text-2xl">
                {item.value}
              </p>

            </article>

          ))}

        </div>

      )}

      {points.length > 0 && (

        <div className="mt-8 border-t border-border-main pt-7">

          <h3 className="mb-5 font-serif text-2xl">
            What Makes This Project Special
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">

            {points.map((point, index) => (

              <div
                key={`${point}-${index}`}
                className="flex items-start gap-3"
              >

                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-champagne/15 text-sm text-champagne">
                  ✓
                </span>

                <p className="text-sm leading-relaxed text-foreground/75">
                  {point}
                </p>

              </div>

            ))}

          </div>

        </div>

      )}

      {reraNumber && (

        <div className="mt-8 rounded-xl border border-champagne/30 bg-champagne/5 p-5">

          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-champagne">
            RERA Registration Number
          </p>

          <p className="break-all text-sm font-semibold text-foreground">
            {reraNumber}
          </p>

          <p className="mt-3 text-xs leading-relaxed text-muted">
            Buyers should verify registration details
            on the respective state RERA portal.
          </p>

        </div>

      )}

    </section>
  );
}
