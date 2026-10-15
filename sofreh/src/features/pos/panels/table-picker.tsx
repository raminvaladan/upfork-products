"use client";

import { Armchair, Combine, Receipt } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { NumberStepper } from "@/components/domain/number-stepper";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { DiningTable } from "@/mock/types";
import { draftIdFor, startTableDraft } from "@/store/actions/pos";
import { commit, getDb } from "@/store/db";
import { useDb } from "@/store/hooks";
import { usePosUi } from "../state";
import { editTicket, useDraft, useRegisterId } from "../use-pos";
import { useTicketActions } from "../use-ticket-actions";
import { MiniFloor, tableState } from "./mini-floor";

/** The table picker: the live room in select mode, guests, and pushing tables together. */
export function TablePicker() {
  const open = usePosUi((s) => s.panel === "tables");
  const set = usePosUi((s) => s.set);
  const t = useTranslations("pos.tables");
  return (
    <Dialog open={open} onOpenChange={(o) => !o && set({ panel: null })}>
      <DialogContent className="flex h-[min(760px,calc(100svh-2rem))] max-w-[calc(100vw-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl">
        <DialogHeader className="border-b px-5 py-4 pe-14">
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        {open ? <Picker /> : null}
      </DialogContent>
    </Dialog>
  );
}

function Picker() {
  const t = useTranslations("pos.tables");
  const l = useL();
  const fmt = useFormat();
  const draft = useDraft();
  const registerId = useRegisterId();
  const set = usePosUi((s) => s.set);
  const { autoName } = useTicketActions();
  const tablesById = useDb((d) => d.tables);
  const zonesById = useDb((d) => d.zones);
  const elementsById = useDb((d) => d.floorElements);
  const orders = useDb((d) => d.orders);
  const tables = useMemo(() => Object.values(tablesById), [tablesById]);
  const zones = useMemo(() => Object.values(zonesById), [zonesById]);
  const elements = useMemo(() => Object.values(elementsById), [elementsById]);
  const [zone, setZone] = useState("all");
  const [selected, setSelected] = useState<string[]>(draft.orderId ? [] : draft.tableIds);
  const [merge, setMerge] = useState(draft.tableIds.length > 1);
  const first = selected[0] ? tablesById[selected[0]] : undefined;
  const [guests, setGuests] = useState(draft.guests || 2);
  const busy = first && tableState(first) === "busy" ? first : undefined;
  const busyOrder = busy?.currentOrderId ? orders[busy.currentOrderId] : undefined;
  const candidates = useMemo(() => (merge && first && !busy ? selected.flatMap((id) => tablesById[id]?.mergeableWith ?? []).filter((id) => !selected.includes(id) && tablesById[id] && tableState(tablesById[id]) === "free") : []), [merge, first, busy, selected, tablesById]);
  const seats = selected.reduce((s, id) => s + (tablesById[id]?.seats ?? 0), 0);

  const viewBox = useMemo(() => {
    const z = zonesById[zone];
    if (!z) return "20 20 1560 960";
    const xs = z.outline.map((p) => p.x);
    const ys = z.outline.map((p) => p.y);
    return `${Math.min(...xs) - 20} ${Math.min(...ys) - 20} ${Math.max(...xs) - Math.min(...xs) + 40} ${Math.max(...ys) - Math.min(...ys) + 40}`;
  }, [zone, zonesById]);

  const pick = (tb: DiningTable) => {
    const state = tableState(tb);
    if (state === "busy") {
      setSelected([tb.id]);
      setMerge(false);
      return;
    }
    if (merge && candidates.includes(tb.id)) return setSelected([...selected, tb.id]);
    setSelected(selected.length === 1 && selected[0] === tb.id ? [] : [tb.id]);
    if (tb.guests) setGuests(tb.guests);
    else setGuests((g) => Math.min(Math.max(g, tb.minParty), tb.maxParty));
  };

  const confirm = (counter = false) => {
    const active = getDb().drafts[draftIdFor(registerId)];
    const name = active ? autoName(active) : "";
    if (counter) editTicket(registerId, (dr) => void (dr.tableIds = []));
    else if (busy) {
      commit((d) => startTableDraft(d, registerId, busy.id, name), { label: "pos.draft" });
      if (busyOrder) toast.success(t("opened", { number: busyOrder.number }));
    } else if (draft.orderId) {
      commit((d) => startTableDraft(d, registerId, selected[0], name), { label: "pos.draft" });
      editTicket(registerId, (dr) => Object.assign(dr, { tableIds: selected, guests }));
    } else editTicket(registerId, (dr) => Object.assign(dr, { channel: "dine_in", tableIds: selected, guests }));
    set({ panel: null });
  };

  const legend = [
    ["free", "border-2 border-success bg-card"],
    ["busy", "bg-chip-warning border border-warning"],
    ["reserved", "border-2 border-dashed border-info bg-card"],
    ["off", "bg-muted"],
  ] as const;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
        {[{ id: "all", name: t("all") }, ...zones.map((z) => ({ id: z.id, name: l.t(z.name) }))].map((z) => (
          <button key={z.id} type="button" onClick={() => setZone(z.id)} aria-pressed={zone === z.id} className={cn("h-10 rounded-full border px-3.5 text-sm font-medium", zone === z.id ? "border-primary-ink bg-accent text-accent-foreground" : "bg-card hover:bg-muted")}>
            {z.name}
          </button>
        ))}
        <div className="ms-auto hidden items-center gap-3 text-xs text-muted-foreground lg:flex">
          {legend.map(([k, c]) => (
            <span key={k} className="inline-flex items-center gap-1.5">
              <span className={cn("size-3 rounded-sm", c)} />
              {t(`legend.${k}`)}
            </span>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1 bg-muted/40 p-2">
        <MiniFloor tables={tables} zones={zones} elements={elements} selected={selected} candidates={candidates} onPick={pick} viewBox={viewBox} />
      </div>
      <div className="flex flex-wrap items-center gap-3 border-t bg-card px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{t("guests")}</span>
          <NumberStepper value={guests} onChange={setGuests} min={1} max={Math.max(20, seats)} size="lg" label={t("guests")} />
        </div>
        {!busy ? (
          <label className="flex min-h-12 items-center gap-2 text-sm">
            <Switch checked={merge} onCheckedChange={(v) => (setMerge(v), !v && setSelected(selected.slice(0, 1)))} disabled={!first} />
            <Combine className="size-4 text-muted-foreground" />
            <span>
              {t("merge")}
              {merge ? <span className="block text-xs text-muted-foreground">{t("mergeHint")}</span> : null}
            </span>
          </label>
        ) : null}
        <div className="ms-auto flex gap-2">
          <Button variant="ghost" size="2xl" onClick={() => confirm(true)}>
            {t("counter")}
          </Button>
          <Button size="2xl" disabled={!selected.length} onClick={() => confirm()}>
            {busy ? <Receipt /> : <Armchair />}
            {busyOrder ? t("openCheck", { number: busyOrder.number }) : selected.length > 1 ? t("useMerged", { tables: fmt.digits(selected.map((id) => tablesById[id]?.code).join(" + ")) }) : t("use", { table: first ? fmt.digits(first.code) : "" })}
          </Button>
        </div>
      </div>
    </>
  );
}
