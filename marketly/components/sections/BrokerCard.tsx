import { ArrowUpRight, BadgeCheck, Star } from "lucide-react";
import { SymbolLogo } from "@/components/ui/SymbolLogo";
import { sections } from "@/data/copy";
import type { Broker } from "@/data/types";
import { cn } from "@/lib/cn";

/**
 * A broker: a logo tile on a dark plate, name with an optional black badge, category, rating with the verified mark
 * and the black "Open account" button. The featured one gets a chip over its border and a soft gradient.
 */
export function BrokerCard({ broker, className }: { broker: Broker; className?: string }) {
  return (
    <article className={cn("relative", className)}>
      {broker.featured && (
        <span className="absolute -top-2.5 start-4 z-10 inline-flex h-5 items-center rounded-xs bg-black px-1.5 text-chip font-semibold uppercase text-white">
          {sections.brokers.featured}
        </span>
      )}
      <div className={cn("card flex h-[188px] flex-col justify-between p-6", broker.featured && "bg-featured-card border-transparent")}>
        <div className="flex items-start gap-4">
          <span className="relative size-[72px] shrink-0">
            <span className="absolute inset-0 translate-x-2 translate-y-2 rounded-cta bg-cold-gray-850" aria-hidden />
            <span className="relative flex size-[72px] items-center justify-center overflow-hidden rounded-cta bg-elevated shadow-xs">
              <SymbolLogo logo={broker.logo} name={broker.name} size={72} className="rounded-cta" />
            </span>
          </span>
          <span className="flex min-w-0 flex-col pt-1">
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-card-h">{broker.name}</span>
              {broker.badge && <span className="inline-flex h-[18px] items-center rounded-xs bg-black px-1.5 text-chip font-semibold uppercase text-white">{broker.badge}</span>}
            </span>
            <span className="text-meta text-fg-secondary">{broker.category}</span>
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-body tnum">
            <Star aria-hidden className="size-4 fill-current" />
            {broker.rating.toFixed(1)}
            <span aria-hidden>•</span>
            {broker.ratingLabel}
            {broker.verified && <BadgeCheck aria-label="Verified" className="size-4 fill-fg-primary text-elevated" />}
          </span>
          <a
            href={broker.href ?? "#"}
            className="inline-flex h-[34px] items-center gap-1.5 rounded-chip border border-black bg-black px-3 text-meta text-white no-underline transition-colors duration-150 hover:bg-cold-gray-850"
          >
            {sections.brokers.open}
            <ArrowUpRight aria-hidden className="size-3.5" strokeWidth={2.25} />
          </a>
        </div>
      </div>
    </article>
  );
}
