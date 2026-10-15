import { Sheet } from "@/components/marketly/layout/Sheet";
import { PricingContent } from "@/components/marketly/pages/PricingContent";
import { PageHeader } from "@/components/marketly/ui/PageHeader";
import { pages } from "@/lib/marketly/data/copy";
import { getPlans } from "@/lib/marketly/api";

export async function PricingPage() {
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
