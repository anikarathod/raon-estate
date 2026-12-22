"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { UsersRound, MapPin, Handshake, Target, Eye, Gem, Building2, ShieldCheck, House, HeartHandshake, ArrowRight } from "lucide-react";

// Replace only app/about/page.tsx. Existing site-wide header and footer stay in the root layout.
// Optional: provide distinct company/city photographs below once they are in public/about.

function AboutStats() {
  const sectionRef = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(1);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !("IntersectionObserver" in window)) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );
    if (reducedMotion.matches) return;

    let frame = 0;
    const duration = 1400;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();

        const start = performance.now();
        setProgress(0);

        function animate(now: number) {
          const elapsed = Math.min((now - start) / duration, 1);
          setProgress(1 - Math.pow(1 - elapsed, 3));
          if (elapsed < 1) frame = requestAnimationFrame(animate);
        }

        frame = requestAnimationFrame(animate);
      },
      { threshold: 0.2 }
    );

    observer.observe(section);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  const customers = Math.floor(progress * 2000);
  const cities = Math.floor(progress * 3);
  const itemClass =
    "flex min-w-0 flex-col items-center justify-center gap-1.5 px-1 py-3 text-center sm:gap-3 sm:px-4 sm:py-10";
  const iconClass =
    "flex h-8 w-8 items-center justify-center rounded-full border border-[#C5A572]/35 sm:h-12 sm:w-12 bg-[#C5A572]/10 text-[#E2C58F]";
  const numberClass =
    "font-serif text-2xl font-medium leading-none tracking-tight text-[#E2C58F] sm:text-6xl";
  const labelClass =
    "text-[10px] font-medium leading-tight text-white sm:text-base sm:tracking-wide";

  return (
    <section
      ref={sectionRef}
      aria-label="RAON ESTATE achievements"
      className="relative w-full overflow-hidden border-y border-[#C5A572]/25 bg-[#1C1B40] text-white"
    >
      <div className="relative mx-auto max-w-6xl px-2 py-2 sm:px-10 sm:py-7">
        <div className="grid grid-cols-3 divide-x divide-[#C5A572]/25">
          <div className={itemClass}>
            <span className={iconClass}>
              <UsersRound size={23} className="h-[17px] w-[17px] sm:h-[23px] sm:w-[23px]" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <span className={numberClass} aria-hidden="true">
              {progress >= 1 ? "2K+" : customers.toLocaleString("en-IN")}
            </span>
            <span className="sr-only">2,000+</span>
            <span className={labelClass}>Happy Customers</span>
          </div>

          <div className={itemClass}>
            <span className={iconClass}>
              <MapPin size={23} className="h-[17px] w-[17px] sm:h-[23px] sm:w-[23px]" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <span className={numberClass} aria-hidden="true">{cities}</span>
            <span className="sr-only">3</span>
            <span className={labelClass}>Cities</span>
            <span className="sr-only text-[#E5D8C1] sm:not-sr-only sm:text-sm">
              Hyderabad · Goa · Bangalore
            </span>
          </div>

          <div className={itemClass}>
            <span className={iconClass}>
              <Handshake size={23} className="h-[17px] w-[17px] sm:h-[23px] sm:w-[23px]" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <span className="font-serif text-[17px] font-medium leading-tight tracking-tight text-[#E2C58F] sm:text-5xl sm:leading-none">
              Top Builders
            </span>
            <span className={labelClass}>Leading Developers</span>
          </div>
        </div>
      </div>
    </section>
  );
}

type WhoWeAreProps = {
  imageSrc?: string;
  imageAlt?: string;
};

