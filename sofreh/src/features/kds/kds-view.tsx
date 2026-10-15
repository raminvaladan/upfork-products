"use client";

import { X } from "lucide-react";
import { MotionConfig } from "motion/react";
import { useTranslations } from "next-intl";
import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useCan } from "@/components/domain/can";
import { Button } from "@/components/ui/button";
import { useFormat, useL } from "@/hooks/use-format";
import { useDb } from "@/store/hooks";
import { AllDayPanel } from "./all-day-panel";
import { chime } from "./chime";
import { EmptyKitchen } from "./empty-kitchen";
import { ExpoView, expoOrder } from "./expo-view";
import { GridView } from "./grid-view";
import { KotPreview } from "./kot";
import { LanesView } from "./lanes-view";
import { ALL, allDayCounts, EXPO, lanes, ticketHasItem, views, type KdsView as View, type Ticket } from "./model";
import { SettingsSheet } from "./settings-sheet";
import { TicketActionsProvider, useActionsImpl } from "./ticket-actions";
import type { CardCommon } from "./ticket-slot";
import { TopBar } from "./top-bar";
import { useBumpKeys } from "./use-bump-keys";
import { useKdsData } from "./use-kds-data";
import { useKdsPrefs } from "./use-kds-prefs";
import { useNewTickets } from "./use-new-tickets";

