"use client";

import { AlarmClock, CalendarClock, CheckCircle2, ChevronRight, FileWarning, Flame, PackageMinus, ReceiptText, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { toneClasses } from "@/components/domain/status-chip";
import { useFigures } from "@/features/reports/ui/use-figures";
import { useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useDb, useNow } from "@/store/hooks";
import { attentionItems, type AttentionKind } from "../attention";
import { WidgetCard } from "../widget-card";

const icons: Record<AttentionKind, LucideIcon> = {
  late: Flame,
  lowStock: PackageMinus,
  bill: ReceiptText,
  reservations: CalendarClock,
  invoices: FileWarning,
  clockIn: AlarmClock,
};

/** Row E: what needs a manager now, each with the one action that deals with it. */
export function NeedsAttention() {
  const t = useTranslations("dashboard.attention");
  const f = useFigures();
  const l = useL();
  const now = useNow(30_000);
  const db = useDb((d) => d);
  const items = useMemo(() => attentionItems(db, now, l.t, l.name), [db, now, l]);
  const list = (names: string[]) => names.map((n) => f.fmt.digits(n)).join(l.fa ? "، " : ", ");

  return (
    <WidgetCard
      title={
        <span className="flex items-center gap-2">
          {t("title")}
          {items.length ? <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-chip-danger px-1.5 text-[11px] font-semibold text-chip-danger-foreground tabular-nums">{f.count(items.length)}</span> : null}
        </span>
      }
      csv={() => [[t("csv.alert"), t("csv.count"), t("csv.detail")], ...items.map((x) => [t(`${x.kind}.title`, { count: x.count }), x.count, x.names.join(" / ")])]}
      csvName="needs-attention"
      flush
    >
      {items.length === 0 ? (
        <div className="grid flex-1 place-items-center px-5 py-8 text-center">
          <span>
            <CheckCircle2 className="mx-auto size-8 text-success" />
            <span className="mt-2 block text-sm font-medium">{t("clear")}</span>
            <span className="block text-xs text-muted-foreground">{t("clearHint")}</span>
          </span>
        </div>
      ) : (
        <ul className="flex flex-col px-2 pb-2" aria-live="polite">
          {items.map((x) => {
            const Icon = icons[x.kind];
            return (
              <li key={x.kind}>
                <Link href={x.href} className="group flex items-start gap-3 rounded-md px-3 py-2.5 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-primary/40">
                  <span className={cn("mt-0.5 grid size-7 shrink-0 place-items-center rounded-md", toneClasses[x.tone])}>
                    <Icon className="size-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.8125rem] leading-snug font-medium">{t(`${x.kind}.title`, { count: x.count })}</span>
                    <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">
                      {x.kind === "invoices" && x.amount !== undefined
                        ? t("invoices.detail", { amount: f.money(x.amount) })
                        : x.kind === "clockIn" && x.at
                          ? t("clockIn.detail", { names: list(x.names), time: f.fmt.time(x.at) })
                          : x.kind === "reservations" && x.at
                            ? t("reservations.detail", { time: f.fmt.time(x.at) })
                            : list(x.names)}
                    </span>
                    <span className="mt-1 inline-flex items-center gap-0.5 text-xs font-medium text-primary-ink group-hover:underline">
                      {t(`${x.kind}.action`)}
                      <ChevronRight className="size-3 rtl:-scale-x-100" />
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </WidgetCard>
  );
}
