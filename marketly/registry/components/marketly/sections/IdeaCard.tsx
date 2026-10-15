import Image from "next/image";
import Link from "next/link";
import { LogoMark } from "@/components/marketly/layout/Logo";
import { Icon } from "@/components/marketly/ui/Icon";
import { Skeleton } from "@/components/marketly/ui/Skeleton";
import { SymbolLogo } from "@/components/marketly/ui/SymbolLogo";
import { sections } from "@/lib/marketly/data/copy";
import type { Idea } from "@/lib/marketly/data/types";
import { cn } from "@/lib/utils";
import { timeAgo } from "@/lib/marketly/format";

type Props = {
  idea: Idea;
  /** The blue bookmark ribbon on editors' picks. */
  ribbon?: boolean;
  /** The INDICATOR / STRATEGY badge. */
  badge?: boolean;
  /** Time, comments and boosts under the byline. */
  meta?: boolean;
  className?: string;
};

/** An idea: a chart thumbnail with symbol logos, a title that turns blue on hover, an excerpt and the author. */
export function IdeaCard({ idea, ribbon = false, badge = false, meta = false, className }: Props) {
  return (
    <article className={cn("group flex flex-col", className)}>
      {/* The picture repeats the title's link; it is hidden from assistive tech so the title is the one link. */}
      <Link href="/ideas" tabIndex={-1} aria-hidden className="relative block aspect-[421/237] overflow-hidden rounded-chip border border-border-subtle bg-chip">
        <Image src={idea.thumb} alt="" fill sizes="(min-width: 1024px) 421px, 86vw" className="object-cover" />
        {ribbon && idea.editorsPick && (
          <span
            className="absolute top-0 start-3 flex h-8 w-6 items-start justify-center bg-link pt-1.5 text-white"
            style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)" }}
            aria-label="Editors' pick"
          >
            <LogoMark height={9} />
          </span>
        )}
        {badge && idea.kind !== "idea" && (
          <span className="absolute top-2 end-2 rounded-badge bg-black/60 px-1.5 py-0.5 text-chip font-semibold uppercase text-white backdrop-blur-sm">
            {idea.kind}
          </span>
        )}
        <span className="absolute bottom-2 start-2 flex items-center">
          {idea.symbols.map((logo, i) => (
            <SymbolLogo key={i} logo={logo} name={idea.title} size={24} className={cn("ring-2 ring-white", i > 0 && "-ms-2")} />
          ))}
          {idea.direction && (
            <span className={cn("ms-1 inline-flex size-6 items-center justify-center rounded-full text-white", idea.direction === "long" ? "bg-up" : "bg-down")} aria-label={idea.direction}>
              <Icon name="trending" size={13} strokeWidth={2.5} className={idea.direction === "short" ? "-scale-y-100" : undefined} />
            </span>
          )}
        </span>
      </Link>
      <h3 className="mt-4 line-clamp-2 text-lead font-semibold text-fg-primary transition-colors duration-150 group-hover:text-link">
        <Link href="/ideas" className="text-current no-underline">
          {idea.title}
        </Link>
      </h3>
      <p className="mt-2 line-clamp-3 text-meta text-fg-primary lg:text-body">{idea.excerpt}</p>
      <p className="mt-3 text-meta text-fg-secondary">
        {sections.by}{" "}
        <Link href="/ideas" className="text-current no-underline hover:underline">
          {idea.author}
        </Link>
      </p>
      {meta && (
        <p className="mt-1 flex items-center gap-3 text-legal text-fg-muted tnum">
          <span>{timeAgo(idea.publishedAt, new Date("2026-10-01T08:00:00Z"))}</span>
          <span className="inline-flex items-center gap-1">
            <Icon name="comment" size={12} /> {idea.comments}
          </span>
          <span className="inline-flex items-center gap-1">
            <Icon name="boost" size={12} /> {idea.boosts}
          </span>
        </p>
      )}
    </article>
  );
}

export function IdeaCardSkeleton() {
  return (
    <div className="flex flex-col" aria-hidden>
      <Skeleton className="aspect-[421/237] w-full" radius="chip" />
      <Skeleton className="mt-4 h-5 w-5/6" />
      <Skeleton className="mt-2 h-5 w-2/3" />
      <Skeleton className="mt-3 h-4 w-full" />
      <Skeleton className="mt-1.5 h-4 w-11/12" />
      <Skeleton className="mt-1.5 h-4 w-3/4" />
      <Skeleton className="mt-3 h-3.5 w-24" />
    </div>
  );
}
