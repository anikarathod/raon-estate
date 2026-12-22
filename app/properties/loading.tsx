export default function PropertiesLoading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading properties"
      className="min-h-dvh bg-background text-foreground"
    >
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-8 sm:pt-12">
        <p role="status" className="mb-5 text-sm text-foreground/60">
          Loading properties…
        </p>

        <div
          aria-hidden="true"
          className="motion-safe:animate-pulse"
        >
          <div className="border-b border-border-main pb-6">
            <div className="mb-4 h-3 w-44 rounded bg-foreground/10" />
            <div className="h-10 w-full max-w-lg rounded-lg bg-foreground/10 sm:h-12" />
            <div className="mt-4 h-4 w-full max-w-2xl rounded bg-foreground/10" />
          </div>

          <div className="mt-6 rounded-2xl border border-border-main bg-card p-4 sm:p-6">
            <div className="mb-4 h-6 w-36 rounded bg-foreground/10" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="h-12 rounded-xl bg-foreground/10" />
              ))}
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-border-main bg-card p-4 sm:p-6">
            <div className="mb-5 h-6 w-40 rounded bg-foreground/10" />
            <div className="grid grid-cols-2 gap-3 min-[480px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
              {Array.from({ length: 7 }, (_, index) => (
                <div key={index} className="rounded-xl border border-border-main p-3">
                  <div className="h-16 rounded-lg bg-foreground/10" />
                  <div className="mx-auto mt-3 h-3 w-3/4 rounded bg-foreground/10" />
                </div>
              ))}
            </div>
          </div>

          <div className="mt-10">
            <div className="mb-6 h-8 w-full max-w-xs rounded bg-foreground/10" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">
              {Array.from({ length: 3 }, (_, index) => (
                <div key={index} className="overflow-hidden rounded-2xl border border-border-main bg-card">
                  <div className="aspect-[16/10] bg-foreground/10" />
                  <div className="space-y-3 p-5">
                    <div className="h-5 w-3/4 rounded bg-foreground/10" />
                    <div className="h-4 w-1/2 rounded bg-foreground/10" />
                    <div className="h-10 rounded-xl bg-foreground/10" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
