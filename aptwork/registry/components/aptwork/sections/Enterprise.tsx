"use client";

import { ShieldCheck } from "lucide-react";
import Image from "next/image";
import { useRef } from "react";
import { useContactModal } from "@/components/aptwork/providers/ContactModalProvider";
import { Button } from "@/components/aptwork/ui/Button";
import { TextReveal } from "@/components/aptwork/ui/TextReveal";
import { enterprise } from "@/lib/aptwork/data/site";
import { fadeUp, revealNow } from "@/lib/aptwork/anim";
import { gsap, useGSAP } from "@/lib/aptwork/gsap";

/**
 * Enterprise panel: copy, two buttons and four capability rows on the left; a row of server racks rises
 * in on the right over a soft light, with a quote card below it.
 */
export function Enterprise() {
  const sectionRef = useRef<HTMLElement>(null);
  const { openModal } = useContactModal();

  useGSAP(
    () => {
      const section = sectionRef.current!;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        revealNow(".ent-badge, .ent-cta, .ent-feature, .ent-quote", section);
        gsap.set(".ent-rack", { opacity: 1 });
        return;
      }
      gsap
        .timeline({ scrollTrigger: { trigger: section, start: "top 75%" } })
        .add(fadeUp(".ent-badge, .ent-cta", section))
        .add(fadeUp(".ent-feature", section, { to: { stagger: 0.1 } }), "-=0.2")
        .fromTo(".ent-rack", { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 1.2, ease: "power2.out" }, "-=0.8")
        .add(fadeUp(".ent-quote", section), "-=0.4");
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} id="enterprise" className="relative z-[2] w-full overflow-hidden px-4 py-[8vw] text-white md:px-8" aria-labelledby="enterprise-title">
      <div className="relative mx-auto max-w-section lg:grid lg:grid-cols-2 lg:gap-x-16 xl:grid-cols-[600px_auto] xl:gap-x-28">
        {/* the server racks, with a soft light behind them so the black cabinets read against the page */}
        <div className="ent-rack pointer-events-none absolute top-[3%] right-0 hidden w-[48%] opacity-0 lg:block xl:right-[-12%] xl:w-[57%]" aria-hidden>
          <div
            className="absolute inset-[-18%_-10%_-14%_-10%]"
            style={{
              background:
                "radial-gradient(closest-side, rgba(255, 102, 36, 0.20), rgba(107, 33, 239, 0.10) 52%, rgba(0, 0, 0, 0) 100%)",
            }}
          />
          <Image src="/images/enterprise-racks.webp" width={1609} height={1178} unoptimized alt="" className="relative h-auto w-full" />
        </div>
        <div>
          <header className="mb-8 flex flex-col items-start gap-y-5">
            <span className="ent-badge js-reveal flex h-8 items-center gap-1 rounded-full border border-white/10 bg-white/10 py-1 pr-3 pl-1.5 text-md text-white/90">
              <span className="flex size-6 items-center justify-center">
                <ShieldCheck size={16} className="text-fire-300" />
              </span>
              {enterprise.badge}
            </span>
            <TextReveal stagger={0.014}>
              <h2 id="enterprise-title" className="text-heading font-normal">
                <span className="tone-dim">{enterprise.title.dim}</span> <span className="text-white">{enterprise.title.bright}</span>
              </h2>
            </TextReveal>
            <TextReveal by="lines" className="lg:max-w-[440px]">
              <p className="text-ap-lg leading-relaxed font-light text-fg-soft">{enterprise.description}</p>
            </TextReveal>
          </header>
          <div className="ent-cta js-reveal mb-12 flex flex-col gap-3 md:flex-row lg:mb-14">
            <Button href="#" variant="secondary" arrow>
              {enterprise.primary}
            </Button>
            <Button
              variant="tertiary"
              onClick={(e) => {
                e.preventDefault();
                openModal();
              }}
            >
              {enterprise.secondary}
            </Button>
          </div>
          <ul className="flex flex-col lg:max-w-[540px]">
            {enterprise.features.map((f) => (
              <li key={f.title} className="ent-feature js-reveal flex flex-col gap-y-2 border-t border-white/10 py-6 md:flex-row md:gap-x-6 xl:gap-x-8">
                <h3 className="w-full text-md font-medium text-white md:w-4/12 md:shrink-0">{f.title}</h3>
                <p className="w-full text-md leading-relaxed font-light text-fg-soft md:w-8/12">{f.text}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="hidden lg:flex lg:flex-col lg:items-end">
          <figure className="ent-quote js-reveal mt-auto max-w-[400px] xl:-mb-16">
            <div className="card card--shine rounded-card p-8">
              <blockquote className="text-ap-xl leading-[1.3] font-light text-white lg:text-xxl">“{enterprise.quote}”</blockquote>
              <figcaption className="mt-6 font-code text-[11px] tracking-[0.12em] text-white/45 uppercase">{enterprise.quoteBy}</figcaption>
            </div>
          </figure>
        </div>
      </div>
    </section>
  );
}
