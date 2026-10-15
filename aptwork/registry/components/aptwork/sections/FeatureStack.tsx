"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/aptwork/ui/Button";
import { CodeStepWindow } from "@/components/aptwork/workflow/CodeStepWindow";
import { WorkflowWindow } from "@/components/aptwork/workflow/WorkflowWindow";
import { stack, stackLabel } from "@/lib/aptwork/data/site";
import { syncFlow } from "@/lib/aptwork/data/workflows";
import { cn } from "@/lib/aptwork/cn";
import { gsap, useGSAP } from "@/lib/aptwork/gsap";

type Card = (typeof stack)[number];

/**
 * A pinned deck of two cards. The first tilts up into place as you arrive; scrolling on, it leans
 * back, sinks and dims while the second rises from below and settles in front, its copy following.
 * The product view on the card in front is the one that runs. Below 1024px the cards simply stack.
 */
export function FeatureStack() {
  const sectionRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      const section = sectionRef.current!;
      const q = gsap.utils.selector(section);
      const cards = q("[data-deck-card]");
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) {
        gsap.set(q("[data-reveal]"), { opacity: 1, y: 0 });
        return;
      }

      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        const [first, second] = cards;
        // arriving: the first card tilts up from the floor
        gsap.fromTo(
          first,
          { rotateX: -16, yPercent: 12, scale: 0.94 },
          { rotateX: 0, yPercent: 0, scale: 1, ease: "none", scrollTrigger: { trigger: section, start: "top bottom", end: "top top", scrub: 0.6 } },
        );
        gsap.fromTo(
          q("[data-deck-card]:first-child [data-reveal]"),
          { opacity: 0, y: 34 },
          { opacity: 1, y: 0, stagger: 0.08, duration: 0.7, ease: "power3.out", scrollTrigger: { trigger: section, start: "top 55%" } },
        );

        // the hand-over
        gsap.set(second, { yPercent: 118, rotateX: -26, scale: 1.03 });
        gsap.set(q("[data-deck-card]:nth-child(2) [data-reveal]"), { opacity: 0, y: 40 });
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.9,
            onUpdate: (self) => setActive(self.progress < 0.5 ? 0 : 1),
          },
        });
        tl.to({}, { duration: 0.14 })
          .to(first, { scale: 0.86, yPercent: -8, rotateX: 13, duration: 0.72, ease: "power2.inOut" }, 0.14)
          .to(q("[data-deck-card]:first-child [data-shade]"), { opacity: 0.62, duration: 0.72, ease: "power1.in" }, 0.14)
          .to(second, { yPercent: 0, rotateX: 0, scale: 1, duration: 0.72, ease: "power3.out" }, 0.14)
          .to(q("[data-deck-card]:first-child [data-reveal]"), { opacity: 0.35, duration: 0.4, ease: "power1.in" }, 0.2)
          .to(q("[data-deck-card]:nth-child(2) [data-reveal]"), { opacity: 1, y: 0, stagger: 0.035, duration: 0.3, ease: "power2.out" }, 0.3)
          .fromTo(q("[data-deck-bar]"), { scaleX: 0 }, { scaleX: 1, duration: 0.72, ease: "power2.inOut" }, 0.14)
          .to({}, { duration: 0.16 });

        // leaving: the deck eases back as the page moves on
        gsap.to(q("[data-deck]"), {
          scale: 0.95,
          opacity: 0.75,
          ease: "none",
          scrollTrigger: { trigger: section, start: "bottom bottom", end: "bottom 35%", scrub: 0.6 },
        });
      });

      mm.add("(max-width: 1023px)", () => {
        cards.forEach((card) => {
          gsap.fromTo(
            card,
            { rotateX: -10, y: 60, opacity: 0.2, transformPerspective: 1200 },
            { rotateX: 0, y: 0, opacity: 1, ease: "power2.out", scrollTrigger: { trigger: card, start: "top 95%", end: "top 55%", scrub: 0.6 } },
          );
          gsap.fromTo(
            card.querySelectorAll("[data-reveal]"),
            { opacity: 0, y: 26 },
            { opacity: 1, y: 0, stagger: 0.07, duration: 0.6, ease: "power3.out", scrollTrigger: { trigger: card, start: "top 70%" } },
          );
        });
      });
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} className="relative w-full lg:h-[300vh] motion-reduce:lg:h-auto" aria-label={stackLabel}>
      <div className="lg:sticky lg:top-0 lg:flex lg:h-[100svh] lg:items-center lg:justify-center lg:[perspective:1800px] motion-reduce:lg:static motion-reduce:lg:block motion-reduce:lg:h-auto">
        <div
          data-deck
          className="relative mx-auto flex w-full max-w-wide flex-col gap-6 px-4 py-[10vw] md:px-8 lg:block lg:h-[min(660px,80svh)] lg:px-0 lg:py-0 lg:[transform-style:preserve-3d] motion-reduce:lg:flex motion-reduce:lg:h-auto motion-reduce:lg:gap-10 motion-reduce:lg:py-[6vw]"
        >
          {stack.map((card, i) => (
            <DeckCard key={card.id} card={card} index={i} active={active === i} />
          ))}
        </div>

        <div className="absolute bottom-[3.2svh] left-1/2 hidden -translate-x-1/2 items-center gap-3 font-code text-[11px] tracking-[0.2em] text-white/50 lg:flex motion-reduce:lg:hidden" aria-hidden>
          <span className={cn("transition-colors duration-300", active === 0 && "text-white")}>01</span>
          <span className="relative h-px w-28 overflow-hidden bg-white/15">
            <span data-deck-bar className="bg-fire absolute inset-0 origin-left scale-x-0" />
          </span>
          <span className={cn("transition-colors duration-300", active === 1 && "text-white")}>02</span>
        </div>
      </div>
    </section>
  );
}

