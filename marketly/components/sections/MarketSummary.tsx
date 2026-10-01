import { Card } from "@/components/ui/Card";
import { Change } from "@/components/ui/Change";
import { MiniBars, StackedBar } from "@/components/ui/ProgressBar";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SeeAllLink } from "@/components/ui/SeeAllLink";
import { Skeleton, SkeletonRow } from "@/components/ui/Skeleton";
import { Sparkline } from "@/components/ui/Sparkline";
import { SymbolLogo } from "@/components/ui/SymbolLogo";
import { DelayedMark, SymbolRow } from "@/components/ui/SymbolRow";
import { TickerChip } from "@/components/ui/TickerChip";
import { sections } from "@/data/copy";
import type { MarketSummaryData, Symbol } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatPrice, signClass } from "@/lib/format";

const dotClass = { bitcoin: "bg-dot-bitcoin", ethereum: "bg-dot-ethereum", others: "bg-dot-others" } as const;

/* The mock's month of closes ends on the site's "today"; one label per point for the chart's tooltip. */
function monthLabels(count: number, end = new Date("2026-10-01T17:01:00Z")): string[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(end);
    d.setUTCDate(end.getUTCDate() - (count - 1 - i));
    return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "2-digit", timeZone: "UTC" }).replace(/ (\d\d)$/, " '$1");
  });
}

