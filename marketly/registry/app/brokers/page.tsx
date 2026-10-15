import type { Metadata } from "next";
import { MarketlyShell } from "@/components/marketly/layout/MarketlyShell";
import { BrokersPage } from "@/components/marketly/routes/brokers";
import { getSearchData } from "@/lib/marketly/api";

export const metadata: Metadata = { title: "Brokers" };

export default async function Page() {
  return (
    <MarketlyShell searchData={await getSearchData()}>
      <BrokersPage />
    </MarketlyShell>
  );
}