function WhoWeAre({
  imageSrc = "/about/architecture-hero.webp",
  imageAlt = "Contemporary premium residential architecture",
}: WhoWeAreProps) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (
      !section ||
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const animations: Animation[] = [];
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        section.querySelectorAll<HTMLElement>("[data-reveal]").forEach(
          (element, index) => {
            if (typeof element.animate !== "function") return;
            animations.push(
              element.animate(
                [
                  { opacity: 0, transform: "translateY(18px)" },
                  { opacity: 1, transform: "translateY(0)" },
                ],
                {
                  duration: 650,
                  delay: index * 120,
                  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                  fill: "backwards",
                }
              )
            );
          }
        );
      },
      { threshold: 0.15 }
    );

    observer.observe(section);
    return () => {
      observer.disconnect();
      animations.forEach((animation) => animation.cancel());
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="who-we-are-heading"
      className="bg-[#F5F2EA] px-3.5 py-7 text-[#1C1B40] dark:bg-[#15152B] dark:text-white sm:px-8 sm:py-20 lg:py-24"
    >
      <div className="mx-auto grid max-w-6xl min-w-0 items-center gap-4 sm:gap-10 lg:grid-cols-2 lg:gap-16">
        <div data-reveal className="relative mx-auto w-full max-w-xl lg:mx-0">
          <div aria-hidden="true" className="absolute bottom-0 left-0 right-4 top-4 rounded-sm border border-[#C5A572] sm:right-6 sm:top-6" />
          <div className="relative ml-2 aspect-[16/10] overflow-hidden sm:aspect-[5/4] rounded-sm bg-[#DDD6C8] sm:ml-5">
            <Image
              src={imageSrc}
              alt={imageAlt}
              fill
              sizes="(max-width: 1023px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>

        <div data-reveal className="max-w-xl">
          <div className="mb-2 flex items-center gap-2 sm:mb-5 sm:gap-3">
            <span aria-hidden="true" className="h-px w-9 bg-[#AD945E]" />
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#80683C] dark:text-[#E2C58F]">
              Who We Are
            </p>
          </div>

          <h2
            id="who-we-are-heading"
            className="font-serif text-2xl font-medium leading-tight tracking-tight sm:text-5xl"
          >
            Beyond Properties.
            <span className="block italic text-[#80683C] dark:text-[#E2C58F]">
              Building Relationships.
            </span>
          </h2>

          <div className="mt-3 space-y-2 text-sm leading-relaxed text-[#4D4C5A] sm:mt-6 sm:space-y-4 dark:text-[#D9D8E0] sm:text-lg">
            <p>
              At RAON ESTATE, we believe finding the right property is about
              more than buying a home — it&apos;s about shaping your future.
            </p>
            <p>
              We connect homebuyers and investors with premium properties
              across Hyderabad, Goa and Bangalore, offering personalised
              guidance, market knowledge and transparent communication.
            </p>
          </div>

          <p className="mt-3 border-l-2 border-[#AD945E] pl-3 font-serif text-base italic sm:mt-7 sm:pl-4 sm:text-xl text-[#1C1B40] dark:text-white">
            A Dream Home With Us For You.
          </p>

          <Link
            href="/properties"
            className="mt-4 inline-flex min-h-11 items-center gap-3 rounded-sm sm:mt-8 sm:min-h-12 sm:gap-4 bg-[#1C1B40] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#373559] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#AD945E] dark:bg-[#E2C58F] dark:text-[#1C1B40] dark:hover:bg-[#F1D9AF]"
          >
            Explore Properties <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

function AboutCTA() {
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
      <div className="relative mx-auto max-w-5xl px-3.5 py-9 text-center sm:px-8 sm:py-24 lg:py-28">
        <div data-cta-reveal className="raon-cta-divider relative mx-auto mb-3 h-px w-20 sm:mb-7 overflow-hidden bg-[#C5A572]/70" aria-hidden="true" />
        <h2 data-cta-reveal id="about-cta-title" className="font-serif text-3xl leading-tight tracking-tight sm:text-5xl lg:text-6xl">
          Every Dream Deserves <span className="italic text-[#E2C58F]">an Address.</span>
        </h2>
        <p data-cta-reveal className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/85 sm:mt-5 sm:text-lg">
          Let RAON ESTATE help you find yours.
        </p>
        <div data-cta-reveal className="mt-4 flex flex-col items-center justify-center gap-2 sm:mt-9 sm:flex-row sm:gap-3">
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


const leaders = [
  { name: "Ravi Mishra", title: "Managing Director & CEO", image: "/about/ravi-mishra.webp" },
  { name: "Kiran Gupta", title: "General Manager", image: "/about/kiran-gupta.webp" },
];
const values = [
  { icon: Target, title: "Our Mission", body: "To simplify real estate decisions through transparency, personalised guidance and carefully selected properties." },
  { icon: Eye, title: "Our Vision", body: "To become a trusted real estate advisory brand connecting people with exceptional homes across India." },
  { icon: Gem, title: "Our Values", body: "Integrity, transparency, professionalism, commitment and a customer-first approach." },
];
const cities = [
  { name: "Hyderabad", query: "Hyderabad", description: "Discover contemporary city living.", image: "" },
  { name: "Goa", query: "Goa", description: "Explore distinctive lifestyle homes.", image: "" },
  { name: "Bangalore", query: "Bengaluru", description: "Find homes in a vibrant urban market.", image: "" },
];
const builders = ["Prestige Group", "Godrej Properties", "Brigade Group", "SOBHA", "Sattva Group", "Auro Realty", "Rajapushpa Properties", "MSN Realty"];
const benefits = [
  { icon: Building2, title: "Leading Developers", body: "Explore exceptional properties from reputed and established real estate developers." },
  { icon: ShieldCheck, title: "Transparent Guidance", body: "Clear information, honest communication and professional guidance at every step." },
  { icon: MapPin, title: "Expertise Across 3 Cities", body: "Discover premium property opportunities across Hyderabad, Goa and Bangalore." },
  { icon: Handshake, title: "Personalised Assistance", body: "Property recommendations tailored to your lifestyle, preferences and budget." },
  { icon: House, title: "Curated Properties", body: "Carefully selected apartments, luxury villas and residential plots." },
  { icon: HeartHandshake, title: "End-to-End Support", body: "Dedicated assistance from your first enquiry and site visit to your purchase decision." },
];
const steps = [
  ["Understand your requirements", "Discuss the location, budget and home you are looking for."],
  ["Shortlist properties", "Explore suitable homes and residential plots."],
  ["Schedule site visits", "Experience shortlisted projects in person."],
  ["Compare your choices", "Review configurations, pricing and payment terms."],
  ["Purchase assistance", "Get support through the home-buying process."],
];
const titleClass = "font-serif text-2xl font-medium leading-tight sm:text-4xl lg:text-5xl";
const wrap = "mx-auto max-w-6xl min-w-0 px-3.5 sm:px-8";
const pad = "py-7 sm:py-20 lg:py-24";
const button = "inline-flex min-h-12 items-center justify-center gap-3 rounded-sm bg-[#1C1B40] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#383657] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#AD945E] dark:bg-[#E2C58F] dark:text-[#1C1B40]";

export default function AboutPage() {
  return (
    <main className="bg-[#F5F2EA] text-[#1C1B40] dark:bg-[#15152B] dark:text-white">
      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-[#1C1B40] text-white">
        <div aria-hidden="true" className="absolute inset-0 -z-20 bg-cover bg-center" style={{ backgroundImage: "url('/about/architecture-hero.webp')" }} />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-[#1C1B40] via-[#1C1B40]/85 to-[#1C1B40]/40" />
        <div className={wrap + " py-9 sm:py-28 lg:py-32"}>
          <nav aria-label="Breadcrumb" className="mb-3 text-xs text-white/80 sm:mb-8 sm:text-sm"><Link href="/" className="hover:underline">Home</Link><span aria-hidden="true"> / </span><span aria-current="page" className="text-[#E2C58F]">About Us</span></nav>
          <h1 className="max-w-4xl font-serif text-[clamp(2rem,8vw,2.75rem)] leading-[1.1] tracking-tight sm:text-6xl lg:text-7xl">Building Trust.<span className="block italic text-[#E2C58F]">Delivering Dreams.</span></h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/85 sm:mt-6 sm:text-xl">Premium real estate advisory across Hyderabad, Goa and Bangalore.</p>
          <p className="mt-3 text-[10px] font-medium uppercase tracking-wide text-[#E2C58F] sm:mt-5 sm:text-xs sm:tracking-[0.2em]">A Dream Home With Us For You.</p>
          <div className="mt-4 grid grid-cols-1 gap-2 min-[350px]:grid-cols-2 sm:mt-9 sm:flex sm:flex-wrap sm:gap-3">
            <Link href="/properties" className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-sm bg-[#E2C58F] px-2 py-2.5 text-xs sm:min-h-12 sm:gap-3 sm:px-6 sm:py-3 sm:text-sm font-semibold text-[#1C1B40] hover:bg-[#F3DDB0]">Explore Properties <ArrowRight size={16} /></Link>
            <Link href="/contact" className="inline-flex min-h-11 min-w-0 items-center justify-center rounded-sm border border-white/70 px-2 py-2.5 text-xs sm:min-h-12 sm:px-6 sm:py-3 sm:text-sm font-semibold text-white hover:bg-white/10">Connect With Us</Link>
          </div>
        </div>
      </section>

      <AboutStats />
      <WhoWeAre />

      {/* LEADERSHIP */}
      <section className="border-y border-[#C5A572]/20 bg-white dark:bg-[#1C1B40]">
        <div className={wrap + " " + pad}>
          <h2 className={titleClass + " text-center"}>Our Leadership</h2>
          <div className="mx-auto mt-4 grid max-w-3xl grid-cols-2 gap-2.5 sm:mt-10 sm:gap-12">
            {leaders.map((leader) => (
              <article key={leader.name} className="group">
                <div className="relative aspect-[4/4.3] overflow-hidden rounded-sm bg-[#26243d]">
                  <Image src={leader.image} alt={leader.name} fill sizes="(max-width: 639px) 50vw, 350px" className="object-cover object-top transition-transform duration-700 group-hover:scale-105 motion-reduce:transform-none" />
                </div>
                <div className="border-b border-[#C5A572]/40 py-2.5 text-center sm:py-5">
                  <h3 className="break-words font-serif text-base sm:text-3xl">{leader.name}</h3>
                  <p className="mt-1 text-[11px] font-medium leading-snug text-[#80683C] dark:text-[#E2C58F] sm:mt-2 sm:text-sm">{leader.title}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* PURPOSE */}
      <section aria-labelledby="about-values-heading" className={wrap + " " + pad}>
        <h2 id="about-values-heading" className={titleClass + " text-center"}>What Drives Us</h2>
        <div className="mt-4 grid gap-2.5 md:mt-8 md:grid-cols-3 md:gap-5">
          {values.map(({ icon: Icon, title, body }) => (
            <article
              key={title}
              className="grid h-full min-w-0 grid-cols-[32px_minmax(0,1fr)] items-start gap-x-2.5 rounded-xl border border-[#C5A572]/35 bg-[#1D1945] p-3 text-white md:block md:rounded-2xl md:p-6 hover:border-[#E2C58F] hover:shadow-lg motion-safe:transition-[transform,border-color,box-shadow] motion-safe:duration-300 motion-safe:hover:-translate-y-1 lg:p-8"
            >
              <Icon size={36} strokeWidth={1.6} className="row-span-2 h-7 w-7 text-[#E2C58F] md:mb-5 md:h-9 md:w-9" aria-hidden="true" />
              <h3 className="min-w-0 font-serif text-lg text-white md:text-2xl">{title}</h3>
              <p className="col-start-2 mt-1 text-xs leading-relaxed text-[#E7E5F0] md:mt-4 md:text-base">{body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* CITIES */}
      <section className="bg-[#1C1B40] text-white">
        <div className={wrap + " " + pad}>
          <h2 className={titleClass}>Our Presence</h2>
          <div className="mt-4 grid gap-2.5 md:mt-8 md:grid-cols-3 md:gap-5">
            {cities.map(city => (
              <Link key={city.name} href={"/properties?city=" + encodeURIComponent(city.query)} className="group relative isolate grid min-w-0 grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-x-2.5 overflow-hidden rounded-sm border border-[#C5A572]/40 bg-[#28264C] p-3 md:flex md:min-h-52 md:flex-col md:items-start md:justify-end md:p-6 transition-colors hover:bg-[#36335E] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E2C58F]">
                {city.image && <><Image src={city.image} alt="" fill sizes="(max-width: 767px) 90vw, 340px" className="absolute -z-20 object-cover" /><div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#15142f] to-[#15142f]/30" /></>}
                <MapPin size={23} className="row-span-2 h-5 w-5 text-[#E2C58F] md:mb-5 md:h-[23px] md:w-[23px]" aria-hidden="true" />
                <h3 className="col-start-2 row-start-1 font-serif text-lg md:text-3xl">{city.name}</h3>
                <p className="col-start-2 row-start-2 mt-0.5 text-xs text-white/80 md:mt-2 md:text-sm">{city.description}</p>
                <span className="col-start-3 row-start-1 row-span-2 flex items-center gap-2 text-sm font-medium text-[#E2C58F] md:mt-5"><span className="sr-only md:not-sr-only">Explore Properties</span><ArrowRight size={15} aria-hidden="true" /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* DEVELOPERS */}
      <section className="bg-white dark:bg-[#1C1B40]">
        <div className={wrap + " " + pad + " text-center"}>
          <h2 className={titleClass}>Explore Leading Developers</h2>
          <div className="mt-4 grid grid-cols-2 gap-px border border-[#C5A572]/25 bg-[#C5A572]/25 sm:mt-9 sm:grid-cols-4">
            {builders.map(name => <div key={name} className="flex min-h-12 min-w-0 items-center justify-center break-words [overflow-wrap:anywhere] bg-white p-2 text-center font-serif text-sm dark:bg-[#1C1B40] sm:min-h-24 sm:p-4 sm:text-xl">{name}</div>)}
          </div>
          <Link href="/builders" className={button + " mt-4 sm:mt-8"}>Explore All Builders <ArrowRight size={16} /></Link>
        </div>
      </section>

      {/* BENEFITS */}
      <section aria-labelledby="why-choose-heading" className="bg-[#F5F2EA] dark:bg-[#15152B]">
        <div className={wrap + " " + pad}>
          <div className="mx-auto mb-4 max-w-2xl text-center sm:mb-10">
            <h2 id="why-choose-heading" className={titleClass}>Why Choose RAON ESTATE?</h2>
            <div aria-hidden="true" className="mx-auto mt-3 flex h-0.5 w-16 overflow-hidden rounded-full sm:mt-5 sm:h-1 sm:w-20">
              <span className="w-1/4 bg-[#FF0808]" />
              <span className="w-1/2 bg-[#12B51C]" />
              <span className="w-1/4 bg-[#F2D927]" />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#42485A] dark:text-[#E7E5F0] sm:mt-5 sm:text-base">
              Your property journey deserves trusted guidance, personalised service and exceptional opportunities.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 max-[319px]:grid-cols-1 sm:gap-5 lg:grid-cols-3">
            {benefits.map(({ icon: Icon, title, body }) => (
              <article
                key={title}
                className="group relative h-full min-w-0 overflow-hidden rounded-xl border border-[#C5A572]/35 bg-white p-3 sm:rounded-2xl sm:p-7 hover:border-[#C5A572] hover:shadow-lg dark:bg-[#1D1945] motion-safe:transition-[transform,border-color,box-shadow] motion-safe:duration-300 motion-safe:hover:-translate-y-1 sm:p-8"
              >
                <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-[#EAF5EA] sm:mb-6 sm:h-14 sm:w-14 sm:rounded-xl text-[#075C1A] dark:bg-white/10 dark:text-[#E2C58F]">
                  <Icon size={28} className="h-5 w-5 sm:h-7 sm:w-7" strokeWidth={1.6} aria-hidden="true" />
                </div>
                <h3 className="mb-1.5 break-words font-serif text-base leading-tight text-[#1D1945] dark:text-white sm:mb-3 sm:text-2xl">{title}</h3>
                <p className="text-xs leading-relaxed text-[#42485A] dark:text-[#E7E5F0] sm:text-base">{body}</p>
                <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-[#C5A572] motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-x-100" />
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* PURCHASE JOURNEY */}
      <section className="border-t border-[#C5A572]/25 bg-white dark:bg-[#1C1B40]">
        <div className={wrap + " " + pad}>
          <h2 className={titleClass + " text-center"}>Your Journey With RAON ESTATE</h2>
          <ol className="mt-4 grid gap-2 md:mt-12 md:grid-cols-5 md:gap-6">
            {steps.map(([title,body],i) => (
              <li key={title} className="relative grid min-w-0 grid-cols-[32px_minmax(0,1fr)] items-start gap-x-2.5 gap-y-1 border-t border-[#C5A572]/45 pt-3 md:flex md:flex-col md:items-center md:gap-3 md:pt-5 md:text-center">
                <span className="row-span-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1C1B40] font-serif text-sm md:h-10 md:w-10 md:text-lg text-[#E2C58F] dark:bg-[#E2C58F] dark:text-[#1C1B40]">{i+1}</span>
                <h3 className="col-start-2 font-serif text-base font-medium md:text-lg">{title}</h3>
                <p className="col-start-2 text-xs leading-relaxed text-[#514F60] dark:text-white/75 md:text-sm">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ADD REAL CUSTOMER TESTIMONIALS HERE ONLY AFTER APPROVAL */}
      <AboutCTA />
    </main>
  );
}

