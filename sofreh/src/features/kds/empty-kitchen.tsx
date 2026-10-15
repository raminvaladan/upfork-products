"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { Illustration } from "@/components/media/illustration";
import { useFormat } from "@/hooks/use-format";
import { dateKey, dayStart, iso } from "@/lib/time";
import { useDb, useNow } from "@/store/hooks";
import { averageTicketMinutes, EXPO, ALL } from "./model";

/** "All caught up": the sleeping bell over an out-of-focus kitchen pass, with today's average ticket time. */
export function EmptyKitchen({
  station,
  stationName,
  filtered,
}: {
  station: string;
  stationName: string;
  filtered?: boolean;
}) {
  const t = useTranslations("kds.empty");
  const fmt = useFormat();
  const now = useNow(30_000);
  const orders = useDb((d) => d.orders);
  const items = useDb((d) => d.items);
  const todayIso = now ? iso(dayStart(dateKey(now))) : "";
  const avg = useMemo(
    () => (todayIso ? averageTicketMinutes(orders, items, station === EXPO ? ALL : station, todayIso) : null),
    [orders, items, station, todayIso],
  );
  return (
    <div className="relative isolate grid h-full min-h-[24rem] place-items-center overflow-hidden rounded-xl border">
      <div className="kds-backdrop -z-10" aria-hidden>
        <i className="lamp" />
        <i className="lamp" />
        <i className="lamp" />
        <i className="rail" />
        <i className="shelf" />
        <i className="steam" />
      </div>
      <div className="flex flex-col items-center px-6 text-center" role="status">
        <Illustration name="sleeping-bell" size={190} />
        <h2 className="font-display mt-4 text-[2.4em] leading-tight font-semibold">
          {filtered ? t("filteredTitle") : t("title")}
        </h2>
        <p className="text-muted-foreground mt-2 max-w-xl text-[1.1em] text-balance">
          {filtered ? t("filteredBody") : t("body", { station: stationName })}
        </p>
        {avg !== null && !filtered ? (
          <p className="bg-card/80 ring-border mt-6 inline-flex items-baseline gap-2 rounded-full px-5 py-2.5 ring-1 backdrop-blur">
            <span className="text-muted-foreground text-[0.95em]">{t("average")}</span>
            <span className="text-success-ink text-[1.5em] font-bold tabular-nums">{fmt.duration(avg)}</span>
          </p>
        ) : null}
      </div>
    </div>
  );
}
