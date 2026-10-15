"use client";

import { History, Undo2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useFormat, useL } from "@/hooks/use-format";
import { useDb, useNow } from "@/store/hooks";
import { seesAll } from "./model";
import { useTicketActions } from "./ticket-actions";
import { channelIcon } from "./ticket-header";
import { useKdsPrefs, type BumpedEntry } from "./use-kds-prefs";

/** The last ten tickets bumped from this screen (this station, or the pass), each one tap from coming back. */
export function recentBumped(list: BumpedEntry[], station: string): BumpedEntry[] {
  return list.filter((b) => b.station === station || (seesAll(station) && seesAll(b.station))).slice(0, 10);
}

export function RecallMenu({ station }: { station: string }) {
  const t = useTranslations("kds.recall");
  const fmt = useFormat();
  const l = useL();
  const act = useTicketActions();
  const [open, setOpen] = useState(false);
  const bumped = useKdsPrefs((s) => s.bumped);
  const orders = useDb((d) => d.orders);
  const tables = useDb((d) => d.tables);
  const stations = useDb((d) => d.stations);
  const now = useNow(15_000);
  const list = recentBumped(bumped, station);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className="h-12 px-4">
          <History className="size-5" />
          <span className="max-lg:sr-only">{t("button")}</span>
          {list.length ? (
            <span className="bg-muted rounded-full px-1.5 text-xs font-bold tabular-nums">
              {fmt.integer(list.length)}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[22rem] p-0">
        <div className="border-b px-4 py-3">
          <p className="font-semibold">{t("title")}</p>
          <p className="text-muted-foreground text-sm">{t("hint")}</p>
        </div>
        {list.length ? (
          <ul className="max-h-[60vh] overflow-y-auto p-1.5">
            {list.map((b) => {
              const o = orders[b.orderId];
              if (!o) return null;
              const Icon = channelIcon[o.channel];
              const where = o.tableIds?.[0] ? tables[o.tableIds[0]]?.code : o.guestName;
              return (
                <li key={b.key} className="hover:bg-muted flex items-center gap-3 rounded-md px-2.5 py-2">
                  <span className="font-mono text-lg font-bold tabular-nums">{fmt.digits(`#${o.number}`)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 truncate text-sm font-medium">
                      <Icon className="text-muted-foreground size-3.5 shrink-0" aria-hidden />
                      <bdi className="truncate">{where}</bdi>
                    </span>
                    <span className="text-muted-foreground block text-xs">
                      {t(b.via === "served" ? "handedOn" : "cleared", {
                        station: seesAll(b.station) ? t("pass") : l.t(stations[b.station]?.name),
                      })}
                      {now ? ` · ${fmt.relative(b.at, now)}` : ""}
                    </span>
                  </span>
                  <Button
                    size="lg"
                    variant="secondary"
                    onClick={() => {
                      act.recallBumped(b);
                      setOpen(false);
                    }}
                  >
                    <Undo2 className="rtl:-scale-x-100" />
                    {t("action")}
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-muted-foreground px-4 py-8 text-center text-sm">{t("empty")}</p>
        )}
      </PopoverContent>
    </Popover>
  );
}
