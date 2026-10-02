"use client";

import { Check } from "lucide-react";
import Image from "next/image";
import { useRef } from "react";
import { Button } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ai } from "@/data/site";
import { cn } from "@/lib/cn";
import { fadeUp, revealNow } from "@/lib/anim";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

/**
 * Three cards on a 12-column bento: an agent console whose status pills pop in on hover, the
 * self-hosting stack, and a chat that shows people steering the AI. The grid eases back to 90% as
 * it leaves the screen.
 */
export function AiGrid() {
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const pillsTl = useRef<gsap.core.Timeline | null>(null);

  useGSAP(
    () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const section = sectionRef.current!;
      if (reduced) {
        revealNow(".chat-msg, .ai-card", section);
        gsap.set(".agent-pill", { opacity: 1, scale: 1 });
        return;
      }

      gsap.fromTo(
        ".ai-card",
        { opacity: 0, y: 40 },
        { opacity: 1, y: 0, stagger: 0.12, duration: 0.8, ease: "power2.out", scrollTrigger: { trigger: gridRef.current, start: "top 82%" } },
      );

      const chat = section.querySelector(".chat-box");
      gsap
        .timeline({ delay: 0.3, scrollTrigger: { trigger: chat, start: "top 85%" } })
        .add(fadeUp(".chat-msg", section, { from: { y: 15 }, to: { stagger: 0.35 } }));

      // the status pills: pop in with an overshoot, flash, and replay on hover
      const tl = gsap.timeline({ paused: true });
      tl.addLabel("start")
        .fromTo(".agent-pill", { opacity: 0, scale: 0.9 }, { opacity: 0.6, scale: 1.12, stagger: 0.22, duration: 0.9, ease: "back.inOut(2)" })
        .addLabel("in")
        .to(".agent-pill", { opacity: 1, scale: 1, duration: 0.3, stagger: 0.05 })
        .addLabel("done");
      pillsTl.current = tl;
      ScrollTrigger.create({ trigger: section.querySelector(".agent-card"), start: "top 70%", once: true, onEnter: () => tl.play("start") });

      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        gsap.to(gridRef.current, {
          scale: 0.9,
          ease: "none",
          scrollTrigger: { trigger: gridRef.current, start: "top 15%", end: "bottom 0%", scrub: true },
        });
      });
    },
    { scope: sectionRef },
  );

  const replay = () => {
    const tl = pillsTl.current;
    if (!tl || window.innerWidth < 1024) return;
    const label = tl.currentLabel();
    tl.pause();
    if (label === "in") tl.tweenTo("done");
    else {
      tl.seek("start");
      tl.tweenTo("done");
    }
  };

  const top = ai.agents.pills.slice(0, 3);
  const bottom = ai.agents.pills.slice(3, 6);

  return (
    <section ref={sectionRef} id="ai" className="relative w-full overflow-hidden px-4 py-[8vw] text-white md:px-8 lg:overflow-visible" aria-labelledby="ai-title">
      <SectionHeading id="ai-title" dim={ai.title.dim} bright={ai.title.bright} description={ai.description} className="mb-[4.5vw] max-md:mb-12" />

      <div className="relative mx-auto max-w-section">
        <div className="pointer-events-none absolute bottom-[14%] left-[41%] -z-[1] hidden aspect-[1.5] w-full max-w-[1200px] -translate-x-1/2 translate-y-1/2 lg:block" aria-hidden>
          <img src="/images/stars-bg.svg" width={813} height={658} alt="" className="absolute bottom-0 left-[-2%] h-auto w-full opacity-30" />
        </div>

        <div ref={gridRef} className="relative grid grid-cols-1 gap-4 md:grid-cols-12 lg:gap-2">
          {/* A: agents */}
          <div className="ai-card js-reveal col-span-12 lg:col-span-8">
            <div className="agent-card card card--navy h-full rounded-card" onMouseEnter={replay}>
              <div className="grid h-full grid-cols-1 gap-4 px-8 py-10 md:grid-cols-2 md:gap-0 md:p-0">
                <header className="order-last flex flex-col justify-center gap-2.5 md:order-first md:px-10 lg:pr-0">
                  <h3 className="text-xxl leading-[1.2] tracking-[-0.02em] text-white lg:max-w-[260px]">{ai.agents.title}</h3>
                  <p className="text-md leading-relaxed font-light text-fg-soft">{ai.agents.text}</p>
                  <Button href="#" variant="secondary" arrow className="mt-3 w-fit">
                    {ai.agents.cta}
                  </Button>
                </header>
                <div className="relative">
                  <Image src="/images/ai/agents.png" width={744} height={736} alt="" sizes="(max-width: 767px) 90vw, 372px" className="h-[240px] w-full object-cover object-center md:h-[368px] md:object-contain" />
                  <div className="absolute inset-0 z-10 hidden flex-col justify-between py-7 lg:flex">
                    <div className="flex flex-col items-center gap-1">
                      {top.map((p, i) => (
                        <Pill key={p} glyph="/icons/step-1.svg" className="-mt-1" style={{ zIndex: 10 - i }}>
                          {p}
                        </Pill>
                      ))}
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      {bottom.map((p, i) => (
                        <Pill key={p} glyph="/icons/step-2.svg" className="-mb-1" style={{ zIndex: 10 - i }}>
                          {p}
                        </Pill>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* B: hosting */}
          <div className="ai-card js-reveal col-span-12 lg:col-span-8 lg:row-start-2">
            <div className="card card--glass h-full rounded-card">
              <div className="grid h-full grid-cols-1 gap-4 px-8 py-10 md:grid-cols-2 md:p-0">
                <div className="flex flex-col items-center">
                  <div className="relative inline-block">
                    <Image
                      src="/images/ai/local-ai.png"
                      width={200}
                      height={220}
                      sizes="100px"
                      alt={ai.hosting.chip}
                      className="absolute top-[40%] left-[62%] z-10 h-auto w-[31%] transition-transform duration-500 ease-[var(--ease-spring)] hover:scale-110"
                    />
                    <Image src="/images/ai/self-host.png" width={600} height={736} alt="" sizes="300px" className="h-[290px] w-auto md:h-[368px]" />
                  </div>
                </div>
                <div className="flex flex-col justify-center gap-5 md:gap-6 md:px-8">
                  <header className="flex flex-col gap-2.5">
                    <h3 className="text-xxl leading-[1.2] tracking-[-0.02em] text-white">{ai.hosting.title}</h3>
                    <p className="text-md leading-relaxed font-light text-fg-soft">{ai.hosting.text}</p>
                  </header>
                  <ul className="flex flex-col gap-y-3">
                    {ai.hosting.checks.map((c) => (
                      <li key={c} className="flex gap-x-2.5 text-md text-fg-soft">
                        <Check size={22} className="shrink-0 text-fire-400" />
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* C: steering */}
          <div className="ai-card js-reveal col-span-12 lg:col-span-4 lg:row-span-2 lg:row-start-1">
            <div className="card card--navy flex h-full flex-col rounded-card px-8 py-10 md:px-10 lg:pt-12">
              <header className="mb-10 flex flex-col gap-2.5">
                <h3 className="text-xxl leading-[1.2] tracking-[-0.02em] text-white">{ai.steer.title}</h3>
                <p className="text-md leading-relaxed font-light text-fg-soft">{ai.steer.text}</p>
              </header>
              <div className="chat-box mt-auto flex flex-col gap-3.5 pb-2">
                {ai.steer.chat.map((m, i) => (
                  <div
                    key={i}
                    className={cn(
                      "chat-msg js-reveal max-w-[78%] rounded-xl border border-white/10 px-3.5 py-2.5 text-sm leading-normal shadow-[inset_0_4px_12px_0_rgba(255,255,255,0.05),0_4px_16px_-8px_rgba(0,0,0,0.23)]",
                      m.from === "you" ? "self-start bg-navy-700/60 text-fg-soft" : "self-end bg-gradient-to-br from-fire-500/25 to-fire-700/15 text-white",
                    )}
                  >
                    {m.text}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Pill({ children, glyph, className, style }: { children: string; glyph: string; className?: string; style?: React.CSSProperties }) {
  return (
    <span
      style={style}
      className={cn(
        "agent-pill flex cursor-default items-center gap-[5px] rounded-[40px] border border-transparent bg-navy-700/60 py-[2px] pr-[9px] pl-[6px] text-[12px] leading-[1.7] text-white opacity-0 shadow-[0_0_0_1px_rgba(0,0,0,0.44)] backdrop-blur-md transition-[color,border] duration-150 hover:border-white/10",
        className,
      )}
    >
      <img src={glyph} alt="" className="size-[17px] opacity-50" />
      {children}
    </span>
  );
}
