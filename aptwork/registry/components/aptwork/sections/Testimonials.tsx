"use client";

import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { InitialsAvatar } from "@/components/aptwork/ui/InitialsAvatar";
import { SectionHeading } from "@/components/aptwork/ui/SectionHeading";
import { testimonials } from "@/lib/aptwork/data/site";
import { cn } from "@/lib/aptwork/cn";
import { Flip, gsap, useGSAP } from "@/lib/aptwork/gsap";

const T = testimonials.items;
const N = T.length;

/**
 * One voice at a time: a glass card with the quote, the people as a strip of avatars across its top
 * edge (the speaker centred, larger, in a fire ring), arrow buttons, and drag to switch.
 */
export function Testimonials() {
  const sectionRef = useRef<HTMLElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);
  const drag = useRef<{ x: number; dx: number } | null>(null);
  const [active, setActive] = useState(0);

  const go = (next: number) => {
    if (next === active) return;
    if (stripRef.current) flipState.current = Flip.getState(stripRef.current.querySelectorAll("[data-avatar]"));
    setActive(((next % N) + N) % N);
  };
  const next = () => go(active + 1);
  const prev = () => go(active - 1);

  useLayoutEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (flipState.current && !reduced) {
      Flip.from(flipState.current, { duration: 0.6, ease: "expo.out", scale: true, absolute: false });
    }
    flipState.current = null;
    if (contentRef.current && !reduced) {
      gsap.fromTo(contentRef.current, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" });
    }
  }, [active]);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(".t-fade", { opacity: 1, y: 0 });
        return;
      }
      gsap.fromTo(
        ".t-fade",
        { opacity: 0, y: 40 },
        { opacity: 1, y: 0, duration: 0.8, stagger: 0.12, ease: "power2.out", scrollTrigger: { trigger: sectionRef.current, start: "top 70%", once: true } },
      );
    },
    { scope: sectionRef },
  );

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    drag.current = { x: e.clientX, dx: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    drag.current.dx = e.clientX - drag.current.x;
    gsap.set(contentRef.current, { x: drag.current.dx * 0.35 });
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    gsap.to(contentRef.current, { x: 0, duration: 0.4, ease: "power3.out" });
    if (!d) return;
    if (d.dx > 100) prev();
    else if (d.dx < -100) next();
  };

  const t = T[active];
  const half = Math.floor(N / 2);

  return (
    <section ref={sectionRef} className="w-full px-[4vw] py-[8vw] text-white max-lg:px-[5vw] max-lg:py-[14vw]" aria-labelledby="testimonials-title">
      <div className="flex w-full flex-col gap-[7vw] max-lg:gap-[14vw]">
        <SectionHeading id="testimonials-title" dim={testimonials.title.dim} bright={testimonials.title.bright} className="mx-auto w-[70%] max-lg:w-full" />

        <div className="relative max-md:mt-6">
          <div
            className="t-fade js-reveal relative mx-auto h-[30vw] w-3/5 cursor-grab touch-pan-y overflow-hidden rounded-[2vw] border border-white/10 bg-white/[0.04] select-none active:cursor-grabbing max-lg:h-[54vw] max-lg:w-full max-lg:rounded-[5vw] max-md:h-[112vw]"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <span className="pointer-events-none absolute -top-[30%] left-1/2 h-[60%] w-[70%] -translate-x-1/2 rounded-full bg-fire-600/20 blur-[90px]" aria-hidden />
            <div
              ref={contentRef}
              aria-live="polite"
              className="relative flex size-full flex-col items-center justify-center gap-[2.4vw] px-[6vw] pt-[8vw] pb-[4vw] text-center max-lg:gap-[4vw] max-lg:px-[8vw] max-lg:pt-[14vw] max-md:gap-[6vw] max-md:px-[7vw] max-md:pt-[24vw] max-md:pb-[8vw]"
            >
              <div className="flex flex-col gap-[0.4vw] max-md:gap-2">
                <p className="text-fire text-[2.6vw] leading-tight max-lg:text-[4vw] max-md:text-[6.4vw]">{t.name}</p>
                <p className="text-[1.1vw] text-white/80 max-lg:text-[2.2vw] max-md:text-[3.8vw]">{t.role}</p>
              </div>
              <p className="w-[86%] text-[1.2vw] leading-[1.6] text-white/70 max-lg:w-full max-lg:text-[2.3vw] max-md:text-[4vw]">
                “<span className="text-white">{t.lead}</span>
                {t.rest}”
              </p>
            </div>
          </div>

          <div ref={stripRef} className="t-fade js-reveal absolute -top-[2.6vw] left-1/2 flex w-full -translate-x-1/2 items-center justify-center max-lg:-top-[5vw] max-md:-top-[8vw]">
            {T.map((p, i) => {
              const d = (i - active + N) % N;
              const offset = d <= half ? d : d - N;
              const isActive = offset === 0;
              return (
                <button
                  key={p.name}
                  type="button"
                  data-avatar
                  data-flip-id={p.name}
                  onClick={() => go(i)}
                  aria-label={`Show testimonial from ${p.name}`}
                  aria-current={isActive}
                  style={{ order: offset, zIndex: isActive ? 10 : N - Math.abs(offset) }}
                  className={cn(
                    "relative shrink-0 cursor-pointer rounded-full",
                    isActive
                      ? "bg-fire mx-[2vw] size-[8vw] p-[0.35vw] max-lg:size-[14vw] max-md:mx-[4vw] max-md:size-[19vw]"
                      : cn("size-[5vw] opacity-60 transition-opacity hover:opacity-100 max-lg:size-[9vw] max-md:size-[12vw]", offset < 0 ? "-mr-[1vw]" : "-ml-[1vw]"),
                  )}
                >
                  <InitialsAvatar
                    name={p.name}
                    initials={p.initials}
                    hue={p.hue}
                    className={cn("size-full border-[0.25vw] border-ink-deep", isActive ? "text-[2.4vw] max-lg:text-[4.4vw] max-md:text-[6vw]" : "text-[1.5vw] max-lg:text-[2.8vw] max-md:text-[3.8vw]")}
                  />
                </button>
              );
            })}
          </div>

          <div className="t-fade js-reveal mt-[3vw] flex justify-center gap-3 max-md:mt-[8vw]">
            <ArrowButton label="Previous testimonial" onClick={prev} d="M19 12H5M5 12L12 19M5 12L12 5" />
            <ArrowButton label="Next testimonial" onClick={next} d="M5 12H19M19 12L12 5M19 12L12 19" />
          </div>
        </div>
      </div>
    </section>
  );
}

function ArrowButton({ label, onClick, d }: { label: string; onClick: () => void; d: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="group relative flex size-12 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-white/20 text-white/80 transition-colors hover:text-white max-md:size-11"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="relative z-[2]" aria-hidden>
        <path d={d} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="bg-fire absolute inset-0 origin-center scale-0 rounded-full transition-transform duration-300 ease-in-out group-hover:scale-100" />
    </button>
  );
}
