"use client";

import { useState } from "react";
import { Empty } from "@/components/marketly/ui/Empty";
import { PillTabs } from "@/components/marketly/ui/PillTabs";
import { SectionHeading } from "@/components/marketly/ui/SectionHeading";
import { SeeAllLink } from "@/components/marketly/ui/SeeAllLink";
import { SkeletonRow } from "@/components/marketly/ui/Skeleton";
import { SymbolRow } from "@/components/marketly/ui/SymbolRow";
import type { Symbol } from "@/lib/marketly/data/types";

type Props = {
  title: string;
  href: string;
  tabs: string[];
  lists: { regular: Symbol[]; preMarket: Symbol[] };
  seeAll: string;
  loading?: boolean;
};

/** "Stock gainers ›" / "Stock losers ›": session tabs over a list of quotes with price and change. */
export function GainersLosers({ title, href, tabs, lists, seeAll, loading = false }: Props) {
  const [tab, setTab] = useState(tabs[0]);
  const rows = tab === tabs[0] ? lists.regular : lists.preMarket;
  return (
    <div className="min-w-0">
      <SectionHeading as="h3" href={href}>
        {title}
      </SectionHeading>
      <PillTabs tabs={tabs} value={tab} onChange={setTab} className="mt-6" label={title} />
      <div className="mt-4">
        {loading ? Array.from({ length: 5 }, (_, i) => <SkeletonRow key={i} quote />) : rows.length ? rows.map((s) => <SymbolRow key={s.ticker} symbol={s} quote="columns" />) : <Empty />}
      </div>
      <SeeAllLink href={href} className="mt-4">
        {seeAll}
      </SeeAllLink>
    </div>
  );
}
