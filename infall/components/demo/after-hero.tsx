"use client";

import { useEffect, useRef, useState } from "react";

const features = [
  {
    title: "Pulls in everything",
    text: "Docs, repositories, tickets and threads, kept in step as they change. Nothing to export, nothing to tag.",
  },
  {
    title: "Answers in a second",
    text: "Ask in plain words. Every answer comes with the line it came from, so you can check it in one click.",
  },
  {
    title: "Stays yours",
    text: "It runs in your cloud, and every answer respects who could read the source in the first place.",
  },
];

/**
 * Demo only, not part of the hero: the section the dive lands in. It starts on the page's own background (where the
 * hero's veil ends) and its words rise in as they come into view.
 */
export function AfterHero() {
  const ref = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        io.disconnect();
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const rise = `transition-[opacity,transform] duration-1000 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none ${
    seen ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100"
  }`;

  return (
    <section
      ref={ref}
      aria-labelledby="after-hero-title"
      className="flex min-h-svh flex-col justify-center bg-[#f3eee6] px-4 py-28 text-[#17110b] sm:px-12 dark:bg-[#020203] dark:text-[#f6eee4]"
    >
      <div className="mx-auto w-full max-w-6xl">
        <p className={`font-mono text-[11px] tracking-[0.18em] text-[#a24f16] uppercase dark:text-[#ffc37a] ${rise}`}>
          Past the horizon
        </p>
        <h2
          id="after-hero-title"
          className={`mt-5 max-w-3xl font-serif text-[clamp(2.4rem,4vw+0.6rem,4.4rem)] leading-[1.04] tracking-[-0.01em] text-balance delay-100 ${rise}`}
        >
          Every answer arrives <em className="text-[#a24f16] dark:text-[#ffc37a]">with its source.</em>
        </h2>
        <div className="mt-16 grid gap-10 sm:grid-cols-3 sm:gap-8">
          {features.map((f, i) => (
            <div
              key={f.title}
              className={`border-t border-[#17110b]/15 pt-6 dark:border-white/12 ${rise}`}
              style={{ transitionDelay: `${200 + i * 120}ms` }}
            >
              <h3 className="text-[17px] font-medium">{f.title}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-[#17110b]/68 dark:text-[#f0e4d6]/68">{f.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
