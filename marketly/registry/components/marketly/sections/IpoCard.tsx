import { Card } from "@/components/marketly/ui/Card";
import { Skeleton } from "@/components/marketly/ui/Skeleton";
import { SymbolLogo } from "@/components/marketly/ui/SymbolLogo";
import { sections } from "@/lib/marketly/data/copy";
import type { IpoEvent } from "@/lib/marketly/data/types";

/** An upcoming listing: logo, ticker, company, then exchange and offer price in two mini columns (316×124). */
export function IpoCard({ event }: { event: IpoEvent }) {
  return (
    <Card href="/markets" className="flex h-[124px] flex-col justify-between">
      <div className="flex items-center gap-3">
        <SymbolLogo logo={event.symbol.logo} name={event.symbol.name} size={36} />
        <span className="flex min-w-0 flex-col">
          <span className="text-body font-medium uppercase">{event.symbol.ticker}</span>
          <span className="truncate text-meta text-fg-secondary">{event.symbol.name}</span>
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-4">
        <div>
          <dt className="text-legal text-fg-secondary">{sections.exchange}</dt>
          <dd className="text-meta">{event.exchange}</dd>
        </div>
        <div>
          <dt className="text-legal text-fg-secondary">{sections.offerPrice}</dt>
          <dd className="text-meta tnum">{event.offerPrice ?? "—"}</dd>
        </div>
      </dl>
    </Card>
  );
}

export function IpoCardSkeleton() {
  return (
    <div className="card flex h-[124px] flex-col justify-between" aria-hidden>
      <div className="flex items-center gap-3">
        <Skeleton className="size-9" radius="full" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-3.5 w-12" />
          <Skeleton className="h-3.5 w-32" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-3.5 w-24" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-3.5 w-24" />
        </div>
      </div>
    </div>
  );
}
