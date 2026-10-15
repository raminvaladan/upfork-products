"use client";

import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/marketly/ui/accordion";
import { PillTabs } from "@/components/marketly/ui/PillTabs";
import { SlashButton } from "@/components/marketly/ui/SlashButton";
import { pages } from "@/lib/marketly/data/copy";
import type { Plan } from "@/lib/marketly/data/types";
import { cn } from "@/lib/utils";

type Props = { plans: Plan[]; comparison: { feature: string; values: string[] }[]; faq: { q: string; a: string }[] };

/** Billing toggle, four plan cards, the comparison table and the FAQ. */
export function PricingContent({ plans, comparison, faq }: Props) {
  const copy = pages.pricing;
  const [billing, setBilling] = useState(copy.billing[0]);
  const yearly = billing !== copy.billing[0];

  return (
    <div className="page-gutter pb-24">
      <div className="mt-8 flex justify-center">
        <PillTabs tabs={copy.billing} value={billing} onChange={setBilling} label="Billing period" />
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((plan) => {
          const price = yearly ? plan.yearly : plan.monthly;
          return (
            <article
              key={plan.id}
              className={cn("relative flex flex-col rounded-card border bg-elevated p-6", plan.highlighted ? "border-2 border-link" : "border-border-subtle")}
            >
              {plan.highlighted && (
                <span className="absolute -top-3 start-6 inline-flex h-6 items-center rounded-badge bg-link px-2 text-chip font-semibold uppercase text-white">{copy.mostPopular}</span>
              )}
              <h2 className="text-card-h">{plan.name}</h2>
              <p className="mt-1 text-meta text-fg-secondary">{plan.tagline}</p>
              <p className="mt-6 flex items-baseline gap-1 tnum">
                <span className="text-price">${price.toFixed(2)}</span>
                <span className="text-meta text-fg-secondary">{copy.perMonth}</span>
              </p>
              <p className="min-h-[18px] text-legal text-fg-muted">{yearly ? copy.billedYearly : " "}</p>
              <ul className="mt-6 flex flex-col gap-2.5">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-meta">
                    <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-up" strokeWidth={2.5} />
                    {f}
                  </li>
                ))}
              </ul>
              <div className="mt-8 pt-2">
                {plan.highlighted ? (
                  <SlashButton size="sm" variant="gradient" href="/signin" className="w-full justify-center">
                    {copy.choose}
                  </SlashButton>
                ) : (
                  <Link href="/signin" className="inline-flex h-10 w-full items-center justify-center rounded-chip border border-border-hover text-meta font-medium text-fg-primary no-underline transition-colors hover:bg-chip">
                    {copy.choose}
                  </Link>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <h2 className="mt-20 text-h2">{copy.compare}</h2>
      <div className="mt-6 overflow-x-auto rounded-card border border-border-subtle">
        <table className="w-full min-w-[720px] border-collapse text-meta">
          <thead>
            <tr className="border-b border-border-subtle">
              <th scope="col" className="sticky start-0 bg-elevated px-4 py-3 text-start text-label uppercase text-fg-secondary">Feature</th>
              {plans.map((p) => (
                <th key={p.id} scope="col" className="px-4 py-3 text-start text-body font-semibold">{p.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {comparison.map((row) => (
              <tr key={row.feature} className="border-b border-border-divider last:border-b-0 odd:bg-row-hover">
                <th scope="row" className="sticky start-0 bg-inherit px-4 py-3 text-start font-normal">{row.feature}</th>
                {row.values.map((v, i) => (
                  <td key={i} className="px-4 py-3 tnum">
                    {v === "✓" ? <Check aria-label="Included" className="size-4 text-up" strokeWidth={2.5} /> : v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-20 text-h2">{copy.faq}</h2>
      <Accordion className="mt-6 max-w-[800px]">
        {faq.map((item) => (
          <AccordionItem key={item.q} value={item.q} className="border-border-divider">
            <AccordionTrigger className="py-4 text-body font-medium hover:no-underline">{item.q}</AccordionTrigger>
            <AccordionContent className="pb-4 text-body text-fg-secondary">{item.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