/** The kitchen display: station pills, live stats, and the tickets as lanes, a grid or the expo pass. */
export function KdsView() {
  const t = useTranslations("kds");
  const l = useL();
  const fmt = useFormat();
  const [{ station: rawStation, view }, setQuery] = useQueryStates(
    { station: parseAsString.withDefault(ALL), view: parseAsStringLiteral(views).withDefault("lanes") },
    { history: "replace" },
  );
  const stations = useDb((d) => d.stations);
  const station = rawStation === ALL || stations[rawStation] ? rawStation : ALL;
  const dataStation = view === "expo" ? EXPO : station;
  const data = useKdsData(dataStation);
  const items = data.items;
  const { can } = useCan();
  const editable = can("kitchen", "edit");
  const { sound, allDay, set: setPrefs } = useKdsPrefs();

  const [holds, setHolds] = useState<Record<string, number>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [printId, setPrintId] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [announce, setAnnounce] = useState("");

  // A fully struck ticket waits HOLD_MS in Cooking (with Undo) before it moves to Ready.
  useEffect(() => {
    const until = Object.values(holds);
    if (!until.length) return;
    const id = window.setTimeout(
      () => setHolds((h) => Object.fromEntries(Object.entries(h).filter(([, u]) => u > Date.now()))),
      Math.max(0, Math.min(...until) - Date.now()) + 30,
    );
    return () => window.clearTimeout(id);
  }, [holds]);

  const hold = useCallback((orderId: string, until: number | null) => {
    setHolds((h) => {
      const next = { ...h };
      if (until) next[orderId] = until;
      else delete next[orderId];
      return next;
    });
  }, []);
  const act = useActionsImpl({ station: dataStation, hold, select: setSelectedId, print: setPrintId });

  const { display, holding } = useMemo(() => {
    const held = new Set<string>();
    const list = data.tickets.map((tk) => {
      if (tk.lane !== "ready" || !holds[tk.id]) return tk;
      held.add(tk.id);
      return { ...tk, lane: "cooking" as const };
    });
    return { display: list, holding: held as ReadonlySet<string> };
  }, [data.tickets, holds]);

  const shown = useMemo(
    () => (highlight ? display.filter((tk) => ticketHasItem(tk.order, dataStation, items, highlight)) : display),
    [display, highlight, dataStation, items],
  );
  const ordered = useMemo<Ticket[]>(() => {
    if (view === "expo") return expoOrder(shown);
    if (view === "grid") return shown;
    return lanes.flatMap((ln) => shown.filter((tk) => tk.lane === ln));
  }, [shown, view]);
  const indexOf = useMemo(() => new Map(ordered.slice(0, 9).map((tk, i) => [tk.id, i + 1])), [ordered]);
  const visible = useMemo(() => new Set(shown.map((tk) => tk.id)) as ReadonlySet<string>, [shown]);
  const allDayRows = useMemo(
    () => (allDay ? allDayCounts(display, items, dataStation) : []),
    [allDay, display, items, dataStation],
  );

  const stationName = station === ALL ? t("stations.all") : l.t(stations[station]?.name);
  const tables = useDb((d) => d.tables);
  const onNew = useCallback(
    (added: Ticket[]) => {
      if (sound) chime("ticket");
      const tk = added[added.length - 1];
      const where = tk.order.tableIds?.[0] ? (tables[tk.order.tableIds[0]]?.code ?? "") : (tk.order.guestName ?? "");
      setAnnounce(
        added.length > 1
          ? t("announce.many", { count: added.length })
          : t("announce.one", { number: fmt.digits(tk.order.number), where }),
      );
    },
    [sound, tables, t, fmt],
  );
  const fresh = useNewTickets(display, dataStation, onNew);
  useBumpKeys({
    ordered,
    selectedId,
    setSelected: setSelectedId,
    act,
    station: dataStation,
    view,
    enabled: !settingsOpen && !printId,
  });

  const common: CardCommon = useMemo(
    () => ({ station: dataStation, editable, selectedId, holding, fresh, indexOf, highlight, visible }),
    [dataStation, editable, selectedId, holding, fresh, indexOf, highlight, visible],
  );

  const onStation = (s: string) => {
    setHighlight(null);
    if (s === EXPO) void setQuery({ station: EXPO, view: "expo" });
    else void setQuery({ station: s, view: view === "expo" ? "lanes" : view });
  };
  const onView = (v: View) => void setQuery({ view: v, station: v !== "expo" && station === EXPO ? ALL : station });
  const highlightName = highlight ? allDayRows.find((r) => r.key === highlight)?.name : undefined;

  return (
    <TicketActionsProvider value={act}>
      <MotionConfig reducedMotion="user">
        <div className="flex h-svh flex-col">
          <h1 className="sr-only">{t("title")}</h1>
          <TopBar
            station={view === "expo" ? EXPO : station}
            onStation={onStation}
            view={view}
            onView={onView}
            counts={data.counts}
            stations={stations}
            tickets={display}
            onSettings={() => setSettingsOpen(true)}
          />
          {highlight ? (
            <div className="flex items-center gap-2 px-4 pb-2">
              <span className="bg-accent text-accent-foreground inline-flex h-10 items-center gap-2 rounded-full ps-4 pe-1 text-[0.95em] font-medium">
                {t("allDay.filtering", { item: l.t(highlightName) })}
                <Button
                  size="icon-sm"
                  variant="ghost"
                  className="rounded-full"
                  aria-label={t("allDay.showAll")}
                  onClick={() => setHighlight(null)}
                >
                  <X />
                </Button>
              </span>
            </div>
          ) : null}
          <main className="flex min-h-0 flex-1 gap-3 px-4 pb-4">
            <div className="min-w-0 flex-1">
              {!shown.length ? (
                <EmptyKitchen station={dataStation} stationName={stationName} filtered={!!highlight} />
              ) : view === "expo" ? (
                <ExpoView tickets={shown} common={common} />
              ) : view === "grid" ? (
                <GridView tickets={shown} common={common} />
              ) : (
                <LanesView tickets={shown} common={common} />
              )}
            </div>
            {allDay && view !== "expo" ? (
              <AllDayPanel
                rows={allDayRows}
                stationName={stationName}
                active={highlight}
                onPick={setHighlight}
                onClose={() => setPrefs({ allDay: false })}
              />
            ) : null}
          </main>
          <p className="sr-only" role="status" aria-live="assertive">
            {announce}
          </p>
        </div>
      </MotionConfig>
      <SettingsSheet open={settingsOpen} onOpenChange={setSettingsOpen} />
      <KotPreview
        order={printId ? data.orders[printId] : undefined}
        station={dataStation}
        onClose={() => setPrintId(null)}
      />
    </TicketActionsProvider>
  );
}
