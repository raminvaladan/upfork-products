"use client";

/**
 * Every write the floor page makes, in one place: through the mock API (optimistic, with rollback on a
 * simulated failure), with a toast that names what happened and an Undo where a slip is likely
 * (moves, merges, seating the wrong table).
 */
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { toast } from "sonner";
import { api, ApiError, mutate } from "@/mock/api";
import type { Course, TableStatus } from "@/mock/types";
import * as floor from "@/store/actions/floor";
import { getDb } from "@/store/db";
import { useFormat } from "@/hooks/use-format";

export function useFloorActions() {
  const t = useTranslations("floor.toast");
  const tc = useTranslations("common");
  const fmt = useFormat();

  return useMemo(() => {
    const code = (id: string) => fmt.digits(getDb().tables[id]?.code ?? id);
    const run = async (p: Promise<unknown>) => {
      try {
        await p;
        return true;
      } catch (e) {
        if (e instanceof ApiError) toast.error(tc("demo.rolledBack"), { description: tc("demo.rolledBackHint") });
        else throw e;
        return false;
      }
    };
    const undo = (fn: () => Promise<unknown>) => ({ label: tc("actions.undo"), onClick: () => void run(fn()) });

    return {
      seat: async (id: string, guests: number, serverId?: string) => {
        if (await run(api.tables.seat(id, guests, serverId))) toast.success(t("seated", { table: code(id), n: guests }), { action: undo(() => api.tables.clean(id)) });
      },
      move: async (from: string, to: string) => {
        if (await run(api.tables.move(from, to))) toast.success(t("moved", { from: code(from), to: code(to) }), { action: undo(() => mutate("floor.moveBack", (d) => floor.moveBack(d, to, from))) });
      },
      merge: async (ids: string[]) => {
        if (await run(api.tables.merge(ids))) toast.success(t("merged", { tables: ids.map(code).join(" + ") }), { action: undo(() => api.tables.split(ids[0])) });
      },
      split: async (id: string) => {
        if (await run(api.tables.split(id))) toast.success(t("split", { table: code(id) }));
      },
      requestBill: async (id: string) => {
        if (await run(api.tables.requestBill(id))) toast.success(t("billRequested", { table: code(id) }));
      },
      clean: async (id: string) => {
        if (await run(api.tables.clean(id))) toast.success(t("cleaned", { table: code(id) }));
      },
      setStatus: async (id: string, status: TableStatus) => {
        if (await run(api.tables.setStatus(id, status))) toast.success(status === "out_of_service" ? t("outOfService", { table: code(id) }) : t("backInService", { table: code(id) }));
      },
      assignServer: async (id: string, serverId: string, name: string) => {
        if (await run(api.tables.assignServer(id, serverId))) toast.success(t("server", { table: code(id), name }));
      },
      fire: async (orderId: string, course: Course, label: string) => {
        if (await run(api.orders.fire(orderId, [course]))) toast.success(t("fired", { course: label }));
      },
      seatWaitlist: async (entryId: string, tableId: string, name: string, serverId?: string) => {
        if (await run(mutate("floor.seatWaitlist", (d) => floor.seatWaitlist(d, entryId, tableId, serverId)))) toast.success(t("seatedGuest", { name, table: code(tableId) }));
      },
      seatReservation: async (rsvId: string, name: string, tableIds?: string[], serverId?: string) => {
        const ids = tableIds ?? getDb().reservations[rsvId]?.tableIds ?? [];
        if (await run(mutate("floor.seatReservation", (d) => floor.seatReservation(d, rsvId, tableIds, serverId)))) toast.success(t("seatedGuest", { name, table: ids.map(code).join(" + ") }));
      },
      notifyWaitlist: async (entryId: string, name: string) => {
        if (await run(mutate("floor.notifyWaitlist", (d) => floor.notifyWaitlist(d, entryId)))) toast.success(tc("demo.simulatedToast", { action: t("notified", { name }) }));
      },
      saveNote: async (id: string, note: string) => {
        if (await run(mutate("floor.note", (d) => floor.setTableNote(d, id, note)))) toast.success(t("noteSaved", { table: code(id) }));
      },
      saveLayout: async (layout: floor.Layout) => run(mutate("floor.layout", (d) => floor.saveLayout(d, layout))),
    };
  }, [t, tc, fmt]);
}

export type FloorActions = ReturnType<typeof useFloorActions>;
