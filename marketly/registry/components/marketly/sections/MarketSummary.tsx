import Link from "next/link";
import { Card } from "@/components/marketly/ui/Card";
import { Change } from "@/components/marketly/ui/Change";
import { AxisBars, StackedBar } from "@/components/marketly/ui/ProgressBar";
import { SectionHeading } from "@/components/marketly/ui/SectionHeading";
import { SeeAllLink } from "@/components/marketly/ui/SeeAllLink";
import { Skeleton, SkeletonRow } from "@/components/marketly/ui/Skeleton";
import { Sparkline, type SparkTick } from "@/components/marketly/ui/Sparkline";
import { SymbolLogo } from "@/components/marketly/ui/SymbolLogo";
import { DelayedMark, Price, SymbolRow } from "@/components/marketly/ui/SymbolRow";
import { TickerChip } from "@/components/marketly/ui/TickerChip";
import { sections } from "@/lib/marketly/data/copy";
import type { MarketSummaryData, Symbol } from "@/lib/marketly/data/types";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/marketly/format";

const dotClass = { bitcoin: "bg-dot-bitcoin", ethereum: "bg-dot-ethereum", others: "bg-dot-others" } as const;

/** A part of a card that is a link of its own: it bleeds 12px past its content and tints under the pointer. */
const block = "group/block -m-3 flex flex-col rounded-cta p-3 text-fg-primary no-underline transition-colors duration-150 hover:bg-block-hover";

const clock = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** A trading day on the x-axis: the time of every point for the tooltip, and a label at each full hour. */
function sessionAxis(session: NonNullable<Symbol["session"]>, count: number): { labels: string[]; ticks: SparkTick[] } {
  const [hours, minutes] = session.start.split(":").map(Number);
  const start = hours * 60 + minutes;
  const length = Math.max(count - 1, 1) * session.stepMinutes;
  const labels = Array.from({ length: count }, (_, i) => clock(start + i * session.stepMinutes));
  const ticks: SparkTick[] = [];
  for (let at = Math.ceil(start / 60) * 60; at <= start + length; at += 60) ticks.push({ label: clock(at), at: (at - start) / length });
  return { labels, ticks };
}

/** One label per point of a month that ends on the site's "today", for the mini charts' tooltips. */
function monthLabels(count: number, end = new Date("2026-10-01T17:00:00Z")): string[] {
  const span = 30 * 24 * 3600 * 1000;
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(end.getTime() - (span * (count - 1 - i)) / Math.max(count - 1, 1));
    return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" });
  });
}

/**
 * The first block in the sheet, on a three-column grid: the index's trading day across two columns beside the major
 * indices, then three cards (crypto, futures, economy), each headed by a one-month chart.
 */
