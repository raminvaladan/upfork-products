import { Moon, Sun } from "lucide-react";
import { Card } from "@/components/marketly/ui/Card";
import { Carousel, Slide } from "@/components/marketly/ui/Carousel";
import { SectionHeading } from "@/components/marketly/ui/SectionHeading";
import { SeeAllLink } from "@/components/marketly/ui/SeeAllLink";
import { Skeleton } from "@/components/marketly/ui/Skeleton";
import { SymbolLogo } from "@/components/marketly/ui/SymbolLogo";
import { sections } from "@/lib/marketly/data/copy";
import type { EarningsEvent } from "@/lib/marketly/data/types";
import { formatPrice } from "@/lib/marketly/format";

/** "Earnings Calendar ›": a card per report with the day, the session icon and actual against estimate. */
export function EarningsCalendar({ events, href, loading = false }: { events: EarningsEvent[]; href: string; loading?: boolean }) {
  return (
    <div>
      <SectionHeading as="h3" href={href}>
        {sections.earnings.title}
      </SectionHeading>
      <Carousel gap={32} className="mt-8" label={sections.earnings.title}>
        {loading
          ? Array.from({ length: 4 }, (_, i) => (
              <Slide key={i} width={316}>
                <EarningsCardSkeleton />
              </Slide>
            ))
          : events.map((event) => (
              <Slide key={event.symbol.ticker} width={316}>
                <EarningsCard event={event} />
              </Slide>
            ))}
      </Carousel>
      <SeeAllLink href={href} className="mt-6">
        {sections.earnings.seeAll}
      </SeeAllLink>
    </div>
  );
}

function EarningsCard({ event }: { event: EarningsEvent }) {
  const Session = event.session === "pre" ? Sun : Moon;
  return (
    <Card href="/markets" className="flex h-[156px] flex-col justify-between">
      <div className="flex items-center justify-between">
        <span className="text-meta font-semibold">{event.when}</span>
        <Session aria-label={event.session === "pre" ? "Before market open" : "After market close"} className={event.session === "pre" ? "size-4 text-warn" : "size-4 text-fg-secondary"} strokeWidth={2} fill="currentColor" />
      </div>
      <div className="flex items-center gap-3">
        <SymbolLogo logo={event.symbol.logo} name={event.symbol.name} size={36} />
        <span className="flex min-w-0 flex-col">
          <span className="text-body font-medium uppercase">{event.symbol.ticker}</span>
          <span className="truncate text-meta text-fg-secondary">{event.symbol.name}</span>
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-4">
        <Figure label={sections.actual} value={event.actual} currency={event.currency} />
        <Figure label={sections.estimate} value={event.estimate} currency={event.currency} />
      </dl>
    </Card>
  );
}

function Figure({ label, value, currency }: { label: string; value: number | null; currency: string }) {
  return (
    <div>
      <dt className="text-legal text-fg-secondary">{label}</dt>
      <dd className="text-body font-semibold tnum">
        {value === null ? (
          "—"
        ) : (
          <>
            {formatPrice(value, 2)} <span className="text-legal font-normal text-fg-secondary">{currency}</span>
          </>
        )}
      </dd>
    </div>
  );
}

function EarningsCardSkeleton() {
  return (
    <div className="card flex h-[156px] flex-col justify-between" aria-hidden>
      <div className="flex justify-between">
        <Skeleton className="h-3.5 w-12" />
        <Skeleton className="size-4" radius="full" />
      </div>
      <div className="flex items-center gap-3">
        <Skeleton className="size-9" radius="full" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-3.5 w-12" />
          <Skeleton className="h-3.5 w-32" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-8 w-20" />
      </div>
    </div>
  );
}
