"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { SectionHeading } from "@/components/aptwork/ui/SectionHeading";
import { faq } from "@/lib/aptwork/data/site";
import { cn } from "@/lib/aptwork/cn";
import { gsap, useGSAP } from "@/lib/aptwork/gsap";

/** Single-open accordion; the first answer starts open. The whole row is the toggle. */
export function Faq() {
  const sectionRef = useRef<HTMLElement>(null);
  const [openIndex, setOpenIndex] = useState(0);

  useGSAP(
    () => {
      const items = gsap.utils.toArray<HTMLElement>(".faq-item", sectionRef.current);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(items, { opacity: 1, y: 0 });
        return;
      }
      items.forEach((item) =>
        gsap.fromTo(
          item,
          { opacity: 0, y: 40 },
          { opacity: 1, y: 0, duration: 0.8, ease: "power2.out", scrollTrigger: { trigger: item, start: "top 88%", toggleActions: "play none none none" } },
        ),
      );
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} className="relative w-full px-[10vw] py-[8vw] text-white max-lg:px-[5vw] max-lg:py-[14vw]" aria-labelledby="faq-title">
      <SectionHeading id="faq-title" dim={faq.title.dim} bright={faq.title.bright} stacked={false} className="mb-[5vw] max-lg:mb-[10vw]" />
      <div className="mx-auto w-full">
        {faq.items.map((item, i) => (
          <FaqItem
            key={item.question}
            question={item.question}
            answer={item.answer}
            isOpen={openIndex === i}
            onToggle={() => setOpenIndex((cur) => (cur === i ? -1 : i))}
          />
        ))}
      </div>
    </section>
  );
}

function FaqItem({ question, answer, isOpen, onToggle }: { question: string; answer: string; isOpen: boolean; onToggle: () => void }) {
  const id = useId();
  const outerRef = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  // React sets the starting height once; GSAP owns it from then on
  const [initialOpen] = useState(isOpen);

  useLayoutEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    if (first.current) {
      first.current = false;
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.killTweensOf(el);
    if (isOpen) {
      gsap.set(el, { height: "auto", overflow: "hidden" });
      const h = el.scrollHeight;
      gsap.fromTo(el, { height: 0 }, { height: h, duration: reduced ? 0 : 0.5, ease: "power3.out", onComplete: () => gsap.set(el, { height: "auto", overflow: "visible" }) });
    } else {
      gsap.fromTo(el, { height: el.offsetHeight, overflow: "hidden" }, { height: 0, duration: reduced ? 0 : 0.5, ease: "power3.out" });
    }
  }, [isOpen]);

  return (
    <div className="faq-item js-reveal">
      <div
        role="button"
        tabIndex={0}
        aria-expanded={isOpen}
        aria-controls={`${id}-panel`}
        id={`${id}-button`}
        onClick={onToggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggle();
          }
        }}
        className="group cursor-pointer border-b border-white/10 py-8 max-md:py-5"
      >
        <div className="flex w-full items-center justify-between gap-6 max-md:gap-4">
          <span className="text-[1.55vw] leading-snug font-normal tracking-[-0.01em] max-lg:text-[2.7vw] max-md:text-[4.4vw]">{question}</span>
          <span className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/20 max-lg:size-11 max-md:size-9">
            <span className="absolute z-[2] h-[2px] w-4 rounded-full bg-white max-md:w-3" />
            <span className={cn("absolute z-[2] h-[2px] w-4 rounded-full bg-white transition-transform duration-300 ease-out max-md:w-3", isOpen ? "rotate-0" : "rotate-90")} />
            <span
              className={cn(
                "bg-fire absolute inset-0 origin-center rounded-full transition-transform duration-300 ease-in-out group-hover:scale-100",
                isOpen ? "scale-100" : "scale-0",
              )}
            />
          </span>
        </div>
        <div
          ref={outerRef}
          id={`${id}-panel`}
          role="region"
          aria-labelledby={`${id}-button`}
          style={initialOpen ? undefined : { height: 0, overflow: "hidden" }}
        >
          <div className="w-[80%] pt-4 pr-[3vw] max-lg:w-full max-lg:pr-0">
            <p className="text-lead leading-[1.6] font-light text-white/75">{answer}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
