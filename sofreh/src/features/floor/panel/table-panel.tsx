"use client";

/**
 * The table panel (side sheet, ?table=<id>): status, party, server (reassign), time seated, the open check
 * with per-course status, every action the table allows, today's bookings for it, and notes.
 */
import { Clock3, Receipt, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { useCan } from "@/components/domain/can";
import { ElapsedTimer } from "@/components/domain/elapsed";
import { Money } from "@/components/domain/money";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { TableStatusChip } from "@/components/domain/status-chip";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useFormat, useL } from "@/hooks/use-format";
import type { DiningTable } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { isOccupied, waitersOnShift } from "../selectors";
import { useFloorActions } from "../use-floor-actions";
import { PanelActions } from "./panel-actions";
import { PanelOrder } from "./panel-order";
import { PanelTimeline } from "./panel-timeline";

export function TablePanel({ tableId, onClose, onPick }: { tableId: string | null; onClose: () => void; onPick: () => void }) {
  const table = useDb((d) => (tableId ? d.tables[tableId] : undefined));
  return (
    <Sheet open={!!table} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side="right"
        className="w-full gap-0 p-0 outline-none sm:max-w-[440px]"
        tabIndex={-1}
        onOpenAutoFocus={(e) => {
          // Focus the panel itself, not the first control (a focus ring on the server picker reads as "edit me").
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus();
        }}
      >{table ? <PanelBody table={table} onPick={onPick} /> : null}</SheetContent>
    </Sheet>
  );
}

function Fact({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-lg border bg-card px-3 py-2">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="mt-0.5 truncate text-base font-semibold tabular-nums">{children}</div>
    </div>
  );
}

function PanelBody({ table, onPick }: { table: DiningTable; onPick: () => void }) {
  const t = useTranslations("floor.panel");
  const tshape = useTranslations("data.tableShape");
  const fmt = useFormat();
  const l = useL();
  const { can } = useCan();
  const canAct = can("floor", "edit");
  const zone = useDb((d) => d.zones[table.zoneId]);
  const order = useDb((d) => (table.currentOrderId ? d.orders[table.currentOrderId] : undefined));
  const staff = useDb((d) => d.staff);
  const schedule = useDb((d) => d.schedule);
  const now = useNow(60_000);
  const actions = useFloorActions();
  const busy = isOccupied(table) && !table.mergedInto;
  const server = table.serverId ? staff[table.serverId] : undefined;
  const waiters = [...new Set([...(now ? waitersOnShift({ staff, schedule }, now) : []), ...(table.serverId ? [table.serverId] : [])])].map((id) => staff[id]).filter(Boolean);
  const [note, setNote] = useState(table.note ?? "");

  return (
    <>
      <SheetHeader className="gap-1 border-b px-5 pt-5 pb-4">
        <div className="flex items-center gap-3 pe-8">
          <SheetTitle className="font-display text-2xl font-semibold tabular-nums">{fmt.digits(table.code)}</SheetTitle>
          <TableStatusChip status={table.status} />
        </div>
        <SheetDescription>
          {l.t(zone?.name)} · {tshape(table.shape)} · {t("seatsLine", { seats: table.seats, min: table.minParty, max: table.maxParty })}
        </SheetDescription>
      </SheetHeader>
      <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
        {busy ? (
          <div className="grid grid-cols-3 gap-2">
            <Fact icon={<Users className="size-3.5" />} label={t("guests")}>
              {fmt.integer(table.guests ?? 0)}
            </Fact>
            <Fact icon={<Clock3 className="size-3.5" />} label={t("seated")}>
              <ElapsedTimer since={table.seatedAt} warn={60} late={90} format="minutes" />
            </Fact>
            <Fact icon={<Receipt className="size-3.5" />} label={t("check")}>
              {order ? <Money value={order.totals.total} compact={order.totals.total >= 100_000} /> : "—"}
            </Fact>
          </div>
        ) : null}

        {busy || table.serverId ? (
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              {server ? <PersonAvatar name={server.name} seed={server.id} size="sm" /> : null}
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{t("server")}</p>
                <p className="truncate text-sm font-medium">{server ? l.name(server) : t("noServer")}</p>
              </div>
            </div>
            {canAct ? (
              <Select value={table.serverId ?? ""} onValueChange={(id) => void actions.assignServer(table.id, id, l.name(staff[id]))}>
                <SelectTrigger size="sm" className="w-44" aria-label={t("transferServer")}>
                  <SelectValue placeholder={t("transferServer")} />
                </SelectTrigger>
                <SelectContent>
                  {waiters.map((w) => (
                    <SelectItem key={w.id} value={w.id}>
                      {l.name(w)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
          </div>
        ) : null}

        <PanelActions t={table} order={busy ? order : undefined} canAct={canAct} canPos={can("pos", "view")} onPick={onPick} />

        {order && busy ? <PanelOrder key={order.id} order={order} canAct={canAct} /> : null}

        <PanelTimeline tableId={table.id} />

        <section className="space-y-2">
          <label htmlFor="table-note" className="text-sm font-semibold">
            {t("notes")}
          </label>
          <Textarea id="table-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("notesPlaceholder")} rows={3} disabled={!canAct} className="resize-none" />
          {canAct && note.trim() !== (table.note ?? "") ? (
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setNote(table.note ?? "")}>
                {t("notesReset")}
              </Button>
              <Button size="sm" onClick={() => void actions.saveNote(table.id, note)}>
                {t("notesSave")}
              </Button>
            </div>
          ) : null}
        </section>
      </div>
    </>
  );
}
