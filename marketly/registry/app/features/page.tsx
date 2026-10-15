import type { Metadata } from "next";
import { MarketlyShell } from "@/components/marketly/layout/MarketlyShell";
import { FeaturesPage } from "@/components/marketly/routes/features";
import { getSearchData } from "@/lib/marketly/api";

export const metadata: Metadata = { title: "Features" };

export default async function Page() {
  return (
    <MarketlyShell searchData={await getSearchData()}>
      <FeaturesPage />
    </MarketlyShell>
  );
}
