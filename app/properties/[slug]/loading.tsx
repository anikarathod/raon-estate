export default function PropertyLoading() {
  return (
    <main
      aria-busy="true"
      className="min-h-dvh bg-background"
    >
      <div className="mx-auto max-w-7xl px-3 py-6 sm:px-8 sm:py-10">
        <p role="status" className="mb-4 text-sm text-foreground/60">
          Loading property details…
        </p>

        <div
          aria-hidden="true"
          className="motion-safe:animate-pulse"
        >
          <div className="mb-5 space-y-3">
            <div className="h-4 w-36 rounded bg-foreground/10" />
            <div className="h-10 w-3/4 rounded-lg bg-foreground/10" />
            <div className="h-5 w-48 rounded bg-foreground/10" />
          </div>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div>
              <div className="aspect-[4/3] rounded-2xl bg-foreground/10 sm:aspect-video" />

              <div className="mt-3 grid grid-cols-4 gap-2">
                {Array.from({ length: 4 }, (_, i) => (
                  <div
                    key={i}
                    className="aspect-video rounded-lg bg-foreground/10"
                  />
                ))}
              </div>
            </div>

            <div className="hidden space-y-5 rounded-2xl border border-border-main bg-card p-6 xl:block">
              <div className="h-4 w-24 rounded bg-foreground/10" />
              <div className="h-9 w-48 rounded bg-foreground/10" />

              {Array.from({ length: 5 }, (_, i) => (
                <div
                  key={i}
                  className="h-12 rounded-lg bg-foreground/10"
                />
              ))}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div
                key={i}
                className="h-20 rounded-xl bg-foreground/10"
              />
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}