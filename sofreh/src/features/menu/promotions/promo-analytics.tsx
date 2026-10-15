"use client";

import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useFormat, useL } from "@/hooks/use-format";
import { dateKey, dayStart, DAY } from "@/lib/time";
import type { Promotion } from "@/mock/types";
import { useDb, useHistory, useNow } from "@/store/hooks";
import { promoStats, ticketWithWithout } from "../lib/promo";

const DAYS = 60;

/** Redemptions over the last 60 days and the average ticket with vs without the promotion. */
export function PromoAnalytics({ promo, onClose }: { promo: Promotion | null; onClose: () => void }) {
  const t = useTranslations("menu.promotions.analytics");
  const l = useL();
  return (
    <Sheet open={!!promo} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 p-0 sm:max-w-lg">
        <SheetHeader className="border-b px-6 py-4">
          <SheetTitle className="text-lg">{promo ? l.t(promo.name) : ""}</SheetTitle>
          <SheetDescription>{t("body", { days: DAYS })}</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-6 py-5">{promo ? <Body promo={promo} /> : null}</div>
      </SheetContent>
    </Sheet>
  );
}

function Body({ promo }: { promo: Promotion }) {
  const t = useTranslations("menu.promotions.analytics");
  const fmt = useFormat();
  const rtl = useLocale() === "fa";
  const history = useHistory();
  const orders = useDb((d) => d.orders);
  const now = useNow(60_000);
  const stats = useMemo(() => promoStats(orders).get(promo.id), [orders, promo.id]);
  const ticket = useMemo(() => ticketWithWithout(orders, promo.id), [orders, promo.id]);
  const series = useMemo(() => {
    if (!now) return [];
    const today = dayStart(dateKey(now)).getTime();
    return Array.from({ length: DAYS }, (_, i) => {
      const at = today - (DAYS - 1 - i) * DAY;
      const day = stats?.byDay.get(dateKey(at));
      return { day: fmt.date(at, "monthDay"), uses: day?.uses ?? 0 };
    });
  }, [now, stats, fmt]);
  const config: ChartConfig = { uses: { label: t("redemptions"), color: "var(--chart-1)" } };

  if (history !== "ready")
    return (
      <div className="space-y-4" aria-busy>
        <p className="text-sm text-muted-foreground">{t("loading")}</p>
        <div className="grid grid-cols-3 gap-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
        <Skeleton className="h-48" />
      </div>
    );

  const lift = ticket.without ? ticket.with / ticket.without - 1 : 0;
  const max = Math.max(ticket.with, ticket.without, 1);
  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-3 gap-3">
        {[
          { k: "uses", v: fmt.integer(stats?.uses ?? 0) },
          { k: "discount", v: fmt.money(stats?.discount ?? 0, { compact: true }) },
          { k: "sales", v: fmt.money(stats?.sales ?? 0, { compact: true }) },
        ].map((x) => (
          <div key={x.k} className="rounded-lg border bg-card px-3 py-2.5">
            <dt className="text-xs text-muted-foreground">{t(x.k)}</dt>
            <dd className="text-lg font-semibold tabular-nums">{x.v}</dd>
          </div>
        ))}
      </dl>
      <section>
        <h3 className="mb-2 text-sm font-semibold">{t("redemptions")}</h3>
        {stats?.uses ? (
          <ChartContainer config={config} className="aspect-auto h-48 w-full">
            <BarChart data={series} margin={{ left: 0, right: 0, top: 4 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} interval={13} reversed={rtl} tickMargin={6} />
              <YAxis tickLine={false} axisLine={false} width={28} allowDecimals={false} orientation={rtl ? "right" : "left"} tickFormatter={(v: number) => fmt.integer(v)} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
              <Bar dataKey="uses" fill="var(--color-uses)" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ChartContainer>
        ) : (
          <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">{t("none")}</p>
        )}
        <table className="sr-only">
          <caption>{t("redemptions")}</caption>
          <tbody>
            {series.map((s) => (
              <tr key={s.day}>
                <td>{s.day}</td>
                <td>{s.uses}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section>
        <h3 className="mb-1 text-sm font-semibold">{t("ticket")}</h3>
        <p className="mb-3 text-xs text-muted-foreground">{t("ticketBody")}</p>
        {ticket.withCount ? (
          <div className="space-y-2.5">
            {[
              { k: "with", v: ticket.with, n: ticket.withCount, tone: "bg-primary" },
              { k: "without", v: ticket.without, n: ticket.withoutCount, tone: "bg-muted-foreground/40" },
            ].map((x) => (
              <div key={x.k}>
                <div className="mb-1 flex justify-between text-xs">
                  <span>{t(x.k, { n: fmt.integer(x.n) })}</span>
                  <span className="font-semibold tabular-nums">{fmt.money(x.v)}</span>
                </div>
                <div className="h-2.5 rounded-full bg-muted">
                  <div className={`h-full rounded-full ${x.tone}`} style={{ width: `${(x.v / max) * 100}%` }} />
                </div>
              </div>
            ))}
            <p className={lift >= 0 ? "text-sm font-medium text-success-ink" : "text-sm font-medium text-destructive-ink"}>{t("lift", { pct: fmt.signedPercent(lift, 1) })}</p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{t("noTicket")}</p>
        )}
      </section>
    </div>
  );
}
