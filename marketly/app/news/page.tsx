import type { Metadata } from "next";
import { NewsContent } from "@/components/pages/NewsContent";
import { PageHeader } from "@/components/ui/PageHeader";
import { pages } from "@/data/copy";
import { getNews } from "@/lib/api";

export const metadata: Metadata = { title: "News" };

export default async function NewsPage() {
  const [top, stocks, crypto, forex, futures] = await Promise.all([getNews("top"), getNews("stocks"), getNews("crypto"), getNews("forex"), getNews("futures")]);
  const byCategory = { Top: top, Stocks: stocks, Crypto: crypto, Forex: forex, Economy: futures, Earnings: stocks.slice(3) };
  return (
    <>
      <PageHeader title={pages.news.title} subtitle={pages.news.subtitle} />
      <NewsContent byCategory={byCategory} top={top} />
    </>
  );
}
