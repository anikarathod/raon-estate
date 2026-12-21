"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

export default function AboutCTA() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !("IntersectionObserver" in window) ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animations: Animation[] = [];
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      section.querySelectorAll<HTMLElement>("[data-cta-reveal]").forEach((element, index) => {
        if (typeof element.animate !== "function") return;
        animations.push(element.animate(
          [{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "translateY(0)" }],
          { duration: 650, delay: index * 120, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }
        ));
      });
    }, { threshold: 0.2 });
    observer.observe(section);
    return () => {
      observer.disconnect();
      animations.forEach(animation => animation.cancel());
    };
  }, []);

  const whatsapp = "https://wa.me/916305370324?text=" + encodeURIComponent("Hello RAON ESTATE, I would like to explore properties.");
  return (
    <section ref={sectionRef} aria-labelledby="about-cta-title" className="relative isolate overflow-hidden bg-[#1C1B40] text-white">
      <div aria-hidden="true" className="absolute inset-0 -z-20 bg-cover bg-center" style={{ backgroundImage: "url('/about/architecture-hero.webp')", animation: "raon-cta-drift 22s ease-in-out infinite alternate" }} />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-[#15142f]/95 via-[#1c1b40]/80 to-[#15142f]/90" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
        <div className="raon-cta-ambient absolute -left-1/4 -top-1/2 h-[190%] w-[65%] rounded-full opacity-30" />
        <div className="raon-cta-light absolute -left-1/2 top-0 h-full w-1/2 opacity-25" />
      </div>
      <div className="relative mx-auto max-w-5xl px-5 py-20 text-center sm:px-8 sm:py-24 lg:py-28">
        <div data-cta-reveal className="raon-cta-divider relative mx-auto mb-7 h-px w-20 overflow-hidden bg-[#C5A572]/70" aria-hidden="true" />
        <h2 data-cta-reveal id="about-cta-title" className="font-serif text-4xl leading-tight tracking-tight sm:text-5xl lg:text-6xl">
          Every Dream Deserves <span className="italic text-[#E2C58F]">an Address.</span>
        </h2>
        <p data-cta-reveal className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
          Let RAON ESTATE help you find yours.
        </p>
        <div data-cta-reveal className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/properties" className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-sm bg-[#E2C58F] px-7 py-3.5 text-sm font-semibold text-[#1C1B40] transition-colors hover:bg-[#F3DDB0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:w-auto">Explore Properties <span aria-hidden="true">→</span></Link>
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 w-full items-center justify-center rounded-sm border border-white/70 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:w-auto">Chat on WhatsApp</a>
        </div>
      </div>
      <div aria-hidden="true" className="h-1 bg-gradient-to-r from-[#D21624] via-[#14843B] to-[#E8C44D]" />
      <style>{`
        @keyframes raon-cta-drift {
          from { transform: scale(1.03) translateX(-0.5%); }
          to { transform: scale(1.15) translateX(0.5%); }
        }
        .raon-cta-ambient {
          background: radial-gradient(ellipse, rgba(224,188,122,.24) 0%, transparent 68%);
          animation: raon-cta-ambient 16s ease-in-out infinite alternate;
        }
        .raon-cta-light {
          background: linear-gradient(115deg, transparent 30%, rgba(239,211,156,.28) 49%, transparent 68%);
          transform: skewX(-18deg);
          animation: raon-cta-sweep 12s ease-in-out infinite;
        }
        .raon-cta-divider::after {
          content: "";
          position: absolute;
          inset: 0;
          width: 40%;
          background: linear-gradient(90deg, transparent, #fff2c9, transparent);
          animation: raon-cta-glint 4s ease-in-out infinite;
        }
        @keyframes raon-cta-ambient {
          from { transform: translateX(0%) scale(.9); }
          to { transform: translateX(125%) scale(1.2); }
        }
        @keyframes raon-cta-sweep {
          0%, 22% { transform: translateX(0%) skewX(-18deg); opacity: 0; }
          42%, 65% { opacity: .25; }
          85%, 100% { transform: translateX(320%) skewX(-18deg); opacity: 0; }
        }
        @keyframes raon-cta-glint {
          0%, 25% { transform: translateX(-120%); }
          75%, 100% { transform: translateX(380%); }
        }
        @media (prefers-reduced-motion: reduce) {
          [style*="raon-cta-drift"],
          .raon-cta-ambient,
          .raon-cta-light,
          .raon-cta-divider::after { animation: none !important; }
          .raon-cta-light, .raon-cta-divider::after { display: none; }
        }
      `}</style>
    </section>
  );
}
