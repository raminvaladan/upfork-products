import type { Metadata } from "next";
import { MarketlyShell } from "@/components/marketly/layout/MarketlyShell";
import { NewsPage } from "@/components/marketly/routes/news";
import { getSearchData } from "@/lib/marketly/api";

export const metadata: Metadata = { title: "News" };

export default async function Page() {
  return (
    <MarketlyShell searchData={await getSearchData()}>
      <NewsPage />
    </MarketlyShell>
  );
}
