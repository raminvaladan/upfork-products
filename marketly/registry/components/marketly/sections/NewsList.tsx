import Link from "next/link";
import { Empty } from "@/components/marketly/ui/Empty";
import { SectionHeading } from "@/components/marketly/ui/SectionHeading";
import { SeeAllLink } from "@/components/marketly/ui/SeeAllLink";
import { SkeletonNews } from "@/components/marketly/ui/Skeleton";
import { SymbolLogo } from "@/components/marketly/ui/SymbolLogo";
import { sections } from "@/lib/marketly/data/copy";
import type { NewsItem } from "@/lib/marketly/data/types";
import { cn } from "@/lib/utils";
import { timeAgo } from "@/lib/marketly/format";

/* Mock timestamps are relative to this moment, so "2 hours ago" reads the same on every render. */
const NOW = new Date("2026-10-01T08:00:00Z");

/** Three columns of headlines, four to a column, each with its source and age. */
export function NewsList({ items, loading = false, columns = 3, perColumn = 4, className }: { items: NewsItem[]; loading?: boolean; columns?: 2 | 3; perColumn?: number; className?: string }) {
  if (!loading && items.length === 0) return <Empty className={className} />;
  const shown = loading ? Array.from({ length: columns * perColumn }, () => null) : items.slice(0, columns * perColumn);
  const cols = Array.from({ length: columns }, (_, c) => shown.slice(c * perColumn, (c + 1) * perColumn));
  return (
    <div className={cn("grid gap-6 md:grid-cols-2 lg:gap-12", columns === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2", className)}>
      {cols.map((col, c) => (
        <ul key={c} className="flex flex-col gap-4">
          {col.map((item, i) => (
            <li key={item?.id ?? i}>{item ? <NewsRow item={item} /> : <SkeletonNews />}</li>
          ))}
        </ul>
      ))}
    </div>
  );
}

export function NewsRow({ item, large = false }: { item: NewsItem; large?: boolean }) {
  return (
    <article className="group">
      <p className="flex items-center gap-2 text-meta text-fg-secondary">
        <SymbolLogo logo={item.sourceLogo} name={item.source} size={20} />
        <span>{item.source}</span>
        <span aria-hidden>·</span>
        <time dateTime={item.publishedAt}>{timeAgo(item.publishedAt, NOW)}</time>
      </p>
      <h4 className={cn("mt-1.5 text-fg-primary transition-colors duration-150 group-hover:text-link", large ? "text-h2" : "line-clamp-2 text-body")}>
        <Link href={item.href ?? "/news"} className="text-current no-underline">
          {item.headline}
        </Link>
      </h4>
    </article>
  );
}

/** "Top stories ›" with its three columns and a "Keep reading" link. */
export function TopStories({ items, loading = false }: { items: NewsItem[]; loading?: boolean }) {
  return (
    <section aria-labelledby="top-stories" className="page-gutter">
      <SectionHeading as="h3" href={sections.topStories.href}>
        <span id="top-stories">{sections.topStories.title}</span>
      </SectionHeading>
      <NewsList items={items} loading={loading} className="mt-8" />
      <SeeAllLink href={sections.topStories.href} className="mt-6">
        {sections.topStories.keepReading}
      </SeeAllLink>
    </section>
  );
}
