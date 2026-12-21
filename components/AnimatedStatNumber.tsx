"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  value: number;
  finalLabel?: string;
};

const formatNumber = (value: number) =>
  value.toLocaleString("en-IN");

export default function AnimatedStatNumber({ value, finalLabel }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const [count, setCount] = useState<number | null>(null);
  const finalText = finalLabel ?? formatNumber(value);

  useEffect(() => {
    const element = ref.current;

    if (
      !element ||
      value <= 0 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    ) {
      return;
    }

    let frame = 0;
    let start: number | null = null;
    const duration = 1800;

    function animate(timestamp: number) {
      if (start === null) start = timestamp;
      const progress = Math.min((timestamp - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);

      setCount(Math.round(value * eased));

      if (progress < 1) {
        frame = window.requestAnimationFrame(animate);
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          frame = window.requestAnimationFrame(animate);
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, [value]);

  const visibleText =
    count === null || count >= value ? finalText : formatNumber(count);

  return (
    <span ref={ref} className="tabular-nums">
      <span aria-hidden="true">{visibleText}</span>
      <span className="sr-only">{finalText}</span>
    </span>
  );
}
