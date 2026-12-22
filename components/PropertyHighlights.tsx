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
      className="scroll-mt-28 min-w-0 rounded-xl border border-border-main bg-background p-3.5 sm:scroll-mt-32 sm:rounded-2xl sm:p-9"
    >

      <p className="mb-3 hidden text-xs font-semibold uppercase tracking-[0.25em] text-champagne sm:block">
        Project At A Glance
      </p>

      <h2 className="font-serif text-xl font-semibold leading-tight sm:text-4xl sm:font-normal">
        Project Highlights
      </h2>

      <div className="mb-3 mt-2 h-px w-10 bg-champagne sm:my-5 sm:w-14" />

      {items.length > 0 && (

        <div className="grid min-w-0 grid-cols-2 gap-2 max-[319px]:grid-cols-1 sm:gap-4 lg:grid-cols-3">

          {items.map((item, index) => (

            <article
              key={`${item.label}-${index}`}
              className="group grid min-w-0 grid-cols-[28px_minmax(0,1fr)] content-start items-center gap-x-2 gap-y-2 rounded-lg border border-border-main bg-card p-2.5 transition-colors duration-300 hover:border-champagne sm:block sm:rounded-xl sm:p-5"
            >

              <div
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-champagne/10 text-lg text-champagne sm:mb-4 sm:h-11 sm:w-11 sm:rounded-lg sm:text-2xl"
              >
                {icons[item.icon ?? ""] || "✦"}
              </div>

              <p className="min-w-0 break-words [overflow-wrap:anywhere] text-[11px] font-medium leading-snug text-muted sm:mb-2 sm:text-xs sm:font-normal">
                {item.label}
              </p>

              <p className="col-span-2 min-w-0 break-words [overflow-wrap:anywhere] font-serif text-base font-semibold leading-snug text-foreground sm:text-2xl sm:font-normal">
                {item.value}
              </p>

            </article>

          ))}

        </div>

      )}

      {points.length > 0 && (

        <div className={`min-w-0 ${items.length > 0 ? "mt-4 border-t border-border-main pt-4 sm:mt-8 sm:pt-7" : "sm:mt-8 sm:border-t sm:border-border-main sm:pt-7"}`}>

          <h3 className="mb-3 break-words font-serif text-lg font-semibold leading-tight sm:mb-5 sm:text-2xl sm:font-normal">
            What Makes This Project Special
          </h3>

          <div className="grid min-w-0 gap-2.5 sm:grid-cols-2 sm:gap-4">

            {points.map((point, index) => (

              <div
                key={`${point}-${index}`}
                className="flex min-w-0 items-start gap-2 sm:gap-3"
              >

                <span aria-hidden="true" className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-champagne/15 text-xs text-champagne sm:h-6 sm:w-6 sm:text-sm">
                  ✓
                </span>

                <p className="min-w-0 break-words [overflow-wrap:anywhere] text-[13px] leading-relaxed text-foreground/75 sm:text-sm">
                  {point}
                </p>

              </div>

            ))}

          </div>

        </div>

      )}

      {reraNumber && (

        <div className="mt-4 min-w-0 rounded-lg border border-champagne/30 bg-champagne/5 p-3 sm:mt-8 sm:rounded-xl sm:p-5">

          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-champagne sm:mb-2 sm:text-xs sm:tracking-widest">
            RERA Registration Number
          </p>

          <p className="break-all text-sm font-semibold text-foreground">
            {reraNumber}
          </p>

          <p className="mt-2 text-xs leading-relaxed text-muted sm:mt-3">
            Buyers should verify registration details
            on the respective state RERA portal.
          </p>

        </div>

      )}

    </section>
  );
}
