"use client";

import { useRef, useState } from "react";
import { SectionHeading } from "@/components/aptwork/ui/SectionHeading";
import { WorkflowWindow } from "@/components/aptwork/workflow/WorkflowWindow";
import { workflowsSection } from "@/lib/aptwork/data/site";
import { flows } from "@/lib/aptwork/data/workflows";
import { cn } from "@/lib/aptwork/cn";
import { gsap, useGSAP } from "@/lib/aptwork/gsap";

/**
 * A fire-colored dome rises over the hero, then the section pins: a progress line fills down the list
 * of use cases, each scroll step snaps to the next one, and its product window slides up over the
 * previous (which dims). The window on top is the one running its workflow.
 */
export function Workflows() {
  const sectionRef = useRef<HTMLElement>(null);
  const domeRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const items = workflowsSection.items;

  useGSAP(
    () => {
      const section = sectionRef.current!;
      const q = gsap.utils.selector(section);
      const layers = q("[data-layer]");
      const dots = q("[data-dot]");
      const steps = items.length - 1;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      gsap.set(progressRef.current, { scaleY: 0 });
      gsap.set(dots[0], { backgroundColor: "#ffffff", borderColor: "#ffffff" });
      dots.slice(1).forEach((d) => gsap.set(d, { backgroundColor: "#f06a0e", borderColor: "rgba(255,255,255,0.55)" }));
      gsap.set(layers, { filter: "brightness(1)" });
      if (reduced) layers.slice(1).forEach((l) => gsap.set(l, { opacity: 0 }));
      else layers.slice(1).forEach((l) => gsap.set(l, { yPercent: 104 }));

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "10% top",
          end: "bottom bottom",
          scrub: true,
          snap: reduced ? undefined : { snapTo: 1 / steps, duration: { min: 0.25, max: 0.7 }, ease: "power1.inOut", delay: 0.18 },
          onUpdate: (self) => setActive(Math.min(steps, Math.round(self.progress * steps))),
        },
      });
      tl.to(progressRef.current, { scaleY: 1, ease: "none", duration: steps }, 0);
      for (let i = 0; i < steps; i++) {
        if (reduced) tl.to(layers[i + 1], { opacity: 1, ease: "none", duration: 1 }, i);
        else tl.to(layers[i + 1], { yPercent: 0, ease: "power2.inOut", duration: 1 }, i);
        tl.to(layers[i], { filter: "brightness(0.3)", scale: 0.96, ease: "power2.inOut", duration: 1 }, i);
        tl.set(dots[i + 1], { backgroundColor: "#ffffff", borderColor: "#ffffff" }, i + 1);
      }

      if (!reduced) {
        const trigger = { trigger: section, start: "top bottom", end: "30% bottom", scrub: true };
        gsap.to(domeRef.current, { yPercent: window.innerWidth > 1024 ? -70 : -50, ease: "none", scrollTrigger: trigger });
        gsap.fromTo(
          domeRef.current,
          { clipPath: "ellipse(150% 100% at 50% 100%)" },
          { clipPath: "ellipse(60% 100% at 50% 100%)", ease: "power2.out", scrollTrigger: trigger },
        );
      }
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} id="workflows" className="relative h-[400vh] w-full pt-[8vw] text-white max-lg:pt-[30vw]" aria-labelledby="workflows-title">
      {/* the dome that rises over the end of the hero */}
      <div ref={domeRef} className="bg-fire absolute top-0 left-0 z-[2] h-[50vh] w-full will-change-[clip-path,transform]" aria-hidden />

      <div className="bg-fire sticky top-0 z-[3] flex h-[100svh] w-full flex-col items-center justify-center gap-[3.4vw] overflow-hidden px-[4vw] max-lg:justify-start max-lg:gap-8 max-lg:px-[5vw] max-lg:pt-[18vw] max-md:pt-[24vw]">
        <SectionHeading id="workflows-title" dim={workflowsSection.title.dim} bright={workflowsSection.title.bright} surface="fire" stacked={false} />

        <div className="flex w-full items-center gap-[4vw] max-lg:flex-col max-lg:items-stretch max-lg:gap-6">
          {/* desktop: the timeline list */}
          <div className="relative w-[32%] shrink-0 max-lg:hidden">
            <div className="absolute top-[calc(0.55vw+5px)] left-[4.5px] h-[21vw] w-px bg-white/25" />
            <div ref={progressRef} className="absolute top-[calc(0.55vw+5px)] left-[4.5px] h-[21vw] w-px origin-top bg-white" />
            <ol className="flex flex-col">
              {items.map((item, i) => (
                <li key={item.id} className="relative flex h-[7vw] items-start gap-[1.3vw]">
                  <span data-dot className="relative z-10 mt-[0.55vw] size-2.5 shrink-0 rounded-full border bg-fire-500" />
                  <div className={cn("transition-opacity duration-500", active === i ? "opacity-100" : "opacity-[0.68]")}>
                    <h3 className="text-[1.55vw] leading-[1.2] tracking-[-0.01em]">{item.title}</h3>
                    <p className="mt-[0.45vw] font-code text-[0.78vw] tracking-[0.08em] text-white/75 uppercase">{item.meta}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* tablet and phone: the current step and a segmented progress bar */}
          <div className="hidden max-lg:block">
            <div className="mb-3 flex gap-1.5">
              {items.map((item, i) => (
                <span key={item.id} className={cn("h-[3px] flex-1 rounded-full transition-colors duration-500", i <= active ? "bg-white" : "bg-white/30")} />
              ))}
            </div>
            <div className="relative h-[4.6em] text-[4.2vw] md:text-[2.6vw]">
              {items.map((item, i) => (
                <div
                  key={item.id}
                  className={cn("absolute inset-0 transition-[opacity,translate] duration-500", active === i ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0")}
                  aria-hidden={active !== i}
                >
                  <h3 className="leading-tight">{item.title}</h3>
                  <p className="mt-1 font-code text-[0.62em] tracking-[0.08em] text-white/75 uppercase">{item.meta}</p>
                </div>
              ))}
            </div>
          </div>

          {/* the stacked product windows */}
          <div className="relative h-[38vw] w-full overflow-hidden rounded-window shadow-[0_50px_100px_-30px_#3a0700cc] max-lg:h-[64vw] max-md:h-[112vw]">
            {flows.map((flow, i) => (
              <div key={flow.id} data-layer className="absolute inset-0 origin-top will-change-transform" style={{ zIndex: i + 1 }}>
                <WorkflowWindow flow={flow} active={active === i} hint={workflowsSection.hint} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* the fire melts into the dark section below: same gradient, faded by a mask, no clipped blur */}
      <div
        className="bg-fire pointer-events-none absolute top-full left-0 z-[2] h-[42vh] w-full [mask-image:linear-gradient(to_bottom,#000_0%,rgba(0,0,0,0.86)_10%,rgba(0,0,0,0.7)_20%,rgba(0,0,0,0.55)_30%,rgba(0,0,0,0.41)_40%,rgba(0,0,0,0.29)_50%,rgba(0,0,0,0.19)_60%,rgba(0,0,0,0.11)_70%,rgba(0,0,0,0.05)_80%,rgba(0,0,0,0.015)_90%,transparent_100%)] max-lg:h-[30vh]"
        aria-hidden
      />
    </section>
  );
}
