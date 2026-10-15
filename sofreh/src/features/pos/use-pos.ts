"use client";

import type { Draft } from "immer";
import { useMemo } from "react";
import { can, canSpecial } from "@/lib/permissions";
import { DEMO_USER_ID } from "@/mock/seed/people-data";
import type { Action, PosDraft, Resource, SpecialPermission } from "@/mock/types";
import { blankDraft, draftIdFor, editDraft } from "@/store/actions/pos";
import { commit } from "@/store/db";
import { useDb, useNow } from "@/store/hooks";
import { useUi } from "@/store/ui";
import { priceDraft } from "./lib/draft-math";

export const useRegisterId = () => useUi((s) => s.registerId) || "reg-1";

const EMPTY_AT = "1970-01-01T00:00:00.000Z";

/** The register's open ticket (a blank one until the first change). */
export function useDraft(): PosDraft {
  const registerId = useRegisterId();
  const draft = useDb((d) => d.drafts[draftIdFor(registerId)]);
  return useMemo(() => draft ?? blankDraft(registerId, EMPTY_AT), [draft, registerId]);
}

/** Changes the open ticket at once (no latency): synced to every tab and the customer display. */
export function editTicket(registerId: string, fn: (dr: Draft<PosDraft>) => void) {
  commit((d) => editDraft(d, registerId, fn), { label: "pos.draft" });
}

/** The ticket's totals from the pricing engine, plus the linked order (when the ticket was sent). */
export function useTicketPrice(draft: PosDraft) {
  const items = useDb((d) => d.items);
  const promotions = useDb((d) => d.promotions);
  const settings = useDb((d) => d.settings);
  const order = useDb((d) => (draft.orderId ? d.orders[draft.orderId] : undefined));
  // Promotions follow the clock (happy hour starts and ends): re-price once a minute.
  const now = useNow(60_000);
  const minute = Math.floor(now / 60_000);
  const paid = order?.totals.paid ?? 0;
  const price = useMemo(() => priceDraft({ items, promotions, settings }, draft, minute * 60_000, paid), [items, promotions, settings, draft, minute, paid]);
  return { ...price, order };
}

/** Who is on the register (PIN switch) and what their role — or the demo "view as" role — may do. */
export function useOperator() {
  const staffId = useUi((s) => s.staffId) ?? DEMO_USER_ID;
  const viewAs = useUi((s) => s.viewAs);
  const staff = useDb((d) => d.staff[staffId] ?? d.staff[DEMO_USER_ID]);
  const roles = useDb((d) => d.roles);
  const role = (viewAs && roles[viewAs]) || (staff ? roles[staff.roleId] : undefined);
  return useMemo(
    () => ({
      staff,
      role,
      can: (resource: Resource, action: Action = "view") => can(role, resource, action),
      special: (perm: SpecialPermission) => canSpecial(role, perm),
    }),
    [staff, role],
  );
}
