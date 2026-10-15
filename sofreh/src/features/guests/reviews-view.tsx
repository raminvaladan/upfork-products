"use client";

import { Globe, MessageSquareDashed, Tag } from "lucide-react";
import { parseAsArrayOf, parseAsBoolean, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Sparkline } from "@/components/charts/sparkline";
import { Guard } from "@/components/domain/can";
import { FilterPopover } from "@/components/domain/filter-popover";
import { Ready } from "@/components/domain/ready";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { useFormat } from "@/hooks/use-format";
import { DAY } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { Review, ReviewTag } from "@/mock/types";
import { useDb, useHistory, useNow } from "@/store/hooks";
import { ReviewCard, Stars } from "./review-card";

const TAGS: ReviewTag[] = ["food", "service", "speed", "ambience", "value"];
const SOURCES = ["qr", "receipt", "website", "platform"] as const;
const SENTIMENT = ["all", "positive", "neutral", "negative"] as const;
const sentimentOf = (r: Review) => (r.rating >= 4 ? "positive" : r.rating === 3 ? "neutral" : "negative");

export function ReviewsView() {
  return (
    <Ready fallback={<Skeleton className="h-[30rem] w-full" />}>
      <Guard resource="reviews">
        <Body />
      </Guard>
    </Ready>
  );
}