function DeckCard({ card, index, active }: { card: Card; index: number; active: boolean }) {
  const fire = card.variant === "fire";
  return (
    <article
      data-deck-card
      style={{ zIndex: index + 1 }}
      className={cn(
        "relative flex flex-col overflow-hidden rounded-[1.75rem] will-change-transform lg:absolute lg:inset-0 lg:flex-row lg:items-stretch motion-reduce:lg:relative motion-reduce:lg:inset-auto motion-reduce:lg:h-[600px]",
        "shadow-[inset_0_1px_0_0_#ff8e5d4d,0_0_0_1px_#ffffff17,0_70px_140px_-50px_#000000e6]",
        fire ? "bg-navy-700" : "bg-night",
        "origin-[50%_100%]",
      )}
    >
      {/* backgrounds */}
      {fire ? (
        <>
          <img src="/images/glow-red.svg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full lg:w-[85%]" />
          <div className="pointer-events-none absolute top-0 left-0 aspect-[3.9] w-full -translate-y-[60%]" aria-hidden>
            <img src="/images/stars-wide-bar.svg" width={1439} height={366} alt="" className="absolute inset-0 size-full object-cover" />
          </div>
        </>
      ) : (
        <>
          <div
            className="pointer-events-none absolute inset-0"
            aria-hidden
            style={{
              background:
                "radial-gradient(70% 90% at 92% 8%, rgba(107,33,239,0.26), rgba(107,33,239,0) 70%), radial-gradient(60% 70% at 0% 100%, rgba(242,107,13,0.16), rgba(242,107,13,0) 70%)",
            }}
          />
          <div className="pointer-events-none absolute top-0 left-0 aspect-[3.9] w-full -translate-y-[55%] opacity-60" aria-hidden>
            <img src="/images/stars-wide-bar.svg" width={1439} height={366} alt="" className="absolute inset-0 size-full object-cover" />
          </div>
        </>
      )}

      {/* copy */}
      <div className="relative z-10 flex flex-col justify-center p-7 md:p-10 lg:w-[44%] lg:py-12 lg:pr-6 lg:pl-14 xl:pl-16">
        <div className="rich text-md text-fg-soft">
          <p data-reveal className="mb-4 font-code text-[11px] tracking-[0.2em] text-white/50">
            {String(index + 1).padStart(2, "0")} — {card.id === "code" ? "BUILD" : "DEBUG"}
          </p>
          <h2 data-reveal className="mb-5 text-[clamp(2rem,3vw,3.15rem)] leading-[1.02] font-normal tracking-[-0.035em] text-white">
            {card.title}
          </h2>
          <p data-reveal className="text-ap-lg font-light">
            {card.lead}
          </p>
          <ul className={cn("check-list", card.list === "code" ? "check-list--code" : "check-list--tick check-list--grid")}>
            {card.items.map((it) => (
              <li key={it.strong} data-reveal>
                <strong>{it.strong}</strong>
                {it.rest}
              </li>
            ))}
          </ul>
          {"cta" in card && card.cta && (
            <div data-reveal className="mt-8">
              <Button href="#" variant="secondary" arrow>
                {card.cta}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* live product view */}
      <div className="relative z-10 flex items-center px-4 pb-4 md:px-8 md:pb-8 lg:w-[56%] lg:py-10 lg:pr-10 lg:pl-0">
        <div className="h-[380px] w-full md:h-[440px] lg:h-full">
          {card.media === "code" ? (
            <CodeStepWindow active={active} className="shadow-[0_40px_80px_-30px_#000]" />
          ) : (
            <WorkflowWindow flow={syncFlow} active={active} className="shadow-[0_40px_80px_-30px_#000]" />
          )}
        </div>
      </div>

      {/* dims the card when another one covers it */}
      <span data-shade className="pointer-events-none absolute inset-0 z-20 bg-black opacity-0" aria-hidden />
    </article>
  );
}
