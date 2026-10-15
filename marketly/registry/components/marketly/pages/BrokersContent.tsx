"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Stars } from "@/components/marketly/layout/MegaMenu";
import { BrokerCard } from "@/components/marketly/sections/BrokerCard";
import { SymbolLogo } from "@/components/marketly/ui/SymbolLogo";
import { pages, sections } from "@/lib/marketly/data/copy";
import type { Broker } from "@/lib/marketly/data/types";
import { cn } from "@/lib/utils";

/** Category chips, the broker card grid and the comparison table. */
export function BrokersContent({ brokers }: { brokers: Broker[] }) {
  const copy = pages.brokers;
  const [filter, setFilter] = useState(copy.filters[0]);
  const list = brokers.filter((b) => filter === copy.filters[0] || b.category === filter || b.markets?.includes(filter));

  return (
    <div className="page-gutter pb-24">
      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Markets">
        {copy.filters.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={cn("h-8 rounded-pill border px-3 text-meta transition-colors", filter === f ? "border-fg-primary bg-fg-primary text-page" : "border-border-hover text-fg-primary hover:bg-chip")}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
        {list.map((broker) => (
          <BrokerCard key={broker.id} broker={broker} />
        ))}
      </div>

      <h2 className="mt-20 text-h2">{copy.compare}</h2>
      <div className="mt-6 overflow-x-auto rounded-card border border-border-subtle">
        <table className="w-full min-w-[760px] border-collapse text-meta">
          <thead>
            <tr className="border-b border-border-subtle text-label uppercase text-fg-secondary">
              {copy.columns.map((c, i) => (
                <th key={i} scope="col" className="px-4 py-3 text-start font-medium">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((b) => (
              <tr key={b.id} className="border-b border-border-divider last:border-b-0 odd:bg-row-hover">
                <td className="px-4 py-3">
                  <span className="flex items-center gap-3">
                    <SymbolLogo logo={b.logo} name={b.name} size={28} />
                    <span className="font-medium">{b.name}</span>
                    {b.badge && <span className="inline-flex h-[18px] items-center rounded-badge bg-black px-1.5 text-chip font-semibold uppercase text-white">{b.badge}</span>}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-2 tnum">
                    <Stars rating={b.rating} className="text-warn" />
                    {b.rating.toFixed(1)}
                  </span>
                </td>
                <td className="px-4 py-3 text-fg-secondary">{b.markets?.join(", ")}</td>
                <td className="px-4 py-3 tnum">{b.minDeposit}</td>
                <td className="px-4 py-3 text-end">
                  <a href={b.href ?? "#"} className="inline-flex h-8 items-center gap-1 rounded-chip border border-black bg-black px-3 text-legal font-medium text-white no-underline transition-colors hover:bg-cold-gray-850">
                    {sections.brokers.open}
                    <ArrowUpRight aria-hidden className="size-3.5" strokeWidth={2.25} />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
