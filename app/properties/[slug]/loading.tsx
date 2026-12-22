export default function PropertyDetailLoading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading property details"
      className="min-h-dvh min-w-0 bg-background pb-24 text-[#1D1945]"
    >
      <div className="mx-auto w-full min-w-0 max-w-7xl px-4 pt-4 sm:px-8 sm:pt-10">
        <p role="status" className="mb-5 text-sm text-[#687085]">
          Loading property details…
        </p>

        <div aria-hidden="true" className="motion-safe:animate-pulse">
          <div className="mb-5 flex flex-wrap gap-2 sm:mb-8">
            <div className="h-7 w-24 rounded-full bg-foreground/10" />
            <div className="h-7 w-32 rounded-full bg-foreground/10" />
          </div>

          <div className="mb-5 flex flex-col justify-between gap-4 md:flex-row md:items-end sm:mb-8">
            <div className="flex-1 space-y-3">
              <div className="h-4 w-44 rounded bg-foreground/10" />
              <div className="h-10 w-full max-w-lg rounded-lg bg-foreground/10 sm:h-14" />
              <div className="h-4 w-52 max-w-full rounded bg-foreground/10" />
            </div>
            <div className="space-y-2 md:text-right">
              <div className="h-3 w-28 rounded bg-foreground/10 md:ml-auto" />
              <div className="h-9 w-44 rounded-lg bg-foreground/10" />
            </div>
          </div>

          <div className="aspect-[16/10] w-full rounded-2xl bg-foreground/10 sm:aspect-[16/7]" />

          <div className="mt-3 flex gap-2 overflow-hidden">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="h-14 w-24 shrink-0 rounded-lg bg-foreground/10 sm:h-20 sm:w-32" />
            ))}
          </div>

          <div className="mt-5 flex gap-3 overflow-hidden rounded-xl border border-border-main bg-white p-3">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="h-8 w-24 shrink-0 rounded-md bg-foreground/10" />
            ))}
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="rounded-2xl border border-border-main bg-white p-5 sm:p-8">
              <div className="mb-6 h-8 w-2/3 rounded bg-foreground/10" />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {Array.from({ length: 3 }, (_, index) => (
                  <div key={index} className="h-24 rounded-xl bg-foreground/10" />
                ))}
              </div>
            </div>
            <div className="hidden rounded-2xl border border-border-main bg-white p-6 xl:block">
              <div className="mb-5 h-8 w-full rounded bg-foreground/10" />
              <div className="mb-4 h-12 rounded-lg bg-foreground/10" />
              <div className="h-12 rounded-lg bg-foreground/10" />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
