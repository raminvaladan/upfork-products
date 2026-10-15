"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/marketly/ui/dialog";
import { PillTabs } from "@/components/marketly/ui/PillTabs";
import { SymbolLogo } from "@/components/marketly/ui/SymbolLogo";
import { Empty } from "@/components/marketly/ui/Empty";
import { header } from "@/lib/marketly/data/copy";
import type { Symbol } from "@/lib/marketly/data/types";

export type SearchData = { tabs: string[]; recent: Symbol[]; trending: Symbol[] };

type Props = { open: boolean; onOpenChange: (open: boolean) => void; data: SearchData };

/** The symbol search: ⌘/Ctrl+K opens it; a dark input, asset-class tabs, recent and trending symbols. */
export function SearchDialog({ open, onOpenChange, data }: Props) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState(data.tabs[0]);

  const q = query.trim().toLowerCase();
  const filter = (list: Symbol[]) => (q ? list.filter((s) => s.ticker.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)) : list);
  const recent = useMemo(() => filter(data.recent), [q, data.recent]); // eslint-disable-line react-hooks/exhaustive-deps
  const trending = useMemo(() => filter(data.trending), [q, data.trending]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="top-[12vh] w-[720px] max-w-[calc(100vw-32px)] translate-y-0 gap-0 overflow-hidden rounded-card bg-elevated p-0 text-fg-primary ring-0 shadow-dropdown sm:max-w-[720px]">
        <DialogTitle className="sr-only">{header.searchShort}</DialogTitle>
        <div className="p-4 pb-3">
          <label className="flex h-12 items-center gap-3 rounded-search bg-search-dark px-4 text-white">
            <Search aria-hidden className="size-5 shrink-0 text-search-fg-dark" strokeWidth={2} />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={header.searchShort}
              aria-label={header.searchShort}
              className="h-full w-full bg-transparent text-body text-white placeholder:text-search-fg-dark outline-none"
            />
            <kbd className="hidden rounded-badge border border-cold-gray-700 px-1.5 text-legal text-search-fg-dark sm:inline">Esc</kbd>
          </label>
          <PillTabs tabs={data.tabs} value={tab} onChange={setTab} size="sm" className="mt-3" label="Asset classes" />
        </div>
        <div className="max-h-[52vh] overflow-y-auto border-t border-border-divider px-2 pb-2">
          <SymbolList title="Recent" items={recent} onPick={() => onOpenChange(false)} />
          <SymbolList title="Trending" items={trending} onPick={() => onOpenChange(false)} />
          {recent.length + trending.length === 0 && <Empty />}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SymbolList({ title, items, onPick }: { title: string; items: Symbol[]; onPick: () => void }) {
  if (!items.length) return null;
  return (
    <section aria-label={title}>
      <h3 className="px-3 pt-4 pb-1 text-label uppercase text-fg-secondary">{title}</h3>
      <ul>
        {items.map((s) => (
          <li key={`${title}-${s.ticker}`}>
            <Link href="/markets" onClick={onPick} className="flex h-11 items-center gap-3 rounded-chip px-3 text-fg-primary no-underline transition-colors hover:bg-chip">
              <SymbolLogo logo={s.logo} name={s.name} size={28} />
              <span className="w-24 shrink-0 text-meta font-semibold">{s.ticker}</span>
              <span className="min-w-0 flex-1 truncate text-meta text-fg-secondary">{s.name}</span>
              <span className="shrink-0 text-legal uppercase text-fg-muted">{s.exchange}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
