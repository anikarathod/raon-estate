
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
  propertyName,
  city,
  area,
  address,
  latitude,
  longitude,
  nearbyPlaces,
}: Props) {

  const displayCity =
    city === "Bengaluru" ? "Bangalore" : city;

  const location = [area, displayCity]
    .filter(Boolean)
    .join(", ");

  const hasCoordinates =
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180;

  const mapQuery = hasCoordinates
    ? `${latitude},${longitude}`
    : address || location;

  const encodedLocation = encodeURIComponent(
    mapQuery || ""
  );

  const mapUrl =
    `https://maps.google.com/maps?q=${encodedLocation}&z=15&output=embed`;

  const directionsUrl =
    `https://www.google.com/maps/dir/?api=1&destination=${encodedLocation}`;

  const places = nearbyPlaces ?? [];

  if (!mapQuery && places.length === 0) {
    return null;
  }

  return (
    <section
      id="location"
      className="scroll-mt-32 rounded-2xl border border-border-main bg-background p-6 sm:p-9"
    >

      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-champagne">
        Connected Living
      </p>

      <h2 className="font-serif text-3xl sm:text-4xl">
        Location & Connectivity
      </h2>

      <div className="my-5 h-px w-14 bg-champagne" />

      {location && (

        <div className="mb-6 flex items-center gap-3 text-sm text-muted">

          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            className="shrink-0 text-champagne"
            aria-hidden="true"
          >
            <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
            <circle cx="12" cy="10" r="3" />
          </svg>

          {location}

        </div>

      )}

      {mapQuery && (

        <>

          <div className="overflow-hidden rounded-xl border border-border-main">

            <iframe
              src={mapUrl}
              title={`${propertyName} location map`}
              width="100%"
              height="380"
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
              className="block w-full border-0"
            />

          </div>

          {!hasCoordinates && (

            <p className="mt-3 text-xs leading-relaxed text-muted">
              Map location is approximate. Contact our
              team to confirm the exact project address.
            </p>

          )}

          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-3 rounded-lg bg-champagne px-6 py-3 text-sm font-semibold text-charcoal transition-colors hover:bg-champagne-light"
          >
            Get Directions
            <span aria-hidden="true">↗</span>
          </a>

        </>

      )}

      {places.length > 0 && (

        <div className="mt-10">

          <h3 className="mb-6 font-serif text-2xl">
            Nearby Landmarks
          </h3>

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

        </div>

      )}

    </section>
  );
}
