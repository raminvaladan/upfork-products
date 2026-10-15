import { Card } from "@/components/marketly/ui/Card";
import { Carousel, Slide } from "@/components/marketly/ui/Carousel";
import { SectionHeading } from "@/components/marketly/ui/SectionHeading";
import { SeeAllLink } from "@/components/marketly/ui/SeeAllLink";
import { Skeleton, SkeletonRow } from "@/components/marketly/ui/Skeleton";
import { SymbolLogo } from "@/components/marketly/ui/SymbolLogo";
import { SymbolRow } from "@/components/marketly/ui/SymbolRow";
import { sections } from "@/lib/marketly/data/copy";
import type { MarketCategoryData, Symbol } from "@/lib/marketly/data/types";
import { EarningsCalendar } from "./EarningsCalendar";
import { GainersLosers } from "./GainersLosers";
import { IdeaCarousel } from "./IdeasSection";
import { IpoCard, IpoCardSkeleton } from "./IpoCard";
import { NewsList } from "./NewsList";
import { PerformanceBars } from "./PerformanceBars";

/**
 * One market block (US stocks, Crypto, Futures, Forex): trends, trade ideas, two symbol lists, gainers and losers,
 * calendars or performance bars, and news. Everything is driven by the category's JSON.
 */
export function MarketCategory({ data, loading = false }: { data: MarketCategoryData; loading?: boolean }) {
  const id = `market-${data.id}`;
  return (
    <section aria-labelledby={id} className="page-gutter">
      <SectionHeading as="h2" size="category" icon={data.icon} href={data.href}>
        <span id={id}>{data.title}</span>
      </SectionHeading>

      <h3 className="mt-4 text-h2">{sections.communityTrends}</h3>
      <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5 lg:gap-8">
        {loading ? Array.from({ length: 5 }, (_, i) => <TrendCardSkeleton key={i} />) : data.trends.map((s) => <TrendCard key={s.ticker} symbol={s} />)}
      </div>

      <div className="mt-16">
        <SectionHeading as="h3" href="/ideas">
          {sections.tradeIdeas.title}
        </SectionHeading>
        <IdeaCarousel ideas={data.ideas} loading={loading} label={`${data.title} ${sections.tradeIdeas.title}`} className="mt-8" />
      </div>

      {data.lists.length > 0 && (
        <div className="mt-16 grid gap-16 lg:grid-cols-2">
          {data.lists.map((list) => (
            <div key={list.title} className="min-w-0">
              <SectionHeading as="h3" href={list.href}>
                {list.title}
              </SectionHeading>
              <div className="mt-6 grid gap-x-8 sm:grid-cols-2">
                {loading ? Array.from({ length: 6 }, (_, i) => <SkeletonRow key={i} />) : list.rows.map((s) => <SymbolRow key={s.ticker} symbol={s} />)}
              </div>
              <SeeAllLink href={list.seeAll.href} className="mt-6">
                {list.seeAll.label}
              </SeeAllLink>
            </div>
          ))}
        </div>
      )}

      {data.gainers && data.losers && (
        <div className="mt-16 grid gap-16 lg:grid-cols-2">
          <GainersLosers title={sections.gainers.title} href={data.href} tabs={sections.gainers.tabs} lists={data.gainers} seeAll={sections.gainers.seeAll} loading={loading} />
          <GainersLosers title={sections.losers.title} href={data.href} tabs={sections.losers.tabs} lists={data.losers} seeAll={sections.losers.seeAll} loading={loading} />
        </div>
      )}

      {data.earnings && (
        <div className="mt-16">
          <EarningsCalendar events={data.earnings} href={data.href} loading={loading} />
        </div>
      )}

      {data.ipos && (
        <div className="mt-16">
          <SectionHeading as="h3" href={data.href}>
            {sections.ipoCalendar.title}
          </SectionHeading>
          <Carousel gap={32} className="mt-8" label={sections.ipoCalendar.title}>
            {loading
              ? Array.from({ length: 4 }, (_, i) => (
                  <Slide key={i} width={316}>
                    <IpoCardSkeleton />
                  </Slide>
                ))
              : data.ipos.map((event) => (
                  <Slide key={event.symbol.ticker} width={316}>
                    <IpoCard event={event} />
                  </Slide>
                ))}
          </Carousel>
          <SeeAllLink href={data.href} className="mt-6">
            {sections.ipoCalendar.seeAll}
          </SeeAllLink>
        </div>
      )}

      {data.performance && (
        <div className="mt-16">
          <PerformanceBars rows={data.performance} href={data.href} loading={loading} />
        </div>
      )}

      <div className="mt-16">
        <SectionHeading as="h3" href="/news">
          {data.newsTitle}
        </SectionHeading>
        <NewsList items={data.news} loading={loading} className="mt-8" />
      </div>
    </section>
  );
}

/** A trending symbol: 246×148 card with the logo, ticker and name. */
function TrendCard({ symbol }: { symbol: Symbol }) {
  return (
    <Card href="/markets" className="h-[148px]">
      <div className="flex items-center gap-3">
        <SymbolLogo logo={symbol.logo} name={symbol.name} size={36} />
        <span className="flex min-w-0 flex-col">
          <span className="text-body font-medium">{symbol.ticker}</span>
          <span className="truncate text-meta text-fg-secondary">{symbol.name}</span>
        </span>
      </div>
    </Card>
  );
}

function TrendCardSkeleton() {
  return (
    <div className="card h-[148px]" aria-hidden>
      <div className="flex items-center gap-3">
        <Skeleton className="size-9" radius="full" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-3.5 w-14" />
          <Skeleton className="h-3.5 w-28" />
        </div>
      </div>
    </div>
  );
}
