import type { Metadata } from "next";
import { MarketlyShell } from "@/components/marketly/layout/MarketlyShell";
import { MarketsPage } from "@/components/marketly/routes/markets";
import { getSearchData } from "@/lib/marketly/api";

export const metadata: Metadata = { title: "Markets" };

export default async function Page() {
  return (
    <MarketlyShell searchData={await getSearchData()}>
      <MarketsPage />
    </MarketlyShell>
  );
}
