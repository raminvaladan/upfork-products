"use client";

import { ArrowUpRight } from "lucide-react";
import { Fragment, useEffect, useRef } from "react";
import { InitialsAvatar } from "@/components/aptwork/ui/InitialsAvatar";
import { SectionHeading } from "@/components/aptwork/ui/SectionHeading";
import { StringLine } from "@/components/aptwork/ui/StringLine";
import { TextReveal } from "@/components/aptwork/ui/TextReveal";
import { results } from "@/lib/aptwork/data/site";
import { gsap, useGSAP } from "@/lib/aptwork/gsap";
import { primeAudioOnGesture } from "@/lib/aptwork/pluck";

type Story = (typeof results.items)[number];

/**
 * Customer results as a list of rows divided by pluckable strings. Hovering the list brings up a
 * floating case-study card that springs to the row under the cursor and pops that story on top.
 */
export function Results() {
  const sectionRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const rows = useRef<(HTMLDivElement | null)[]>([]);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const items = results.items;

  useEffect(() => primeAudioOnGesture(), []);

  useGSAP(
    () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const seps = gsap.utils.toArray<HTMLElement>("[data-sep]", sectionRef.current);
      if (reduced) gsap.set(seps, { scaleX: 1 });
      else
        seps.forEach((sep) =>
          gsap.to(sep, { scaleX: 1, duration: 0.8, ease: "power2.inOut", scrollTrigger: { trigger: sep, start: "top 88%", toggleActions: "play none none none" } }),
        );

      const stack = stackRef.current!;
      const layerEls = layers.current.filter(Boolean) as HTMLDivElement[];
      gsap.set(stack, { y: 0 });
      layerEls.forEach((l, i) => gsap.set(l, { zIndex: i + 1, scale: i === 0 ? 1 : 0, opacity: 1 }));
      let z = items.length;
      let activeIndex: number | null = null;
      let pointer: { x: number; y: number } | null = null;

      const moveTo = (i: number) => {
        const row = rows.current[i];
        if (row) {
          const curY = gsap.getProperty(stack, "y") as number;
          const r = stack.getBoundingClientRect();
          const baseCenter = r.top + r.height / 2 - curY;
          const rr = row.getBoundingClientRect();
          const y = rr.top + rr.height / 2 - baseCenter;
          if (reduced) gsap.set(stack, { y });
          else gsap.to(stack, { y, duration: 0.65, ease: "back.out(1.6)" });
        }
        const layer = layerEls[i];
        if (layer) {
          z += 1;
          gsap.set(layer, { zIndex: z });
          gsap.killTweensOf(layer);
          if (reduced) gsap.set(layer, { scale: 1 });
          else {
            gsap.set(layer, { scale: 0 });
            gsap.to(layer, { scale: 1, duration: 0.45, ease: "power2.out" });
          }
        }
      };

      const test = () => {
        if (!pointer || !listRef.current) return;
        const lr = listRef.current.getBoundingClientRect();
        if (pointer.y < lr.top || pointer.y > lr.bottom || pointer.x < lr.left || pointer.x > lr.right) return;
        const hit = rows.current.findIndex((row) => {
          if (!row) return false;
          const b = row.getBoundingClientRect();
          return pointer!.y >= b.top && pointer!.y <= b.bottom;
        });
        if (hit !== -1 && hit !== activeIndex) {
          activeIndex = hit;
          moveTo(hit);
        }
      };
      const onMove = (e: MouseEvent) => {
        pointer = { x: e.clientX, y: e.clientY };
        test();
      };
      window.addEventListener("mousemove", onMove, { passive: true });
      window.addEventListener("scroll", test, { passive: true });

      const list = listRef.current!;
      const show = () => gsap.to(previewRef.current, { opacity: 1, duration: reduced ? 0 : 0.4, ease: "power2.out" });
      const hide = () => {
        activeIndex = null;
        gsap.to(previewRef.current, { opacity: 0, duration: reduced ? 0 : 0.4, ease: "power2.out" });
      };
      list.addEventListener("mouseenter", show);
      list.addEventListener("mouseleave", hide);
      return () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("scroll", test);
        list.removeEventListener("mouseenter", show);
        list.removeEventListener("mouseleave", hide);
      };
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} id="results" className="relative w-full py-[8vw] text-white max-lg:py-[14vw]" aria-labelledby="results-title">
      <div className="flex w-full items-center gap-[4vw] px-[4vw] max-lg:px-[5vw]">
        <div className="w-full">
          <SectionHeading id="results-title" dim={results.title.dim} bright={results.title.bright} align="left" className="mb-[4vw] max-lg:mb-[8vw]" />
          <div ref={listRef}>
            {items.map((item, i) => (
              <Fragment key={item.title}>
                {i !== 0 && (
                  <div data-sep className="relative h-px w-full origin-left scale-x-0">
                    <StringLine />
                  </div>
                )}
                <div
                  ref={(el) => {
                    rows.current[i] = el;
                  }}
                  className="relative py-[2.4vw] max-lg:py-[5vw]"
                >
                  <TextReveal by="lines">
                    <h3 className="text-[1.9vw] leading-[1.15] font-normal tracking-[-0.02em] max-lg:text-[4vw] max-md:text-[6vw]">{item.title}</h3>
                  </TextReveal>
                  <TextReveal by="lines">
                    <p className="text-meta mt-[0.8vw] font-code text-white/35 uppercase max-lg:mt-[2vw]">{item.meta}</p>
                  </TextReveal>
                </div>
              </Fragment>
            ))}
            <div data-sep className="relative h-px w-full origin-left scale-x-0">
              <StringLine />
            </div>
          </div>
        </div>

        <div ref={previewRef} className="pointer-events-none absolute right-[7%] flex w-[40vw] justify-center opacity-0 max-lg:hidden" aria-hidden>
          <div ref={stackRef} className="relative h-[23vw] w-[40vw] overflow-hidden rounded-card shadow-[0_40px_90px_-30px_#000] will-change-transform">
            {items.map((item, i) => (
              <div
                key={item.title}
                ref={(el) => {
                  layers.current[i] = el;
                }}
                className="absolute inset-0"
              >
                <CaseCard story={item} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function CaseCard({ story }: { story: Story }) {
  return (
    <div className="card card--shine relative flex size-full flex-col justify-between rounded-card bg-navy-900 p-[2vw]">
      <span className="pointer-events-none absolute -right-[20%] -bottom-[60%] size-[70%] rounded-full bg-fire-600/35 blur-[60px]" />
      <div className="relative flex items-center justify-between">
        <img src={story.logo} alt={story.company} className="h-[2vw] w-auto opacity-80 brightness-200 saturate-0" />
        <span className="flex items-center gap-1 font-code text-[0.72vw] tracking-[0.12em] text-white/45 uppercase">
          {results.cta}
          <ArrowUpRight className="size-[0.9vw]" />
        </span>
      </div>
      <p className="relative text-[1.5vw] leading-[1.22] font-light tracking-[-0.01em] text-white/85">
        {story.headline.before} <span className="text-fire font-normal">{story.headline.highlight}</span> {story.headline.after}
      </p>
      <div className="relative flex items-end justify-between gap-[1.5vw]">
        <p className="w-[60%] text-[0.95vw] leading-[1.45] text-white/60">“{story.quote}”</p>
        <div className="flex shrink-0 items-center gap-[0.7vw]">
          <InitialsAvatar name={story.author} className="size-[2.6vw] text-[0.9vw]" />
          <div className="text-right leading-tight">
            <p className="text-[0.95vw] text-white">{story.author}</p>
            <p className="text-[0.75vw] text-white/50">{story.role}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
