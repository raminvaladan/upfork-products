"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/aptwork/ui/Button";
import { TextReveal } from "@/components/aptwork/ui/TextReveal";
import { integrations } from "@/lib/aptwork/data/site";
import { cn } from "@/lib/aptwork/cn";
import { fadeUp } from "@/lib/aptwork/anim";
import { gsap, useGSAP } from "@/lib/aptwork/gsap";

const FLYERS = 14;

/**
 * Integration tiles fly out of deep space, through the headline and past the camera, a few at a time.
 * Then two rows of tiles tilt up from the floor and run in opposite directions.
 */
export function Integrations() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const marqueeRef = useRef<HTMLDivElement>(null);

  const tiles = integrations.tiles;
  const flyers = Array.from({ length: FLYERS }, (_, i) => tiles[(i * 3) % tiles.length]);
  const rowA = tiles.slice(0, 20);
  const rowB = tiles.slice(20, 40);

  useGSAP(
    () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const items = gsap.utils.toArray<HTMLElement>(".fly-item", gridRef.current);
      if (reduced) {
        gsap.set(items, { opacity: 0.9 });
        gsap.set(".marquee-inner, .int-cta", { opacity: 1 });
        return;
      }

      // the fly-through
      const desktop = window.innerWidth > 1024;
      const inDur = desktop ? 1.5 : 4;
      const outDur = desktop ? 1.5 : 3.5;
      const groupStep = inDur + 0.4;
      const innerStagger = desktop ? 0.4 : 0.5;
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: stageRef.current, start: "top 20%", end: "bottom center", scrub: true },
      });
      const groups: number[][] = [];
      for (let i = 0; i < items.length; ) {
        const n = Math.min(items.length - i, gsap.utils.random(2, 3, 1));
        groups.push(Array.from({ length: n }, (_, k) => i + k));
        i += n;
      }
      groups.forEach((g, gi) =>
        g.forEach((idx, k) => {
          const el = items[idx];
          const t = gi * groupStep + k * innerStagger;
          gsap.set(el, {
            transformOrigin: "50% 50%",
            opacity: 0,
            filter: "blur(10px)",
            x: desktop ? gsap.utils.random(-220, 220) : gsap.utils.random(-40, 40),
            y: gsap.utils.random(-180, 180),
            z: desktop ? gsap.utils.random(-2200, -1600) : gsap.utils.random(-550, -400),
          });
          tl.to(el, { z: 0, opacity: 1, filter: "blur(0px)", duration: inDur }, t).to(
            el,
            { z: desktop ? gsap.utils.random(1400, 1800) : gsap.utils.random(500, 700), opacity: 0, filter: "blur(10px)", duration: outDur },
            t + inDur,
          );
        }),
      );

      // the marquee rows tilt up from the floor
      gsap.fromTo(
        marqueeRef.current,
        { opacity: 0, x: "5%", rotateY: 15, rotateZ: 5, rotateX: 60 },
        {
          x: "0%",
          opacity: 1,
          rotateX: 0,
          rotateY: 0,
          rotateZ: 0,
          ease: "none",
          scrollTrigger: { trigger: marqueeRef.current, start: "top 85%", end: "bottom 55%", scrub: true },
        },
      );
      gsap
        .timeline({ scrollTrigger: { trigger: ".int-cta", start: "top 92%" } })
        .add(fadeUp(".int-cta", sectionRef.current));
    },
    { scope: sectionRef },
  );

  // run the rows only while they are on screen
  useEffect(() => {
    const wrap = marqueeRef.current;
    if (!wrap) return;
    const tracks = wrap.querySelectorAll<HTMLElement>("[data-track]");
    const io = new IntersectionObserver(([entry]) => {
      tracks.forEach((t) => (t.style.animationPlayState = entry.isIntersecting ? "running" : "paused"));
    });
    io.observe(wrap);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={sectionRef} id="integrations" className="relative w-full text-white" aria-labelledby="integrations-title">
      {/* fly-through */}
      <div ref={stageRef} className="relative z-[2] h-[240vh] w-full text-center">
        <div className="sticky top-0 flex h-[100svh] w-full items-center justify-center">
          <div className="w-3/5 max-lg:w-4/5">
            <TextReveal stagger={0.014}>
              <h2 id="integrations-title" className="text-section font-normal">
                <span className="tone-dim">{integrations.title.dim}</span>
                <br />
                <span className="text-white">{integrations.title.bright}</span>
              </h2>
            </TextReveal>
          </div>
        </div>
        <div className="sticky top-0 z-20 -mt-[100svh] flex h-[100svh] w-full items-center justify-center overflow-hidden" aria-hidden>
          <div ref={gridRef} className="grid grid-cols-5 gap-[3vw] perspective-[350vw] max-md:grid-cols-3 max-md:gap-[6vw]">
            {flyers.map((src, i) => (
              <div key={i} className="fly-item flex h-[8vw] w-[14vw] items-center justify-center opacity-0 max-md:h-[22vw] max-md:w-[26vw]">
                <span className="flex size-[7.4vw] items-center justify-center rounded-[1.7vw] border border-white/25 bg-gradient-to-b from-white/[0.14] to-white/[0.05] p-[1.6vw] shadow-[0_30px_60px_-20px_#000,inset_0_1px_0_#ffffff33] max-md:size-[20vw] max-md:rounded-[4.4vw] max-md:p-[4.4vw]">
                  <img src={src} alt="" className="size-full object-contain" />
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* marquee */}
      <div className="relative mx-auto w-full max-w-widest pb-[8vw] lg:w-[90%] lg:px-8">
        <div className="effect-volt hidden md:block" aria-hidden />
        <TextReveal by="lines" className="mx-auto mb-12 max-w-xl px-6 text-center">
          <p className="text-lead font-light text-fg-soft">{integrations.description}</p>
        </TextReveal>
        <div className="overflow-hidden [perspective:1000px]">
          <div ref={marqueeRef} className="marquee-inner [transform-style:preserve-3d]">
            <MarqueeRow items={rowA} />
            <MarqueeRow items={rowB} reverse />
            <MarqueeRow items={tiles.slice(10, 30)} className="lg:hidden" />
          </div>
        </div>
        <div className="int-cta js-reveal mt-12 flex justify-center">
          <Button href="#" variant="secondary" arrow>
            {integrations.cta}
          </Button>
        </div>
      </div>
    </section>
  );
}

function MarqueeRow({ items, reverse, className }: { items: string[]; reverse?: boolean; className?: string }) {
  const doubled = [...items, ...items];
  return (
    <div
      className={cn("mask-fade-x relative overflow-hidden py-[10px]", className)}
      style={{ ["--direction" as string]: reverse ? "reverse" : "normal", ["--speed" as string]: `${doubled.length * 2}s` }}
    >
      <div data-track className="flex w-max animate-marquee-x flex-row gap-3 pl-3 [animation-play-state:paused] md:gap-4 md:pl-4">
        {doubled.map((src, i) => (
          <span
            key={i}
            className="flex size-14 items-center justify-center rounded-xl border border-white/15 bg-white/[0.03] p-3 transition-[transform,border,background-color] duration-300 hover:scale-110 hover:border-white/25 hover:bg-white/10 md:size-[70px] md:p-4"
          >
            <img src={src} alt="" className="size-full object-contain" />
          </span>
        ))}
      </div>
    </div>
  );
}
