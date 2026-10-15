"use client";

import { ArrowDownRight, ArrowRight, ArrowUpRight, Minus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { Sparkline } from "@/components/charts/sparkline";
import { Guard } from "@/components/domain/can";
import { Ready } from "@/components/domain/ready";
import { PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrderIndex } from "@/features/analytics/use-analytics";
import { useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { dateKey, dayStart } from "@/lib/time";
import { cn } from "@/lib/utils";
import { useDb, useHistory, useNow } from "@/store/hooks";
import { REPORT_GROUPS, reportIcon, reportKey, type ReportSlug } from "./catalog";
import { hubFigures, type HubFigure } from "./hub-figures";
import { slotTime } from "@/features/dashboard/widgets/pulse-data";
import { useFigures } from "./ui/use-figures";

export function ReportsHub() {
  return (
    <Ready fallback={<HubSkeleton />}>
      <Guard resource="reports">
        <Hub />
      </Guard>
    </Ready>
  );
}

function Hub() {
  const t = useTranslations("reports");
  const history = useHistory(true);
  const idx = useOrderIndex();
  const now = useNow(60_000);
  const items = useDb((d) => d.items);
  const payments = useDb((d) => d.payments);
  const movements = useDb((d) => d.movements);
  const waste = useDb((d) => d.waste);
  const ingredients = useDb((d) => d.ingredients);
  const today = dayStart(dateKey(now)).getTime();
  const figures = useMemo(() => (history === "ready" ? hubFigures(idx, { items, payments, movements, waste, ingredients }, today) : null), [history, idx, items, payments, movements, waste, ingredients, today]);

  return (
    <div className="pb-6">
      <PageHeader title={t("hub.title")} description={t("hub.description")} />
      <div className="space-y-8">
        {REPORT_GROUPS.map((g) => (
          <section key={g.key} aria-labelledby={`group-${g.key}`}>
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 id={`group-${g.key}`} className="text-[0.9375rem] font-semibold">
                {t(`hub.groups.${g.key}`)}
              </h2>
              <span className="text-xs text-muted-foreground">{t("hub.last7")}</span>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {g.slugs.map((slug) => (
                <li key={slug}>
                  <HubCard slug={slug} figure={figures?.[slug]} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function HubCard({ slug, figure }: { slug: ReportSlug; figure?: HubFigure }) {
  const t = useTranslations("reports");
  const f = useFigures();
  const l = useL();
  const items = useDb((d) => d.items);
  const staff = useDb((d) => d.staff);
  const key = reportKey(slug);
  const Icon = reportIcon[slug];
  const value = (x: HubFigure) => {
    switch (x.kind) {
      case "money":
        return f.short(x.value);
      case "count":
        return f.count(x.value);
      case "pct":
        return f.pct(x.value, 1);
      case "minutes":
        return f.minutes(x.value);
      case "hour":
        return f.fmt.digits(slotTime(x.value));
      case "item":
        return x.ref ? l.t(items[x.ref]?.name) : "—";
      case "staff":
        return x.ref ? l.name(staff[x.ref]) : "—";
    }
  };
  const flat = figure?.delta !== undefined && Math.abs(figure.delta) < 0.005;
  const good = figure?.delta === undefined ? null : figure.invert ? figure.delta < 0 : figure.delta > 0;
  return (
    <Link
      href={`/reports/${slug}`}
      className="group flex h-full flex-col rounded-lg border bg-card p-5 shadow-xs outline-none transition-[box-shadow,border-color] hover:border-primary/40 hover:shadow-sm focus-visible:ring-[3px] focus-visible:ring-primary/30"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          <Icon className="size-5" />
        </span>
        <div className="min-w-0">
          <h3 className="font-semibold">{t(`list.${key}.title`)}</h3>
          <p className="mt-0.5 line-clamp-2 text-[0.8125rem] text-muted-foreground">{t(`list.${key}.description`)}</p>
        </div>
      </div>
      <div className="mt-4 flex items-end justify-between gap-4 border-t pt-4">
        <div className="min-w-0">
          <p className="text-[11px] text-muted-foreground">{t(`list.${key}.headline`)}</p>
          {figure ? (
            <p className="truncate font-display text-xl leading-tight font-semibold tabular-nums">{value(figure)}</p>
          ) : (
            <Skeleton className="mt-1 h-6 w-24" />
          )}
          <p className="mt-0.5 flex min-h-4 items-center gap-1 text-[11px]">
            {figure?.delta !== undefined ? (
              <span className={cn("inline-flex items-center gap-0.5 font-semibold tabular-nums", flat ? "text-muted-foreground" : good ? "text-success-ink dark:text-success" : "text-destructive-ink")}>
                {flat ? <Minus className="size-3" /> : figure.delta > 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
                {f.fmt.signedPercent(figure.delta, Math.abs(figure.delta) < 0.1 ? 1 : 0)}
              </span>
            ) : null}
            {figure?.delta !== undefined ? <span className="text-muted-foreground">{t("hub.vsPrev")}</span> : null}
          </p>
        </div>
        <div className="w-24 shrink-0">{figure ? <Sparkline values={figure.spark} height={34} /> : <Skeleton className="h-8 w-full" />}</div>
      </div>
      <span className="mt-3 inline-flex items-center gap-1 text-[0.8125rem] font-medium text-primary-ink opacity-80 group-hover:opacity-100">
        {t("hub.open")}
        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
      </span>
    </Link>
  );
}

function HubSkeleton() {
  return (
    <div className="pb-6" aria-busy>
      <div className="mb-6 space-y-2">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-4 w-80" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-52 rounded-lg" />
        ))}
      </div>
    </div>
  );
}
