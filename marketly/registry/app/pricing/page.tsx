import type { Metadata } from "next";
import { MarketlyShell } from "@/components/marketly/layout/MarketlyShell";
import { PricingPage } from "@/components/marketly/routes/pricing";
import { getSearchData } from "@/lib/marketly/api";

export const metadata: Metadata = { title: "Pricing" };

export default async function Page() {
  return (
    <MarketlyShell searchData={await getSearchData()}>
      <PricingPage />
    </MarketlyShell>
  );
}
