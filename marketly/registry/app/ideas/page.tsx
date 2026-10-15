import type { Metadata } from "next";
import { MarketlyShell } from "@/components/marketly/layout/MarketlyShell";
import { IdeasPage } from "@/components/marketly/routes/ideas";
import { getSearchData } from "@/lib/marketly/api";

export const metadata: Metadata = { title: "Community ideas" };

export default async function Page() {
  return (
    <MarketlyShell searchData={await getSearchData()}>
      <IdeasPage />
    </MarketlyShell>
  );
}
