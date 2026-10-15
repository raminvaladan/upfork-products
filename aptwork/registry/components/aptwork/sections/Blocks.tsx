"use client";

import { ArrowUpRight } from "lucide-react";
import { useRef, useState } from "react";
import { getIcon } from "@/components/aptwork/ui/icons";
import { TextReveal } from "@/components/aptwork/ui/TextReveal";
import { blocks } from "@/lib/aptwork/data/site";
import { cn } from "@/lib/aptwork/cn";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/aptwork/gsap";

/**
 * The five kinds of blocks on a rail that slides sideways while the section is pinned. The active
 * card is filled with fire that grows from its centre; hovering another card moves the fire to it.
 */
export function Blocks() {
  const sectionRef = useRef<HTMLElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const fills = useRef<(HTMLDivElement | null)[]>([]);
  const reveal = useRef(blocks.items.map((_, i) => ({ value: i === 0 ? 100 : -40 })));
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);

  useGSAP(
    () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      fills.current.forEach((el, i) => el?.style.setProperty("--reveal", `${reveal.current[i].value}%`));
      if (reduced) {
        gsap.set(rowRef.current, { clearProps: "transform" });
        return;
      }
      const mm = gsap.matchMedia();
      mm.add(
        { desktop: "(min-width: 1025px)", tablet: "(min-width: 541px) and (max-width: 1024px)", phone: "(max-width: 540px)" },
        (ctx) => {
          const { desktop, tablet } = ctx.conditions as { desktop: boolean; tablet: boolean };
          const [from, to] = desktop ? [62, -36] : tablet ? [50, -66] : [50, -78];
          gsap.fromTo(
            rowRef.current,
            { xPercent: from },
            { xPercent: to, ease: "none", scrollTrigger: { trigger: sectionRef.current, start: "top 20%", end: "bottom bottom", scrub: true } },
          );
        },
      );
      requestAnimationFrame(() => ScrollTrigger.refresh());
    },
    { scope: sectionRef },
  );

  const activate = (i: number) => {
    const prev = activeRef.current;
    if (i === prev) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tween = (idx: number, value: number) =>
      gsap.to(reveal.current[idx], {
        value,
        duration: reduced ? 0 : 0.45,
        ease: "power2.out",
        overwrite: true,
        onUpdate: () => fills.current[idx]?.style.setProperty("--reveal", `${reveal.current[idx].value}%`),
      });
    tween(prev, -40);
    tween(i, 100);
    activeRef.current = i;
    setActive(i);
  };

  return (
    <section ref={sectionRef} className="relative h-[275vh] w-full text-white motion-reduce:h-auto" aria-labelledby="blocks-title">
      <div className="relative w-[62%] px-[4vw] pt-[6vw] max-lg:w-[88%] max-lg:px-[5vw] max-lg:pt-[15vw] max-md:w-full">
        <TextReveal stagger={0.014}>
          <h2 id="blocks-title" className="text-section font-normal">
            <span className="tone-dim">{blocks.title.dim}</span>
            <br />
            <span className="text-white">{blocks.title.bright}</span>
          </h2>
        </TextReveal>
        <div className="mt-[1.6vw] w-[78%] max-lg:mt-[5vw] max-lg:w-full">
          <TextReveal by="lines">
            <p className="text-lead font-light text-fg-soft">{blocks.text}</p>
          </TextReveal>
        </div>
      </div>

      <div className="sticky top-0 flex h-[100svh] w-full flex-col overflow-hidden motion-reduce:static motion-reduce:h-auto max-md:mt-[-24vw] motion-reduce:max-md:mt-0">
        <div className="relative flex flex-1 items-center motion-reduce:block">
          <div
            ref={rowRef}
            className="flex gap-[1.6vw] px-[4vw] will-change-transform max-lg:gap-[2.5vw] max-md:gap-[5vw] motion-reduce:grid motion-reduce:grid-cols-3 motion-reduce:py-[5vw] motion-reduce:max-lg:grid-cols-2 motion-reduce:max-md:grid-cols-1"
          >
            {blocks.items.map((item, i) => {
              const Icon = getIcon(item.icon);
              const on = active === i;
              return (
                <a
                  key={item.title}
                  href="#"
                  onMouseEnter={() => activate(i)}
                  onFocus={() => activate(i)}
                  className="group card--navy relative flex h-[30vw] w-[27vw] shrink-0 flex-col justify-between overflow-hidden rounded-card p-[1.7vw] max-lg:h-[62vw] max-lg:w-[52vw] max-lg:p-[3vw] max-md:h-[92vw] max-md:w-[76vw] max-md:p-[5.5vw] motion-reduce:h-auto motion-reduce:min-h-[24vw] motion-reduce:w-auto"
                >
                  <div ref={(el) => { fills.current[i] = el; }} className="bg-fire radial-fill absolute inset-0" aria-hidden />
                  <div className="relative flex items-start justify-between">
                    <span
                      className={cn(
                        "flex size-[4.2vw] items-center justify-center rounded-[1.1vw] border transition-colors duration-300 max-lg:size-[9vw] max-lg:rounded-[2.2vw] max-md:size-[13vw] max-md:rounded-[3.4vw]",
                        on ? "border-white/40 bg-white/15" : "border-white/12 bg-white/[0.04]",
                      )}
                    >
                      <Icon className={cn("size-[46%] transition-colors duration-300", on ? "text-white" : "text-fire-400")} strokeWidth={1.6} />
                    </span>
                    <span
                      className={cn(
                        "relative flex size-[3vw] items-center justify-center overflow-hidden rounded-full border border-white/30 transition-colors duration-300 max-lg:size-[7vw] max-md:size-[10vw]",
                        on ? "bg-white text-black" : "text-white",
                      )}
                    >
                      <ArrowUpRight className="size-[45%] transition-transform duration-300 ease-out group-hover:translate-x-[150%] group-hover:-translate-y-[150%]" />
                      <ArrowUpRight className="absolute size-[45%] -translate-x-[150%] translate-y-[150%] transition-transform duration-300 ease-out group-hover:translate-x-0 group-hover:translate-y-0" />
                    </span>
                  </div>
                  <div className="relative">
                    <h3 className="mb-[1vw] text-[2.5vw] leading-none font-normal tracking-[-0.03em] max-lg:mb-[2vw] max-lg:text-[5vw] max-md:text-[7vw]">
                      {item.title}
                    </h3>
                    <ul className="space-y-[0.45vw] max-lg:space-y-[1vw] max-md:space-y-[1.8vw]">
                      {item.items.map((it) => (
                        <li key={it} className="flex items-center gap-[0.7vw] text-[1.2vw] text-white/90 max-lg:gap-[1.5vw] max-lg:text-[2.8vw] max-md:text-[4vw]">
                          <span className="size-1.5 shrink-0 rounded-full bg-white" />
                          {it}
                        </li>
                      ))}
                    </ul>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
