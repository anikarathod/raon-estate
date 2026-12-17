export type NearbyPlace = {
  name: string;
  distance?: string;
  category?: string;
};

type Props = {
  propertyName: string;
  city?: string | null;
  area?: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  nearbyPlaces?: NearbyPlace[] | null;
};

export default function PropertyLocation({
  nearbyPlaces,
}: Props) {
  const places = (nearbyPlaces ?? []).filter(
    (place) => place.name?.trim()
  );

  if (places.length === 0) {
    return null;
  }

  return (
    <section
      id="location"
      className="scroll-mt-32 rounded-2xl border border-border-main bg-background p-6 sm:p-9"
    >
      <h2 className="font-serif text-3xl sm:text-4xl">
        Nearby Landmarks
      </h2>

      <div className="my-5 h-px w-14 bg-champagne" />

      <div className="grid gap-4 sm:grid-cols-2">
        {places.map((place, index) => (
          <div
            key={`${place.name}-${index}`}
            className="flex items-center justify-between gap-4 rounded-xl border border-border-main bg-card p-5"
          >
            <div className="min-w-0">
              {place.category && (
                <p className="mb-2 text-[10px] uppercase tracking-widest text-champagne">
                  {place.category}
                </p>
              )}

              <p className="text-sm font-medium">
                {place.name}
              </p>
            </div>

            {place.distance && (
              <span className="shrink-0 rounded-full border border-border-main bg-background px-3 py-2 text-xs font-medium">
                {place.distance}
              </span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}