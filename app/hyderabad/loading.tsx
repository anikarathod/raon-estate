export default function Loading() {
  return (
    <main
      className="min-h-dvh bg-background text-foreground"
      aria-busy="true"
    >
      <p role="status" className="sr-only">
        Loading Hyderabad properties…
      </p>

      <div
        aria-hidden="true"
        className="mx-auto max-w-7xl px-3 pb-12 pt-4 sm:px-8 sm:pt-6 motion-safe:animate-pulse"
      >
        <div className="mb-3 h-4 w-28 rounded bg-foreground/10" />

        <div className="overflow-hidden rounded-2xl border border-border-main bg-card lg:grid lg:grid-cols-[0.95fr_1.05fr]">
          <div className="space-y-5 px-5 py-9 sm:p-10">
            <div className="h-10 w-4/5 rounded bg-foreground/10" />
            <div className="h-10 w-3/5 rounded bg-foreground/10" />

            <div className="space-y-3">
              <div className="h-4 w-full rounded bg-foreground/10" />
              <div className="h-4 w-4/5 rounded bg-foreground/10" />
              <div className="h-4 w-3/5 rounded bg-foreground/10" />
            </div>

            <div className="flex gap-3">
              <div className="h-12 w-40 rounded-lg bg-foreground/10" />
              <div className="h-12 w-40 rounded-lg bg-foreground/10" />
            </div>
          </div>

          <div className="aspect-[16/9] bg-foreground/10 lg:aspect-auto lg:min-h-[410px]" />
        </div>

        <div className="mt-8 rounded-2xl border border-border-main bg-card p-5">
          <div className="mb-5 h-7 w-48 rounded bg-foreground/10" />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 6 }, (_, index) => (
              <div
                key={index}
                className="h-24 rounded-xl bg-foreground/10"
              />
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-xl border border-border-main bg-card"
            >
              <div className="aspect-[16/10] bg-foreground/10" />

              <div className="space-y-3 p-4">
                <div className="h-5 w-3/4 rounded bg-foreground/10" />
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