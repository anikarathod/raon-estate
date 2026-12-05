"use client";

export default function BuilderMarquee({ builders }: { builders: string[] }) {
  return (
    <section className="builder-marquee">
      <div className="builder-marquee__header">
        <h2>Explore builders</h2>
      </div>

      <div className="builder-marquee__viewport">
        <div className="builder-marquee__track">
          {/* Main List */}
          <ul className="builder-marquee__list">
            {builders.map((builder, index) => (
              <li key={`builder-${index}`} className="builder-marquee__card">
                {builder}
              </li>
            ))}
          </ul>

          {/* Duplicate List for Infinite Scrolling */}
          <ul className="builder-marquee__list builder-marquee__list--duplicate" aria-hidden="true">
            {builders.map((builder, index) => (
              <li key={`duplicate-${index}`} className="builder-marquee__card">
                {builder}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}