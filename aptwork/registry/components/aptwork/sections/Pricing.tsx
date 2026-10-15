"use client";

import { Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useContactModal } from "@/components/aptwork/providers/ContactModalProvider";
import { Button } from "@/components/aptwork/ui/Button";
import { RollButton } from "@/components/aptwork/ui/RollButton";
import { SectionHeading } from "@/components/aptwork/ui/SectionHeading";
import { pricing } from "@/lib/aptwork/data/site";
import { cn } from "@/lib/aptwork/cn";
import { fadeUp, revealNow } from "@/lib/aptwork/anim";
import { gsap, useGSAP } from "@/lib/aptwork/gsap";

type Period = "monthly" | "yearly";
const FEATURED = pricing.plans.findIndex((p) => "badge" in p && p.badge);

/**
 * Three plans. The featured one starts filled with fire; hovering another plan moves the fire to it
 * (a soft circle that grows from the card's centre). Prices count to their new value when the
 * billing period changes.
 */
export function Pricing() {
  const sectionRef = useRef<HTMLElement>(null);
  const fills = useRef<(HTMLDivElement | null)[]>([]);
  const reveal = useRef(pricing.plans.map((_, i) => ({ value: i === FEATURED ? 100 : -40 })));
  const activeRef = useRef(FEATURED);
  const [active, setActive] = useState(FEATURED);
  const [period, setPeriod] = useState<Period>("monthly");
  const { openModal } = useContactModal();

  useGSAP(
    () => {
      fills.current.forEach((el, i) => el?.style.setProperty("--reveal", `${reveal.current[i].value}%`));
      const section = sectionRef.current!;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        revealNow(".price-toggle, .plan-card, .plan-enterprise", section);
        return;
      }
      gsap
        .timeline({ scrollTrigger: { trigger: section.querySelector(".plan-grid"), start: "top 82%" } })
        .add(fadeUp(".price-toggle", section))
        .add(fadeUp(".plan-card", section, { from: { y: 40 }, to: { stagger: 0.12, duration: 0.7 } }), "-=0.3")
        .add(fadeUp(".plan-enterprise", section), "-=0.3");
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
    <section ref={sectionRef} id="pricing" className="relative w-full px-4 py-[8vw] text-white md:px-8 max-lg:py-[14vw]" aria-labelledby="pricing-title">
      <SectionHeading id="pricing-title" dim={pricing.title.dim} bright={pricing.title.bright} description={pricing.subtitle} className="mb-[3.5vw] max-lg:mb-10" />

      <div className="price-toggle js-reveal mb-10 flex justify-center">
        <PeriodToggle value={period} onChange={setPeriod} />
      </div>

      <div className="mx-auto max-w-section">
        <div className="plan-grid grid grid-cols-1 gap-3 md:grid-cols-3" onMouseLeave={() => activate(FEATURED)}>
          {pricing.plans.map((plan, i) => {
            const on = active === i;
            const price = period === "monthly" ? plan.monthly : plan.yearly;
            const sales = plan.cta === pricing.enterprise.cta;
            return (
              <div
                key={plan.id}
                onMouseEnter={() => activate(i)}
                onFocusCapture={() => activate(i)}
                className="plan-card js-reveal card card--navy relative flex flex-col rounded-card p-7 lg:p-8"
              >
                <div ref={(el) => { fills.current[i] = el; }} className="bg-fire radial-fill absolute inset-0" aria-hidden />
                <div className="relative flex items-center justify-between gap-3">
                  <h3 className="text-xxl tracking-[-0.02em] text-white">{plan.name}</h3>
                  {"badge" in plan && plan.badge && (
                    <span className={cn("rounded-full px-2.5 py-1 font-code text-[10.5px] tracking-[0.1em] uppercase transition-colors duration-300", on ? "bg-white/20 text-white" : "bg-fire-500/15 text-fire-300")}>
                      {plan.badge}
                    </span>
                  )}
                </div>
                <p className={cn("relative mt-2 text-md transition-colors duration-300", on ? "text-white/85" : "text-fg-muted")}>{plan.blurb}</p>
                <div className="relative mt-8 flex items-end gap-2">
                  <span className="text-[56px] leading-[0.9] font-normal tracking-[-0.05em] text-white tabular-nums">
                    $<Counter value={price} />
                  </span>
                  <span className={cn("pb-1 text-md transition-colors duration-300", on ? "text-white/80" : "text-fg-muted")}>{pricing.perMonth}</span>
                </div>
                <p className={cn("relative mt-2 h-5 font-code text-[11px] tracking-[0.08em] uppercase transition-opacity duration-300", on ? "text-white/70" : "text-fg-muted", period === "yearly" ? "opacity-100" : "opacity-0")}>
                  {pricing.billedYearly}
                </p>
                <div className="relative mt-6">
                  {sales ? (
                    <RollButton
                      variant={on ? "light" : "glass"}
                      className="w-full"
                      onClick={(e) => {
                        e.preventDefault();
                        openModal();
                      }}
                    >
                      {plan.cta}
                    </RollButton>
                  ) : (
                    <RollButton href="#" variant={on ? "light" : "glass"} className="w-full">
                      {plan.cta}
                    </RollButton>
                  )}
                </div>
                <ul className="relative mt-8 flex flex-col gap-3 border-t border-white/15 pt-6">
                  {plan.features.map((f) => (
                    <li key={f} className={cn("flex gap-2.5 text-md transition-colors duration-300", on ? "text-white" : "text-fg-soft")}>
                      <Check size={20} className={cn("mt-0.5 shrink-0 transition-colors duration-300", on ? "text-white" : "text-fire-400")} />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <div className="plan-enterprise js-reveal card card--shine mt-3 flex flex-col gap-5 rounded-card p-7 md:flex-row md:items-center md:justify-between lg:px-10">
          <div>
            <h3 className="text-xxl tracking-[-0.02em] text-white">{pricing.enterprise.name}</h3>
            <p className="mt-1.5 max-w-xl text-md font-light text-fg-soft">{pricing.enterprise.text}</p>
          </div>
          <Button
            variant="secondary"
            arrow
            onClick={(e) => {
              e.preventDefault();
              openModal();
            }}
            className="shrink-0"
          >
            {pricing.enterprise.cta}
          </Button>
        </div>
        <p className="mt-6 text-center font-code text-[12px] tracking-[0.08em] text-fg-muted uppercase">{pricing.footnote}</p>
      </div>
    </section>
  );
}

function PeriodToggle({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  return (
    <div role="radiogroup" aria-label="Billing period" className="relative flex rounded-full border border-white/12 bg-white/[0.04] p-1">
      <span
        aria-hidden
        className={cn(
          "bg-fire absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full shadow-[0_6px_20px_-8px_#ff3b21] transition-transform duration-500 ease-[var(--ease-out-expo)]",
          value === "yearly" && "translate-x-full",
        )}
      />
      {pricing.periods.map((p) => (
        <button
          key={p.id}
          type="button"
          role="radio"
          aria-checked={value === p.id}
          onClick={() => onChange(p.id as Period)}
          className={cn("relative z-10 flex h-10 min-w-[150px] items-center justify-center gap-2 rounded-full px-5 text-[15px] transition-colors", value === p.id ? "text-white" : "text-white/65 hover:text-white")}
        >
          {p.label}
          {"note" in p && p.note && <span className="rounded-full bg-white/15 px-2 py-0.5 font-code text-[10px] tracking-wide uppercase">{p.note}</span>}
        </button>
      ))}
    </div>
  );
}

/** Counts to a new value instead of jumping to it. */
function Counter({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);
  // React keeps rendering the first value; the tween owns the text after that
  const [initial] = useState(value);
  useEffect(() => {
    const el = ref.current;
    if (!el || shown.current === value) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const proxy = { v: shown.current };
    shown.current = value;
    const tw = gsap.to(proxy, {
      v: value,
      duration: reduced ? 0 : 0.6,
      ease: "power2.out",
      onUpdate: () => {
        el.textContent = Math.round(proxy.v).toLocaleString("en-US");
      },
    });
    return () => {
      tw.kill();
    };
  }, [value]);
  return <span ref={ref}>{initial.toLocaleString("en-US")}</span>;
}
