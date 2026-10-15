import type { Metadata } from "next";
import { MarketlyShell } from "@/components/marketly/layout/MarketlyShell";
import { SignInPage } from "@/components/marketly/routes/signin";
import { getSearchData } from "@/lib/marketly/api";

export const metadata: Metadata = { title: "Sign in" };

export default async function Page() {
  return (
    <MarketlyShell searchData={await getSearchData()}>
      <SignInPage />
    </MarketlyShell>
  );
}
