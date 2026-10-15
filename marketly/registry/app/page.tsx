import { MarketlyShell } from "@/components/marketly/layout/MarketlyShell";
import { Home } from "@/components/marketly/routes/home";
import { getSearchData } from "@/lib/marketly/api";

export default async function Page() {
  return (
    <MarketlyShell searchData={await getSearchData()}>
      <Home />
    </MarketlyShell>
  );
}
