"use client";

import dynamic from "next/dynamic";
import { SectionHeading } from "@/components/marketly/ui/SectionHeading";
import { Skeleton } from "@/components/marketly/ui/Skeleton";
import { sections } from "@/lib/marketly/data/copy";
import type { CalendarEvent, CountryInflation } from "@/lib/marketly/data/types";
import { EconomicCalendar } from "./EconomicCalendar";

/* The map's geometry is heavy, so it loads after the page, into a box of the same shape (no layout shift). */
const WorldMap = dynamic(() => import("./WorldMap").then((m) => m.WorldMap), {
  ssr: false,
  loading: () => <Skeleton className="aspect-[1360/650] w-full" radius="chip" />,
});

/** "Economy ›": the global inflation map and the economic calendar. */
export function Economy({ inflation, calendar, loading = false }: { inflation: CountryInflation[]; calendar: CalendarEvent[]; loading?: boolean }) {
  return (
    <section aria-labelledby="economy" className="page-gutter">
      <SectionHeading as="h2" size="category" href={sections.economyBlock.href}>
        <span id="economy">{sections.economyBlock.title}</span>
      </SectionHeading>
      <div className="mt-4">
        <SectionHeading as="h3" href={sections.inflationMap.href}>
          {sections.inflationMap.title}
        </SectionHeading>
        <div className="mt-8 aspect-[1360/650] w-full">
          <WorldMap data={inflation} loading={loading} />
        </div>
      </div>
      <div className="mt-16">
        <EconomicCalendar events={calendar} loading={loading} />
      </div>
    </section>
  );
}
