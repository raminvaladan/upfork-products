"use client";

import { useState } from "react";
import { IdeaCard } from "@/components/marketly/sections/IdeaCard";
import { Empty } from "@/components/marketly/ui/Empty";
import { PillTabs } from "@/components/marketly/ui/PillTabs";
import { pages, sections } from "@/lib/marketly/data/copy";
import type { Idea } from "@/lib/marketly/data/types";
import { cn } from "@/lib/utils";

const PAGE = 6;

/** Tabs, asset-class chips and a three-column grid of idea cards that grows six at a time. */
export function IdeasGrid({ ideas }: { ideas: Idea[] }) {
  const copy = pages.ideas;
  const [tab, setTab] = useState(copy.tabs[0]);
  const [filter, setFilter] = useState(copy.filters[0]);
  const [shown, setShown] = useState(PAGE);

  const list = ideas
    .filter((i) => (tab === copy.tabs[0] ? i.editorsPick || i.kind !== "idea" : true))
    .filter((i) => filter === copy.filters[0] || matchesFilter(i, filter))
    .sort((a, b) => (tab === copy.tabs[1] ? b.boosts - a.boosts : tab === copy.tabs[2] ? b.publishedAt.localeCompare(a.publishedAt) : 0));

  return (
    <div className="page-gutter pb-24">
      <PillTabs tabs={copy.tabs} value={tab} onChange={(v) => { setTab(v); setShown(PAGE); }} className="mt-8" label="Views" />
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Asset class">
        {copy.filters.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => { setFilter(f); setShown(PAGE); }}
            className={cn("h-8 rounded-pill border px-3 text-meta transition-colors", filter === f ? "border-fg-primary bg-fg-primary text-page" : "border-border-hover text-fg-primary hover:bg-chip")}
          >
            {f}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <Empty className="mt-16" />
      ) : (
        <div className="mt-10 grid gap-x-12 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          {list.slice(0, shown).map((idea) => (
            <IdeaCard key={idea.id} idea={idea} ribbon badge meta />
          ))}
        </div>
      )}
      {shown < list.length && (
        <div className="mt-12 flex justify-center">
          <button type="button" onClick={() => setShown((s) => s + PAGE)} className="inline-flex h-10 items-center rounded-chip border border-border-hover px-5 text-meta font-medium transition-colors hover:bg-chip">
            {sections.loadMore}
          </button>
        </div>
      )}
    </div>
  );
}

function matchesFilter(idea: Idea, filter: string): boolean {
  const text = `${idea.title} ${idea.excerpt}`.toLowerCase();
  const words: Record<string, string[]> = {
    Stocks: ["stock", "nasdaq", "ipo", "aapl", "nvda", "tsla", "micron", "riot"],
    Crypto: ["bitcoin", "btc", "eth", "crypto", "usdt"],
    Forex: ["usd/", "eur", "jpy", "gbp", "aud", "cable", "yen"],
    Futures: ["gold", "crude", "oil", "futures", "wti", "es:"],
    Indices: ["s&p", "index", "nasdaq 100", "e-mini"],
  };
  return (words[filter] ?? []).some((w) => text.includes(w));
}
