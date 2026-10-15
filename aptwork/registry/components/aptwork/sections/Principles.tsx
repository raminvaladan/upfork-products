"use client";

import { Eye, Server, Timer, type LucideIcon } from "lucide-react";
import { useRef } from "react";
import { SectionHeading } from "@/components/aptwork/ui/SectionHeading";
import { principles, proofTiles } from "@/lib/aptwork/data/site";
import { fadeUp, revealNow } from "@/lib/aptwork/anim";
import { gsap, useGSAP } from "@/lib/aptwork/gsap";

const ICONS: Record<string, LucideIcon> = { timer: Timer, eye: Eye, server: Server };

/**
 * Three promises in three columns. Hovering one draws a fire line under it from the left, and
 * leaving wipes it away to the right. Below them, three proof tiles.
 */
export function Principles() {
  const sectionRef = useRef<HTMLElement>(null);
  const lines = useRef<(HTMLSpanElement | null)[]>([]);

  useGSAP(
    () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.set(lines.current, { scaleX: 0, transformOrigin: "left center" });
      if (reduced) {
        revealNow(".principle-card, .proof-row", sectionRef.current);
        return;
      }
      gsap.fromTo(
        ".principle-card",
        { opacity: 0, yPercent: 10 },
        { opacity: 1, yPercent: 0, stagger: 0.08, duration: 0.9, ease: "power2.out", scrollTrigger: { trigger: ".principle-grid", start: "top 80%" } },
      );
      const tl = gsap.timeline({ scrollTrigger: { trigger: ".proof-row", start: "top 88%" } });
      tl.add(fadeUp(".proof-tile", sectionRef.current, { to: { stagger: 0.1 } }));
      gsap.set(".proof-row", { opacity: 1 });
    },
    { scope: sectionRef },
  );

  const lineIn = (i: number) => {
    const el = lines.current[i];
    if (!el) return;
    gsap.killTweensOf(el);
    gsap.set(el, { transformOrigin: "left center" });
    gsap.to(el, { scaleX: 1, duration: 0.55, ease: "power2.out" });
  };
  const lineOut = (i: number) => {
    const el = lines.current[i];
    if (!el) return;
    gsap.killTweensOf(el);
    gsap.set(el, { transformOrigin: "right center" });
    gsap.to(el, { scaleX: 0, duration: 0.55, ease: "power2.out" });
  };

  return (
    <section ref={sectionRef} id="platform" className="relative w-full pt-[25vw] pb-[8vw] text-white max-lg:pt-[48vw]" aria-labelledby="principles-title">
      <SectionHeading
        id="principles-title"
        dim={principles.title.dim}
        bright={principles.title.bright}
        description={principles.subtitle}
        className="mb-[5vw] px-[4vw] max-md:mb-[12vw]"
      />

      <div className="principle-grid grid grid-cols-3 max-lg:grid-cols-1">
        {principles.items.map((item, i) => {
          const Icon = ICONS[item.icon] ?? Timer;
          return (
            <div
              key={item.title}
              onMouseEnter={() => lineIn(i)}
              onMouseLeave={() => lineOut(i)}
              className="principle-card js-reveal relative flex h-[30vw] flex-col justify-between px-[4vw] pt-[2vw] pb-[3vw] max-lg:h-auto max-lg:px-[5vw] max-lg:py-[6vw]"
            >
              <div>
                <span className="mb-[2.4vw] flex size-[clamp(52px,4.2vw,68px)] items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] shadow-[inset_0_1px_0_#ff8e5d33] max-lg:mb-[4vw]">
                  <Icon className="size-[55%] text-fire-500" strokeWidth={1.5} />
                </span>
                <h3 className="text-title mb-[1.6vw] font-normal max-lg:mb-[2vw]">{item.title}</h3>
                <p className="text-lead max-w-[30rem] leading-normal font-light text-white/75">{item.text}</p>
              </div>
              <div className="relative mt-[3vw] h-px w-full bg-white/15">
                <span
                  ref={(el) => {
                    lines.current[i] = el;
                  }}
                  className="bg-fire absolute inset-0 h-px w-full will-change-transform"
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="proof-row js-reveal mx-auto mt-[5vw] flex max-w-section flex-col items-center justify-center gap-2 px-4 max-lg:mt-[10vw] lg:flex-row lg:px-0">
        {proofTiles.map((tile) => (
          <a key={tile.lead} href="#" className={`proof-tile gradient-tile gradient-tile--${tile.variant} max-w-96 min-w-64 px-3.5 py-3.5`}>
            <span className="flex items-center gap-x-3">
              <img className="size-12 shrink-0" src={tile.icon} alt="" />
              <span className="text-[17px] leading-snug text-fg-soft">
                <strong className="font-medium text-white">{tile.lead}</strong> {tile.rest}
              </span>
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
