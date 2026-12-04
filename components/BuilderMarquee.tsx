"use client";

import { useState } from "react";

type BuilderMarqueeProps = {
  builders: readonly string[];
};

export default function BuilderMarquee({ builders }: BuilderMarqueeProps) {
  const [paused, setPaused] = useState(false);

  if (builders.length === 0) return null;

  return (
    <section
      className="builder-marquee"
      aria-labelledby="builder-marquee-title"
      data-paused={paused}
    >
      <div className="builder-marquee__header">
        <h2 id="builder-marquee-title">Explore builders</h2>
        <button
          type="button"
          className="builder-marquee__control"
          onClick={() => setPaused((current) => !current)}
        >
          {paused ? "Resume motion" : "Pause motion"}
        </button>
      </div>

      <div className="builder-marquee__viewport">
        <div className="builder-marquee__track">
          <ul className="builder-marquee__list">
            {builders.map((name) => (
              <li key={name} className="builder-marquee__card">
                {name}
              </li>
            ))}
          </ul>

          <ul
            className="builder-marquee__list builder-marquee__list--duplicate"
            aria-hidden="true"
          >
            {builders.map((name) => (
              <li key={name} className="builder-marquee__card">
                {name}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}