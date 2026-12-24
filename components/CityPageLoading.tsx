export default function CityPageLoading({
  city,
}: {
  city: string;
}) {
  return (
    <main
      aria-busy="true"
      className="min-h-dvh bg-background text-foreground"
    >
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8">
        <div className="rounded-2xl bg-brand-navy px-6 py-12 text-white sm:py-20">
          <h1 className="font-serif text-3xl sm:text-5xl">
            Properties for Sale in {city}
          </h1>

          <p role="status" className="mt-4 text-sm text-white/80">
            Loading properties…
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 motion-safe:animate-pulse">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-2xl border border-border-main bg-card"
            >
              <div className="aspect-[16/10] bg-foreground/10" />

              <div className="space-y-4 p-5">
                <div className="h-6 w-3/4 rounded bg-foreground/10" />
                <div className="h-4 w-1/2 rounded bg-foreground/10" />
                <div className="h-10 rounded-lg bg-foreground/10" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}