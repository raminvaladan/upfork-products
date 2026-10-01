import type { Metadata } from "next";
import { Sheet } from "@/components/layout/Sheet";
import { MarketsAnchors, RegionTabs } from "@/components/pages/MarketsNav";
import { Economy } from "@/components/sections/Economy";
import { MarketCategory } from "@/components/sections/MarketCategory";
import { PageHeader } from "@/components/ui/PageHeader";
import { pages, sections } from "@/data/copy";
import { getAllMarketCategories, getEconomicCalendar, getInflation } from "@/lib/api";

export const metadata: Metadata = { title: "Markets" };

/** The markets page reuses the landing's market blocks, with region tabs and a sticky anchor list. */
export default async function MarketsPage() {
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
