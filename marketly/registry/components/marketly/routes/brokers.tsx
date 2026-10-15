import { Sheet } from "@/components/marketly/layout/Sheet";
import { BrokersContent } from "@/components/marketly/pages/BrokersContent";
import { PageHeader } from "@/components/marketly/ui/PageHeader";
import { pages } from "@/lib/marketly/data/copy";
import { getBrokers } from "@/lib/marketly/api";

export async function BrokersPage() {
  const brokers = await getBrokers();
  return (
    <>
      <PageHeader title={pages.brokers.title} subtitle={pages.brokers.subtitle} />
      <Sheet>
        <BrokersContent brokers={brokers} />
      </Sheet>
    </>
  );
}
