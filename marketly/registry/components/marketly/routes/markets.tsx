import { Sheet } from "@/components/marketly/layout/Sheet";
import { MarketsAnchors, RegionTabs } from "@/components/marketly/pages/MarketsNav";
import { Economy } from "@/components/marketly/sections/Economy";
import { MarketCategory } from "@/components/marketly/sections/MarketCategory";
import { PageHeader } from "@/components/marketly/ui/PageHeader";
import { pages, sections } from "@/lib/marketly/data/copy";
import { getAllMarketCategories, getEconomicCalendar, getInflation } from "@/lib/marketly/api";

/** The markets page reuses the landing's market blocks, with region tabs and a sticky anchor list. */
export async function MarketsPage() {
  const [categories, inflation, calendar] = await Promise.all([getAllMarketCategories(), getInflation(), getEconomicCalendar()]);
  const anchors = [...categories.map((c) => ({ id: `market-${c.id}`, label: c.title })), { id: "economy", label: sections.economyBlock.title }];

  return (
    <>
      <PageHeader title={pages.markets.title} subtitle={pages.markets.subtitle} />
      <Sheet className="pt-8">
        <div className="page-gutter">
          <RegionTabs />
        </div>
        <div className="xl:page-gutter mt-12 xl:grid xl:grid-cols-[200px_1fr] xl:gap-12">
          <MarketsAnchors items={anchors} />
          <div className="flex min-w-0 flex-col gap-20 pb-24 xl:[&>section]:px-0">
            {categories.map((category) => (
              <MarketCategory key={category.id} data={category} />
            ))}
            <Economy inflation={inflation} calendar={calendar} />
          </div>
        </div>
      </Sheet>
    </>
  );
}