export function MarketSummary({ data, loading = false }: { data: MarketSummaryData; loading?: boolean }) {
  const { hero, majorIndices, trio, dominance, crypto, commodities, inflation } = data;
  const [cryptoHead, futuresHead, economyHead] = trio;
  const heroTone = (hero.changePct ?? 0) >= 0 ? "up" : "down";
  const axis = hero.session ? sessionAxis(hero.session, hero.spark?.length ?? 0) : null;
  const rows = (symbols: Symbol[], placeholders: number) =>
    loading ? Array.from({ length: placeholders }, (_, i) => <SkeletonRow key={i} quote />) : symbols.map((s) => <SymbolRow key={s.ticker} symbol={s} quote="stacked" />);

  return (
    <section aria-labelledby="market-summary" className="page-gutter">
      <SectionHeading as="h2" href={sections.marketSummary.href}>
        <span id="market-summary">{sections.marketSummary.title}</span>
      </SectionHeading>

      <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {/* The big chart takes the height of the indices card next to it; on its own row it keeps a floor. */}
        <Card className="flex min-w-0 flex-col md:col-span-2">
          <div className="flex items-start gap-3">
            <SymbolLogo logo={hero.logo} name={hero.name} size={56} />
            <div className="flex min-w-0 flex-col">
              <div className="flex items-center gap-2">
                <span className="text-card-h">{hero.name}</span>
                <TickerChip>{hero.ticker}</TickerChip>
                {hero.marketOpen !== undefined && (
                  <span
                    className={cn("inline-flex size-6 items-center justify-center rounded-badge", hero.marketOpen ? "bg-minty-green-500/15" : "bg-chip")}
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
                <div className="flex flex-wrap items-baseline gap-x-2 tnum">
                  <span className="text-h2 font-bold">
                    {formatPrice(hero.price, 2)}
                    {hero.delayed && <DelayedMark />}
                  </span>
                  {hero.unit && <span className="-ms-1 text-label text-fg-primary">{hero.unit}</span>}
                  <Change value={hero.changePct ?? 0} className="text-lead font-semibold" />
                </div>
              )}
            </div>
          </div>
          <div className="mt-4 min-h-[280px] flex-1">
            <Sparkline
              points={hero.spark ?? []}
              variant={loading ? "outline" : "line"}
              tone={heroTone}
              weight={2}
              live={!loading && hero.marketOpen}
              ticks={loading ? undefined : axis?.ticks}
              tickPlaceholders={7}
              labels={loading ? undefined : axis?.labels}
            />
          </div>
        </Card>

        <Card className="flex min-w-0 flex-col">
          <h3 className="mb-2 text-lead font-semibold text-fg-primary">{sections.majorIndices.title}</h3>
          <div>{rows(majorIndices, 6)}</div>
          <SeeAllLink href={sections.majorIndices.href} className="mt-auto self-start pt-4">
            {sections.majorIndices.seeAll}
          </SeeAllLink>
        </Card>

        <Card className="flex min-w-0 flex-col gap-4 overflow-hidden">
          <ChartHead symbol={cryptoHead} loading={loading} />
          <Link href={sections.dominance.href} className={cn(block, "gap-3")}>
            <h3 className="text-body font-medium">{sections.dominance.title}</h3>
            <dl className="grid grid-cols-3 gap-3">
              {dominance.map((d) => (
                <div key={d.label}>
                  <dt className="flex items-center gap-1.5 text-meta text-fg-secondary">
                    <span className={cn("size-2 rounded-full", dotClass[d.color])} aria-hidden />
                    {d.label}
                  </dt>
                  <dd className="mt-1 text-body tnum">{loading ? "—" : `${d.pct.toFixed(2)}%`}</dd>
                </div>
              ))}
            </dl>
            {loading ? (
              <Skeleton className="h-3 w-full" radius="full" />
            ) : (
              <StackedBar segments={dominance.map((d) => ({ pct: d.pct, className: dotClass[d.color], label: d.label }))} />
            )}
          </Link>
          <div>{rows(crypto, 2)}</div>
          <SeeAllLink href={sections.dominance.href} className="mt-auto self-start">
            {sections.dominance.seeAll}
          </SeeAllLink>
        </Card>

        <Card className="flex min-w-0 flex-col gap-4 overflow-hidden">
          <ChartHead symbol={futuresHead} loading={loading} />
          <div>{rows(commodities, 4)}</div>
          <SeeAllLink href={sections.commodities.href} className="mt-auto self-start">
            {sections.commodities.seeAll}
          </SeeAllLink>
        </Card>

        <Card className="flex min-w-0 flex-col gap-4 overflow-hidden">
          <ChartHead symbol={economyHead} loading={loading} />
          <Link href={sections.economy.href} className={cn(block, "gap-3")}>
            <div className="flex items-center gap-2">
              <h3 className="truncate text-body font-medium">{inflation.symbol.name}</h3>
              <TickerChip className="group-hover/block:bg-chip-hover">{inflation.symbol.ticker}</TickerChip>
            </div>
            <AxisBars values={inflation.bars} max={inflation.yMax} yTicks={inflation.yTicks} xTicks={inflation.xTicks} loading={loading} />
          </Link>
          <Link href={sections.economy.href} className={cn(block, "gap-3")}>
            <h3 className="text-body font-medium">{inflation.rateLabel}</h3>
            <dl className="grid grid-cols-3 gap-3">
              {inflation.stats.map((stat) => (
                <div key={stat.label} className="min-w-0">
                  <dt className="truncate text-meta text-fg-secondary">{stat.label}</dt>
                  <dd className="mt-1 text-body tnum">{loading ? <Skeleton className="h-5 w-16" /> : stat.value}</dd>
                </div>
              ))}
            </dl>
          </Link>
          <SeeAllLink href={sections.economy.href} className="mt-auto self-start">
            {sections.economy.seeAll}
          </SeeAllLink>
        </Card>
      </div>
    </section>
  );
}

/** The top of each themed card: the symbol, its quote and change, and a month of it as a small chart. */
function ChartHead({ symbol, loading }: { symbol: Symbol; loading: boolean }) {
  const tone = (symbol.changePct ?? 0) >= 0 ? "up" : "down";
  const points = symbol.spark ?? [];
  return (
    <Link href={symbol.href ?? "/markets"} className={block}>
      <div className="flex items-center gap-2">
        <SymbolLogo logo={symbol.logo} name={symbol.name} size={24} />
        <span className="truncate text-body font-medium">{symbol.name}</span>
        <TickerChip className="group-hover/block:bg-chip-hover">{symbol.ticker}</TickerChip>
      </div>
      {loading ? (
        <div className="mt-3 flex flex-col gap-2">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-5 w-16" />
        </div>
      ) : (
        <div className="mt-3 flex flex-col tnum">
          <Price value={symbol.price} unit={symbol.unit} digits={symbol.digits} className="font-normal" />
          <Change value={symbol.changePct ?? 0} className="text-body" />
        </div>
      )}
      <div className="mt-1 h-[92px]">
        <Sparkline points={points} variant={loading ? "outline" : "line"} tone={tone} labels={loading ? undefined : monthLabels(points.length)} digits={symbol.digits} />
      </div>
      <p className="mt-2 text-center text-legal text-fg-secondary">{sections.oneMonth}</p>
    </Link>
  );
}
