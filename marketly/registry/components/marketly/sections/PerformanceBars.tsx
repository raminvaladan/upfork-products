"use client";

import { useState } from "react";
import { Change } from "@/components/marketly/ui/Change";
import { PillTabs } from "@/components/marketly/ui/PillTabs";
import { CenteredBar } from "@/components/marketly/ui/ProgressBar";
import { SectionHeading } from "@/components/marketly/ui/SectionHeading";
import { SeeAllLink } from "@/components/marketly/ui/SeeAllLink";
import { Skeleton } from "@/components/marketly/ui/Skeleton";
import { SymbolLogo } from "@/components/marketly/ui/SymbolLogo";
import { TickerChip } from "@/components/marketly/ui/TickerChip";
import { sections } from "@/lib/marketly/data/copy";
import type { PerfRow } from "@/lib/marketly/data/types";

/** "Forex performance ›": one centered-zero bar per pair, period tabs underneath. */
export function PerformanceBars({ rows, href, loading = false }: { rows: PerfRow[]; href: string; loading?: boolean }) {
  const periods = sections.forexPerformance.periods;
  const [period, setPeriod] = useState(periods[0]);
  const values = rows.map((r) => r.byPeriod[period] ?? 0);
  const max = Math.max(...values.map(Math.abs), 0.0001);
  return (
    <div>
      <SectionHeading as="h3" href={href}>
        {sections.forexPerformance.title}
      </SectionHeading>
      <ul className="mt-8 flex flex-col gap-4">
        {rows.map((row, i) => (
          <li key={row.symbol.ticker} className="flex items-center gap-3 lg:gap-4">
            <SymbolLogo logo={row.symbol.logo} name={row.symbol.name} size={28} />
            <TickerChip className="w-[72px] justify-center">{row.symbol.ticker}</TickerChip>
            {loading ? <Skeleton className="h-3 flex-1" radius="full" /> : <CenteredBar value={values[i]} max={max} className="flex-1" />}
            <span className="w-16 text-end text-body">{loading ? <Skeleton className="ms-auto h-4 w-12" /> : <Change value={values[i]} />}</span>
          </li>
        ))}
      </ul>
      <PillTabs tabs={periods} value={period} onChange={setPeriod} className="mt-8" label="Period" />
      <SeeAllLink href={href} className="mt-6">
        {sections.forexPerformance.seeAll}
      </SeeAllLink>
    </div>
  );
}
