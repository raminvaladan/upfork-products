import type { Metadata } from "next";
import { BrokersContent } from "@/components/pages/BrokersContent";
import { PageHeader } from "@/components/ui/PageHeader";
import { pages } from "@/data/copy";
import { getBrokers } from "@/lib/api";

export const metadata: Metadata = { title: "Brokers" };

export default async function BrokersPage() {
  const brokers = await getBrokers();
  return (
    <>
      <PageHeader title={pages.brokers.title} subtitle={pages.brokers.subtitle} />
      <BrokersContent brokers={brokers} />
    </>
  );
}
