import Image from "next/image";
import { BadgeCheck, ExternalLink, Star } from "lucide-react";
import { Icon } from "@/components/marketly/ui/Icon";
import { SymbolLogo } from "@/components/marketly/ui/SymbolLogo";
import { sections } from "@/lib/marketly/data/copy";
import type { Broker, Logo } from "@/lib/marketly/data/types";
import { cn } from "@/lib/utils";

/**
 * A broker: the layered logo, name with an optional gold badge, category, rating with the verified mark and the
 * "Open account" button. The card tints softly under the pointer and its logo's layers open a little; the featured
 * one carries a chip over its border and a violet-to-sky wash that deepens instead.
 */
export function BrokerCard({ broker, className }: { broker: Broker; className?: string }) {
  return (
    <article className={cn("relative", className)}>
      {broker.featured && (
        <span className="absolute -top-2 start-5 z-10 inline-flex h-4 items-center rounded-badge bg-fg-primary px-1.5 text-[11px] font-bold uppercase leading-none tracking-[0.4px] text-page">
          {sections.brokers.featured}
        </span>
      )}
      <div className="broker-card flex flex-col justify-between gap-5 px-4 py-6 sm:h-[188px] sm:px-6" data-featured={broker.featured ? "" : undefined}>
        <div className="flex items-start gap-2">
          <BrokerLogo logo={broker.logo} name={broker.name} />
          <div className="flex min-h-20 min-w-0 flex-col justify-center gap-1">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
              <span className="text-card-h">{broker.name}</span>
              {broker.badge && <span className="badge-gold inline-flex h-4 items-center rounded-badge px-1.5 text-[11px] font-bold uppercase leading-none tracking-[0.4px]">{broker.badge}</span>}
            </div>
            <span className="text-meta text-fg-on-chip">{broker.category}</span>
          </div>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <span className="inline-flex min-w-0 items-center gap-1 text-body tnum">
            <Star aria-hidden className="size-4 shrink-0 fill-current" />
            <span>{broker.rating.toFixed(1)}</span>
            <span aria-hidden>•</span>
            <span className="truncate">{broker.ratingLabel}</span>
            {broker.verified && <BadgeCheck aria-label="Verified" className="size-5 shrink-0 fill-fg-primary text-elevated" />}
          </span>
          <a
            href={broker.href ?? "#"}
            className="inline-flex h-[34px] shrink-0 items-center justify-center gap-1.5 rounded-chip bg-fg-primary px-3 text-body font-medium text-page no-underline transition-opacity duration-150 hover:opacity-85"
          >
            {sections.brokers.open}
            <ExternalLink aria-hidden className="size-[18px]" strokeWidth={2} />
          </a>
        </div>
      </div>
    </article>
  );
}

/** The color a logo is built on, repeated by the two layers behind the tile. */
function logoColor(logo: Logo): string | undefined {
  return logo.kind === "text" || logo.kind === "icon" ? logo.bg : undefined;
}

/**
 * The logo as a stack: the tile in front and two more in the same color behind it, each turned a little further and
 * more transparent. An image or a flag sits on a neutral tile with gray layers.
 */
function BrokerLogo({ logo, name }: { logo: Logo; name: string }) {
  const color = logoColor(logo);
  const layer = color ? { background: color } : undefined;
  return (
    <span className="broker-logo" aria-hidden>
      <span className={cn("broker-logo-layer", !color && "bg-fg-muted")} data-layer="3" style={layer} />
      <span className={cn("broker-logo-layer", !color && "bg-fg-muted")} data-layer="2" style={layer} />
      <span className={cn("broker-logo-tile", !color && "bg-chip")} style={color ? { background: color, color: (logo.kind === "text" || logo.kind === "icon" ? logo.fg : undefined) ?? "var(--color-white)" } : undefined}>
        {logo.kind === "text" && <span className={cn("font-bold leading-none tracking-tight", logo.text.length > 1 ? "text-[24px]" : "text-[30px]")}>{logo.text}</span>}
        {logo.kind === "icon" && <Icon name={logo.icon} size={32} strokeWidth={2} />}
        {logo.kind === "image" && <Image src={logo.src} alt="" width={64} height={64} className="size-full object-cover" />}
        {(logo.kind === "flag" || logo.kind === "flags") && <SymbolLogo logo={logo} name={name} size={44} />}
      </span>
    </span>
  );
}
