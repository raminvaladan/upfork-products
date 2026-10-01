import { HeroScroller } from "@/components/hero/HeroScroller";
import { Economy } from "@/components/sections/Economy";
import { FeaturedIpos } from "@/components/sections/FeaturedIpos";
import { IdeasSection } from "@/components/sections/IdeasSection";
import { MarketCategory } from "@/components/sections/MarketCategory";
import { MarketSummary } from "@/components/sections/MarketSummary";
import { TopStories } from "@/components/sections/NewsList";
import { TradingBrokers } from "@/components/sections/TradingBrokers";
import { sections } from "@/data/copy";
import {
  getAllMarketCategories, getBrokers, getCommunityIdeas, getEconomicCalendar, getFeaturedIpos, getIndicators, getInflation,
  getMarketSummary, getNews,
} from "@/lib/api";

/**
 * The landing page: the pinned hero, then the white sheet with every section, each fed by the data layer. Pass
 * `loading` to any section to see its skeleton.
 */
export default async function Home() {
  const [summary, ipos, community, indicators, news, categories, inflation, calendar, brokers] = await Promise.all([
    getMarketSummary(), getFeaturedIpos(), getCommunityIdeas(), getIndicators(), getNews("top"), getAllMarketCategories(),
    getInflation(), getEconomicCalendar(), getBrokers(),
  ]);

  return (
    <>
      <HeroScroller />
      <div className="relative z-10 -mt-8 rounded-t-sheet-m bg-page pt-14 pb-24 lg:rounded-t-sheet lg:pt-16">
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
      </div>
    </>
  );
}
