import { HeroScroller } from "@/components/marketly/hero/HeroScroller";
import { Sheet } from "@/components/marketly/layout/Sheet";
import { Economy } from "@/components/marketly/sections/Economy";
import { FeaturedIpos } from "@/components/marketly/sections/FeaturedIpos";
import { IdeasSection } from "@/components/marketly/sections/IdeasSection";
import { MarketCategory } from "@/components/marketly/sections/MarketCategory";
import { MarketSummary } from "@/components/marketly/sections/MarketSummary";
import { TopStories } from "@/components/marketly/sections/NewsList";
import { TradingBrokers } from "@/components/marketly/sections/TradingBrokers";
import { sections } from "@/lib/marketly/data/copy";
import {
  getAllMarketCategories, getBrokers, getCommunityIdeas, getEconomicCalendar, getFeaturedIpos, getIndicators, getInflation,
  getMarketSummary, getNews,
} from "@/lib/marketly/api";

/**
 * The landing page: the pinned hero, then the white sheet with every section, each fed by the data layer. Pass
 * `loading` to any section to see its skeleton.
 */
export async function Home() {
  const [summary, ipos, community, indicators, news, categories, inflation, calendar, brokers] = await Promise.all([
    getMarketSummary(), getFeaturedIpos(), getCommunityIdeas(), getIndicators(), getNews("top"), getAllMarketCategories(),
    getInflation(), getEconomicCalendar(), getBrokers(),
  ]);

  return (
    <>
      <HeroScroller />
      <Sheet className="pt-14 pb-24 lg:pt-16">
        <div className="flex flex-col gap-16">
          <MarketSummary data={summary} />
          <FeaturedIpos events={ipos} />
          <IdeasSection
            id="community-ideas"
            title={sections.communityIdeas.title}
            href={sections.communityIdeas.href}
            tabs={sections.communityIdeas.tabs}
            lists={[community.editorsPicks, community.popular]}
            ribbon
          />
          <IdeasSection
            id="indicators"
            title={sections.indicators.title}
            href={sections.indicators.href}
            tabs={sections.indicators.tabs}
            lists={[indicators.editorsPicks, indicators.popular]}
            ribbon
            badge
          />
          <TopStories items={news} />
        </div>
        <div className="mt-20 flex flex-col gap-20">
          {categories.map((category) => (
            <MarketCategory key={category.id} data={category} />
          ))}
          <Economy inflation={inflation} calendar={calendar} />
          <TradingBrokers brokers={brokers} />
        </div>
      </Sheet>
    </>
  );
}