function Body() {
  const t = useTranslations("guests.reviews");
  const tg = useTranslations("guests");
  const ttag = useTranslations("data.reviewTag");
  const fmt = useFormat();
  const now = useNow(60_000);
  const history = useHistory(true);
  const [q, set] = useQueryStates(
    {
      s: parseAsStringLiteral(SENTIMENT).withDefault("all"),
      open: parseAsBoolean.withDefault(false),
      tag: parseAsArrayOf(parseAsStringLiteral(TAGS)).withDefault([]),
      source: parseAsArrayOf(parseAsStringLiteral(SOURCES)).withDefault([]),
    },
    { history: "replace", scroll: false },
  );
  const [limit, setLimit] = useState(20);
  const reviews = useDb((d) => d.reviews);
  const all = useMemo(() => Object.values(reviews).sort((a, b) => b.at.localeCompare(a.at)), [reviews]);
  const overview = useMemo(() => {
    const avg = all.length ? all.reduce((s, r) => s + r.rating, 0) / all.length : 0;
    const dist = [5, 4, 3, 2, 1].map((n) => ({ n, count: all.filter((r) => r.rating === n).length }));
    const tags = TAGS.map((tag) => {
      const with_ = all.filter((r) => r.tags.includes(tag));
      return { tag, count: with_.length, avg: with_.length ? with_.reduce((s, r) => s + r.rating, 0) / with_.length : 0 };
    });
    const days = 30;
    const start = now - days * DAY;
    const sums = Array.from({ length: days }, () => ({ s: 0, n: 0 }));
    for (const r of all) {
      const i = Math.floor((new Date(r.at).getTime() - start) / DAY);
      if (i >= 0 && i < days) {
        sums[i].s += r.rating;
        sums[i].n++;
      }
    }
    let last = avg;
    const trend = sums.map((x) => (x.n ? (last = x.s / x.n) : last));
    const unanswered = all.filter((r) => !r.reply && r.rating <= 3).length;
    return { avg, dist, tags, trend, unanswered };
  }, [all, now]);
  const rows = useMemo(() => all.filter((r) => (q.s === "all" || sentimentOf(r) === q.s) && (!q.open || !r.reply) && (!q.tag.length || q.tag.some((x) => r.tags.includes(x))) && (!q.source.length || q.source.includes(r.source))), [all, q.s, q.open, q.tag, q.source]);
  const max = Math.max(1, ...overview.dist.map((d) => d.count));

  if (history !== "ready")
    return (
      <>
        <PageHeader title={t("title")} description={t("description")} />
        <Skeleton className="h-44 w-full" />
        <p className="mt-2 text-xs text-muted-foreground">{tg("loading")}</p>
      </>
    );

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <section className="mb-6 grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col justify-between gap-3 rounded-xl border bg-card p-4">
          <div>
            <p className="text-xs text-muted-foreground">{t("average")}</p>
            <p className="font-display text-5xl font-semibold tabular-nums">{fmt.number(overview.avg, { maximumFractionDigits: 1, minimumFractionDigits: 1 })}</p>
            <Stars value={overview.avg} className="mt-1 [&_svg]:size-4" />
            <p className="mt-1 text-sm text-muted-foreground">{t("count", { count: all.length })}</p>
          </div>
          <div>
            <p className="mb-1 text-[11px] text-muted-foreground">{t("trend")}</p>
            <Sparkline values={overview.trend} color="var(--warning)" height={36} />
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <h3 className="mb-3 text-sm font-semibold">{t("distribution")}</h3>
          <ul className="space-y-2">
            {overview.dist.map((d) => (
              <li key={d.n}>
                <button type="button" onClick={() => void set({ s: d.n >= 4 ? "positive" : d.n === 3 ? "neutral" : "negative" })} className="flex w-full items-center gap-3 text-sm">
                  <span className="w-6 shrink-0 font-medium tabular-nums">{fmt.integer(d.n)}★</span>
                  <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <span className={cn("block h-full rounded-full", d.n >= 4 ? "bg-success" : d.n === 3 ? "bg-warning" : "bg-destructive")} style={{ width: `${(d.count / max) * 100}%` }} />
                  </span>
                  <span className="w-10 shrink-0 text-end text-xs text-muted-foreground tabular-nums">{fmt.integer(d.count)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <h3 className="mb-3 text-sm font-semibold">{t("byTag")}</h3>
          <ul className="space-y-2">
            {overview.tags.map((x) => (
              <li key={x.tag}>
                <button type="button" onClick={() => void set({ tag: q.tag.includes(x.tag) ? q.tag.filter((y) => y !== x.tag) : [...q.tag, x.tag] })} className={cn("flex w-full items-center justify-between gap-3 rounded-md px-2 py-1 text-sm hover:bg-muted", q.tag.includes(x.tag) && "bg-accent")}>
                  <span className="font-medium">{ttag(x.tag)}</span>
                  <span className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
                    {fmt.integer(x.count)} · <Stars value={x.avg} className="[&_svg]:size-3" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Segmented label={t("filters.all")} size="sm" value={q.s} onChange={(v) => void set({ s: v })} options={SENTIMENT.map((s) => ({ value: s, label: t(`filters.${s}`) }))} />
        <Button size="sm" variant={q.open ? "default" : "outline"} className="h-8 rounded-full" aria-pressed={q.open} onClick={() => void set({ open: !q.open })}>
          <MessageSquareDashed />
          {t("filters.unanswered")}
          {overview.unanswered ? <span className="rounded-full bg-background/25 px-1.5 text-xs tabular-nums">{fmt.integer(overview.unanswered)}</span> : null}
        </Button>
        <FilterPopover label={t("filters.tag")} icon={<Tag className="size-3.5" />} value={q.tag} onChange={(v) => void set({ tag: v as ReviewTag[] })} options={TAGS.map((x) => ({ value: x, label: ttag(x), count: all.filter((r) => r.tags.includes(x)).length }))} />
        <FilterPopover label={t("filters.source")} icon={<Globe className="size-3.5" />} value={q.source} onChange={(v) => void set({ source: v as (typeof SOURCES)[number][] })} options={SOURCES.map((x) => ({ value: x, label: t(`source.${x}`), count: all.filter((r) => r.source === x).length }))} />
        <span className="ms-auto text-xs text-muted-foreground">{t("count", { count: rows.length })}</span>
      </div>

      {rows.length ? (
        <div className="grid gap-3 lg:grid-cols-2">
          {rows.slice(0, limit).map((r) => (
            <ReviewCard key={r.id} r={r} />
          ))}
        </div>
      ) : (
        <p className="rounded-lg bg-muted px-4 py-8 text-center text-sm text-muted-foreground">{t("empty")}</p>
      )}
      {rows.length > limit ? (
        <div className="mt-4 flex justify-center">
          <Button variant="outline" onClick={() => setLimit((n) => n + 20)}>
            {fmt.integer(Math.min(20, rows.length - limit))} +
          </Button>
        </div>
      ) : null}
    </>
  );
}
