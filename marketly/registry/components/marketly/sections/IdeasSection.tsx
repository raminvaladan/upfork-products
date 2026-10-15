"use client";

import { useState } from "react";
import { Carousel, Slide } from "@/components/marketly/ui/Carousel";
import { Empty } from "@/components/marketly/ui/Empty";
import { PillTabs } from "@/components/marketly/ui/PillTabs";
import { SectionHeading } from "@/components/marketly/ui/SectionHeading";
import type { Idea } from "@/lib/marketly/data/types";
import { IdeaCard, IdeaCardSkeleton } from "./IdeaCard";

type Props = {
  id: string;
  title: string;
  href: string;
  tabs: string[];
  /** One list per tab, in the same order. */
  lists: Idea[][];
  ribbon?: boolean;
  badge?: boolean;
  loading?: boolean;
  /** `h2` for a top-level section, `h3` inside a market block. */
  as?: "h2" | "h3";
};

/** A titled carousel of idea cards with pill tabs switching between lists (Community ideas, Indicators and strategies). */
export function IdeasSection({ id, title, href, tabs, lists, ribbon = false, badge = false, loading = false, as = "h3" }: Props) {
  const [tab, setTab] = useState(tabs[0]);
  const ideas = lists[Math.max(0, tabs.indexOf(tab))] ?? [];
  return (
    <section aria-labelledby={id} className="page-gutter">
      <SectionHeading as={as} href={href}>
        <span id={id}>{title}</span>
      </SectionHeading>
      {tabs.length > 1 && <PillTabs tabs={tabs} value={tab} onChange={setTab} className="mt-6" label={title} />}
      <IdeaCarousel ideas={ideas} ribbon={ribbon} badge={badge} loading={loading} label={title} className="mt-8" />
    </section>
  );
}

export function IdeaCarousel({ ideas, ribbon, badge, loading, label, className }: { ideas: Idea[]; ribbon?: boolean; badge?: boolean; loading?: boolean; label: string; className?: string }) {
  if (!loading && ideas.length === 0) return <Empty className={className} />;
  return (
    <Carousel gap={48} className={className} label={label}>
      {loading
        ? Array.from({ length: 3 }, (_, i) => (
            <Slide key={i} width={421}>
              <IdeaCardSkeleton />
            </Slide>
          ))
        : ideas.map((idea) => (
            <Slide key={idea.id} width={421}>
              <IdeaCard idea={idea} ribbon={ribbon} badge={badge} />
            </Slide>
          ))}
    </Carousel>
  );
}
