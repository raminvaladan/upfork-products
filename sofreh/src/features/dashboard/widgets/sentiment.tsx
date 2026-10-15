"use client";

import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { Sparkline } from "@/components/charts/sparkline";
import { Skeleton } from "@/components/ui/skeleton";
import { useFigures } from "@/features/reports/ui/use-figures";
import { Link } from "@/i18n/navigation";
import { DAY } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { Review } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { useDashboard } from "../dashboard-data";
import { WidgetCard } from "../widget-card";

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("relative inline-flex", className)} aria-hidden>
      <span className="flex text-muted-foreground/30">
        {Array.from({ length: 5 }, (_, i) => (
          <Star key={i} className="size-3.5 fill-current" />
        ))}
      </span>
      <span className="absolute inset-y-0 start-0 flex overflow-hidden text-chart-1" style={{ width: `${(value / 5) * 100}%` }}>
        {Array.from({ length: 5 }, (_, i) => (
          <Star key={i} className="size-3.5 shrink-0 fill-current" />
        ))}
      </span>
    </span>
  );
}

/** Reviews in the window: average, 5→1 distribution, a daily trend and the latest three. */
export function sentimentOf(reviews: Record<string, Review>, from: number, to: number) {
  const list = Object.values(reviews).filter((r) => {
    const t = new Date(r.at).getTime();
    return t >= from && t < to;
  });
  const dist = [0, 0, 0, 0, 0];
  for (const r of list) dist[r.rating - 1]++;
  const avg = list.length ? list.reduce((a, r) => a + r.rating, 0) / list.length : 0;
  const days = Math.max(1, Math.round((to - from) / DAY));
  const sums = new Array<number>(days).fill(0);
  const counts = new Array<number>(days).fill(0);
  for (const r of list) {
    const i = Math.min(days - 1, Math.floor((new Date(r.at).getTime() - from) / DAY));
    sums[i] += r.rating;
    counts[i]++;
  }
  // Rolling 7-day average, so a quiet day doesn't drag the line to zero.
  const trend = sums.map((_, i) => {
    let s = 0;
    let c = 0;
    for (let j = Math.max(0, i - 6); j <= i; j++) {
      s += sums[j];
      c += counts[j];
    }
    return c ? s / c : avg;
  });
  const latest = [...list].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 3);
  return { count: list.length, avg, dist, trend, latest };
}

/** Row E: guest sentiment — average with stars, distribution, a 30-day trend and the latest reviews. */
export function Sentiment() {
  const t = useTranslations("dashboard.sentiment");
  const tt = useTranslations("data.reviewTag");
  const f = useFigures();
  const now = useNow(60_000);
  const reviews = useDb((d) => d.reviews);
  const { rs, historyReady } = useDashboard();
  const long = rs.range.to - rs.range.from >= 7 * DAY - 3_600_000;
  const to = Math.min(rs.range.to, now + 1);
  const from = long ? rs.range.from : to - 30 * DAY;
  const s = useMemo(() => sentimentOf(reviews, from, to), [reviews, from, to]);
  const maxDist = Math.max(1, ...s.dist);

  return (
    <WidgetCard
      title={t("title")}
      description={long ? t("descriptionRange", { count: s.count }) : t("description", { count: s.count })}
      report="customers"
      footer={t("allReviews")}
      footerHref="/reviews"
      loading={!historyReady}
      skeleton={<Skeleton className="min-h-60 flex-1" />}
      csv={() => [[t("csv.stars"), t("csv.reviews")], ...[5, 4, 3, 2, 1].map((n) => [n, s.dist[n - 1]])]}
      csvName="guest-sentiment"
    >
      <div className="flex items-center gap-4">
        <div className="shrink-0">
          <p className="font-display text-[2.25rem] leading-none font-semibold tabular-nums">{f.one(s.avg)}</p>
          <Stars value={s.avg} className="mt-1.5" />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          {[5, 4, 3, 2, 1].map((n) => (
            <div key={n} className="flex items-center gap-2 text-[11px] text-muted-foreground tabular-nums">
              <span className="w-2.5 text-center">{f.count(n)}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full bg-chart-1" style={{ width: `${(s.dist[n - 1] / maxDist) * 100}%`, opacity: 0.45 + n * 0.11 }} />
              </span>
              <span className="w-7 text-end">{f.count(s.dist[n - 1])}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3" title={t("trend")}>
        <Sparkline values={s.trend} height={34} color="var(--chart-1)" />
        <p className="mt-0.5 text-[11px] text-muted-foreground">{t("trend")}</p>
      </div>
      <ul className="mt-3 flex flex-col divide-y">
        {s.latest.map((r) => (
          <li key={r.id} className="py-2.5 first:pt-0 last:pb-0">
            <div className="flex items-center gap-2 text-xs">
              <span className="truncate font-medium">{r.authorName}</span>
              <Stars value={r.rating} />
              <span className="ms-auto shrink-0 text-muted-foreground">{f.fmt.relative(r.at, now)}</span>
            </div>
            {r.comment ? (
              <p className="mt-1 line-clamp-2 text-[0.8125rem] text-foreground/90" dir={r.locale === "fa" ? "rtl" : "ltr"}>
                {r.comment}
              </p>
            ) : null}
            {r.tags.length ? (
              <p className="mt-1.5 flex flex-wrap gap-1">
                {r.tags.map((tag) => (
                  <span key={tag} className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                    {tt(tag)}
                  </span>
                ))}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
      {!s.latest.length ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          {t("empty")} <Link href="/reviews" className="text-primary-ink hover:underline">{t("allReviews")}</Link>
        </p>
      ) : null}
    </WidgetCard>
  );
}
