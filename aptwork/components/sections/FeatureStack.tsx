"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { TextReveal } from "@/components/ui/TextReveal";
import { stack } from "@/data/site";
import { cn } from "@/lib/cn";
import { gsap, useGSAP } from "@/lib/gsap";

type Card = (typeof stack)[number];

/**
 * Two 600px cards that stick 112px from the top: the second slides up over the first, which dims
 * and sinks back as it is covered.
 */
export function FeatureStack() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const section = sectionRef.current!;
      const cards = gsap.utils.toArray<HTMLElement>("[data-stack-card]", section);
      gsap.fromTo(section, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: "power1.out", scrollTrigger: { trigger: section, start: "top 85%" } });
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        cards.slice(0, -1).forEach((card, i) => {
          const inner = card.querySelector("[data-stack-inner]");
          gsap.to(inner, {
            scale: 0.94,
            filter: "brightness(0.42)",
            ease: "none",
            scrollTrigger: { trigger: cards[i + 1], start: "top bottom", end: "top 112px", scrub: true },
          });
        });
      });
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} className="w-full px-4 py-[6vw] opacity-0 md:px-8" aria-label="Build and debug">
      <div className="mx-auto flex max-w-wide flex-col gap-12">
        {stack.map((card) => (
          <StackCard key={card.id} card={card} />
        ))}
      </div>
    </section>
  );
}

function StackCard({ card }: { card: Card }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fire = card.variant === "fire";

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? video.play().catch(() => {}) : video.pause()), { threshold: 0.15 });
    io.observe(video);
    return () => io.disconnect();
  }, []);

  return (
    <div data-stack-card className="lg:sticky lg:top-28 lg:h-[600px]">
      <div
        data-stack-inner
        className={cn(
          "relative flex h-full origin-top flex-col gap-y-2 overflow-hidden rounded-card border border-white/10 will-change-transform lg:flex-row lg:items-center lg:gap-x-8",
          fire ? "bg-navy-700" : "bg-night",
        )}
      >
        {fire && (
          <>
            <img src="/images/glow-red.svg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full lg:w-[85%]" />
            <div className="pointer-events-none absolute left-0 aspect-[3.9] w-full -translate-y-[60%]" aria-hidden>
              <img src="/images/stars-wide-bar.svg" width={1439} height={366} alt="" className="absolute inset-0 size-full object-cover" />
            </div>
          </>
        )}

        {/* media */}
        <div className="relative z-10 flex items-center max-lg:px-6 max-lg:pt-6 md:max-lg:px-8 md:max-lg:pt-8 lg:order-2 lg:h-full lg:w-1/2 lg:py-8 lg:pr-12 xl:pr-16">
          <div className={cn("relative flex w-full items-center overflow-hidden", !fire && "mask-radial")}>
            <video
              ref={videoRef}
              src={card.video}
              poster={card.poster}
              muted
              loop
              playsInline
              preload="metadata"
              className="aspect-video w-full overflow-hidden rounded-[1rem] object-cover shadow-[0_30px_60px_-25px_#000c]"
            />
          </div>
        </div>

        {/* content */}
        <div className="relative z-10 max-lg:p-6 md:max-lg:p-8 lg:w-1/2 lg:py-12 lg:pl-12 xl:pl-20">
          <div className="rich text-md text-fg-soft xl:max-w-[510px]">
            <TextReveal stagger={0.012}>
              <h2 className="mb-5 text-[clamp(2rem,3.1vw,3.25rem)] leading-[1.02] font-normal tracking-[-0.035em] text-white">{card.title}</h2>
            </TextReveal>
            <p className="text-lg font-light">{card.lead}</p>
            <ul className={cn("check-list", card.list === "code" ? "check-list--code" : "check-list--tick check-list--grid")}>
              {card.items.map((it) => (
                <li key={it.strong}>
                  <strong>{it.strong}</strong>
                  {it.rest}
                </li>
              ))}
            </ul>
            {"cta" in card && card.cta && (
              <Button href="#" variant="secondary" arrow className="mt-8">
                {card.cta}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
