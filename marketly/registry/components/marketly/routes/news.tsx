import { Sheet } from "@/components/marketly/layout/Sheet";
import { NewsContent } from "@/components/marketly/pages/NewsContent";
import { PageHeader } from "@/components/marketly/ui/PageHeader";
import { pages } from "@/lib/marketly/data/copy";
import { getNews } from "@/lib/marketly/api";

export async function NewsPage() {
  const [top, stocks, crypto, forex, futures] = await Promise.all([getNews("top"), getNews("stocks"), getNews("crypto"), getNews("forex"), getNews("futures")]);
  const byCategory = { Top: top, Stocks: stocks, Crypto: crypto, Forex: forex, Economy: futures, Earnings: stocks.slice(3) };
  return (
    <>
      <PageHeader title={pages.news.title} subtitle={pages.news.subtitle} />
      <Sheet>
        <NewsContent byCategory={byCategory} top={top} />
      </Sheet>
    </>
  );
}
