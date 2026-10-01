import type { Metadata } from "next";
import { Sheet } from "@/components/layout/Sheet";
import { IdeasGrid } from "@/components/pages/IdeasGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { pages } from "@/data/copy";
import { getAllIdeas } from "@/lib/api";

export const metadata: Metadata = { title: "Community ideas" };

export default async function IdeasPage() {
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
