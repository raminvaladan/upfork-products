import { Sheet } from "@/components/marketly/layout/Sheet";
import { IdeasGrid } from "@/components/marketly/pages/IdeasGrid";
import { PageHeader } from "@/components/marketly/ui/PageHeader";
import { pages } from "@/lib/marketly/data/copy";
import { getAllIdeas } from "@/lib/marketly/api";

export async function IdeasPage() {
  const ideas = await getAllIdeas();
  return (
    <>
      <PageHeader title={pages.ideas.title} subtitle={pages.ideas.subtitle} />
      <Sheet>
        <IdeasGrid ideas={ideas} />
      </Sheet>
    </>
  );
}