/** The first block in the sheet: the index chart, major indices, three movers and three themed cards. */
export function MarketSummary({ data, loading = false }: { data: MarketSummaryData; loading?: boolean }) {
  const { hero, majorIndices, trio, dominance, crypto, commodities, inflation } = data;
  const majorRows = loading ? Array.from({ length: 6 }, (_, i) => <SkeletonRow key={i} quote />) : majorIndices.map((s) => <SymbolRow key={s.ticker} symbol={s} quote="stacked" />);
  const heroTone = (hero.changePct ?? 0) >= 0 ? "up" : "down";

  return (
    <section aria-labelledby="market-summary" className="page-gutter">
      <SectionHeading as="h2" href={sections.marketSummary.href}>
        <span id="market-summary">{sections.marketSummary.title}</span>
      </SectionHeading>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_437px]">
        <Card className="flex min-h-[420px] flex-col lg:min-h-[567px]">
          <div className="flex items-start gap-3">
            <SymbolLogo logo={hero.logo} name={hero.name} size={56} />
            <div className="flex min-w-0 flex-col">
              <div className="flex items-center gap-2">
                <span className="text-lead font-semibold">{hero.name}</span>
                <TickerChip>{hero.ticker}</TickerChip>
                {hero.marketOpen !== undefined && (
                  <span
                    className={cn("ms-1 inline-flex size-6 items-center justify-center rounded-full", hero.marketOpen ? "bg-minty-green-500/15" : "bg-chip")}
                    title={hero.marketOpen ? "Market open" : "Market closed"}
                    aria-label={hero.marketOpen ? "Market open" : "Market closed"}
                  >
                    <span className={cn("size-2 rounded-full", hero.marketOpen ? "bg-up" : "bg-fg-muted")} />
                  </span>
                )}
              </div>
              {loading ? (
                <Skeleton className="mt-2 h-7 w-40" />
              ) : (
                <div className="mt-1 flex flex-wrap items-baseline gap-x-2 tnum">
                  <span className={cn("text-h2", signClass(hero.changePct))}>
                    {formatPrice(hero.price, 2)}
                    {hero.delayed && <DelayedMark />}
                  </span>
                  {hero.unit && <span className="text-label uppercase text-fg-primary">{hero.unit}</span>}
                  <Change value={hero.changePct ?? 0} className="text-lead font-semibold" />
                </div>
              )}
            </div>
          </div>
          <div className="mt-4 min-h-0 flex-1">
            <Sparkline
              points={hero.spark ?? []}
              variant={loading ? "outline" : "line"}
              tone={heroTone}
              axis={loading ? Array(7).fill(null) : hero.axis}
              labels={loading ? undefined : monthLabels(hero.spark?.length ?? 0)}
            />
          </div>
        </Card>

        <Card title={sections.majorIndices.title} className="flex flex-col">
          <div>{majorRows}</div>
          <SeeAllLink href={sections.majorIndices.href} className="mt-4 self-start">
            {sections.majorIndices.seeAll}
          </SeeAllLink>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        {trio.map((s) => (
          <MoverCard key={s.ticker} symbol={s} loading={loading} />
        ))}
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        <Card className="flex flex-col">
          <h3 className="text-body text-fg-primary">{sections.dominance.title}</h3>
          <dl className="mt-4 grid grid-cols-3 gap-3">
            {dominance.map((d) => (
              <div key={d.label}>
                <dt className="flex items-center gap-1.5 text-meta text-fg-secondary">
                  <span className={cn("size-2 rounded-full", dotClass[d.color])} aria-hidden />
                  {d.label}
                </dt>
                <dd className="mt-1 text-body tnum">{loading ? "—" : `${d.pct.toFixed(1)}%`}</dd>
              </div>
            ))}
          </dl>
          {loading ? (
            <Skeleton className="mt-4 h-3 w-full" radius="full" />
          ) : (
            <StackedBar className="mt-4" segments={dominance.map((d) => ({ pct: d.pct, className: dotClass[d.color], label: d.label }))} />
          )}
          <div className="mt-5 flex-1">{loading ? [0, 1].map((i) => <SkeletonRow key={i} quote />) : crypto.map((s) => <SymbolRow key={s.ticker} symbol={s} quote="stacked" />)}</div>
          <SeeAllLink href={sections.dominance.href} className="mt-4">
            {sections.dominance.seeAll}
          </SeeAllLink>
        </Card>

        <Card className="flex flex-col">
          <div className="flex-1">{loading ? [0, 1, 2, 3].map((i) => <SkeletonRow key={i} quote />) : commodities.map((s) => <SymbolRow key={s.ticker} symbol={s} quote="stacked" />)}</div>
          <SeeAllLink href={sections.commodities.href} className="mt-4">
            {sections.commodities.seeAll}
          </SeeAllLink>
        </Card>

        <Card className="flex flex-col">
          <div className="flex items-center gap-3 border-b border-border-divider pb-4">
            <span className="text-body">{inflation.symbol.name}</span>
            <TickerChip>{inflation.symbol.ticker}</TickerChip>
          </div>
          <div className="mt-4 flex gap-3">
            <MiniBars values={inflation.bars} loading={loading} className="flex-1" />
            <div className="flex flex-col justify-between py-1" aria-hidden>
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-2.5 w-6" />
              ))}
            </div>
          </div>
          <div className="mt-2 flex justify-between px-2" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-2.5 w-7" />
            ))}
          </div>
          <h3 className="mt-6 text-body">{inflation.rateLabel}</h3>
          <div className="mt-3 flex flex-1 flex-wrap gap-2">
            {inflation.stats.map((stat) =>
              loading ? (
                <Skeleton key={stat.label} className="h-5 w-28" />
              ) : (
                <span key={stat.label} className="inline-flex h-7 items-center gap-1.5 rounded-xs bg-chip px-2 text-meta">
                  <span className="text-fg-on-chip">{stat.label}</span>
                  <span className="font-semibold tnum">{stat.value}</span>
                </span>
              ),
            )}
          </div>
          <SeeAllLink href={sections.economy.href} className="mt-4">
            {sections.economy.seeAll}
          </SeeAllLink>
        </Card>
      </div>
    </section>
  );
}

/** One of the three small cards: symbol, change over a month and a mini chart. */
function MoverCard({ symbol, loading }: { symbol: Symbol; loading: boolean }) {
  const tone = (symbol.changePct ?? 0) >= 0 ? "up" : "down";
  return (
    <Card className="flex flex-col">
      <div className="flex items-center gap-2">
        <SymbolLogo logo={symbol.logo} name={symbol.name} size={24} />
        <span className="text-body">{symbol.name}</span>
        <TickerChip>{symbol.ticker}</TickerChip>
      </div>
      <div className="mt-3 text-body">{loading ? <Skeleton className="h-5 w-16" /> : <Change value={symbol.changePct ?? 0} />}</div>
      <div className="mt-3 h-[120px]">
        <Sparkline points={symbol.spark ?? []} variant={loading ? "outline" : "line"} tone={tone} />
      </div>
      <p className="mt-3 text-center text-legal text-fg-secondary">{sections.oneMonth}</p>
    </Card>
  );
}
