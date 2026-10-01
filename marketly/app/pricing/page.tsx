import type { Metadata } from "next";
import { Sheet } from "@/components/layout/Sheet";
import { PricingContent } from "@/components/pages/PricingContent";
import { PageHeader } from "@/components/ui/PageHeader";
import { pages } from "@/data/copy";
import { getPlans } from "@/lib/api";

export const metadata: Metadata = { title: "Pricing" };

export default async function PricingPage() {
  const { plans, comparison, faq } = await getPlans();
  return (
    <>
      <PageHeader title={pages.pricing.title} subtitle={pages.pricing.subtitle} centered />
      <Sheet>
        <PricingContent plans={plans} comparison={comparison} faq={faq} />
      </Sheet>
    </>
  );
}
