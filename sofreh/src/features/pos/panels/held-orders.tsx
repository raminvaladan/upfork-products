"use client";

import { Bike, PauseCircle, Play, ShoppingBag, Trash2, UtensilsCrossed } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { toast } from "sonner";
import { confirmDialog } from "@/components/domain/confirm";
import { EmptyState } from "@/components/domain/empty-state";
import { Button } from "@/components/ui/button";
import { useFormat, useL } from "@/hooks/use-format";
import type { PosDraft } from "@/mock/types";
import { discardDraft, draftIdFor, resumeDraft } from "@/store/actions/pos";
import { commit, getDb } from "@/store/db";
import { useDb, useNow } from "@/store/hooks";
import { itemCount, priceDraft } from "../lib/draft-math";
import { heldTickets } from "../selectors";
import { usePosUi } from "../state";
import { useRegisterId } from "../use-pos";
import { useTicketActions } from "../use-ticket-actions";
import { SidePanel } from "./side-panel";

const icons = { dine_in: UtensilsCrossed, takeaway: ShoppingBag, delivery: Bike, qr: UtensilsCrossed } as const;

/** Parked tickets: resume one (the open ticket is parked in its place) or discard it (with undo). */
export function HeldOrders() {
  const t = useTranslations("pos.held");
  const drafts = useDb((d) => d.drafts);
  const list = useMemo(() => heldTickets(drafts), [drafts]);
  return (
    <SidePanel id="held" title={t("title")} description={t("description")} icon={<PauseCircle className="size-5 text-primary-ink" />}>
      {list.length ? (
        <ul className="space-y-2 p-4">
          {list.map((d) => (
            <HeldRow key={d.id} draft={d} />
          ))}
        </ul>
      ) : (
        <EmptyState illustration="empty-tray" title={t("empty")} description={t("emptyHint")} />
      )}
    </SidePanel>
  );
}

function HeldRow({ draft }: { draft: PosDraft }) {
  const t = useTranslations("pos.held");
  const tc = useTranslations("common");
  const td = useTranslations("data.channel");
  const tt = useTranslations("pos.ticket");
  const l = useL();
  const fmt = useFormat();
  const now = useNow(30_000);
  const registerId = useRegisterId();
  const set = usePosUi((s) => s.set);
  const { autoName } = useTicketActions();
  const items = useDb((d) => d.items);
  const promotions = useDb((d) => d.promotions);
  const settings = useDb((d) => d.settings);
  const tables = useDb((d) => d.tables);
  const register = useDb((d) => d.registers[draft.registerId]);
  const total = useMemo(() => priceDraft({ items, promotions, settings }, draft, now).totals.total, [items, promotions, settings, draft, now]);
  const Ico = icons[draft.channel];
  const name = draft.name ?? autoName(draft);

  const resume = () => {
    const active = getDb().drafts[draftIdFor(registerId)];
    const busy = !!active && (active.lines.length > 0 || !!active.orderId);
    commit((d) => resumeDraft(d, registerId, draft.id, active ? autoName(active) : ""), { label: "pos.draft" });
    set({ panel: null });
    toast.success(t("resumed", { name }), { description: busy ? t("autoHeld") : undefined });
  };
  const discard = async () => {
    if (!(await confirmDialog({ title: t("discardTitle", { name }), destructive: true, confirmLabel: t("discard") }))) return;
    const copy = draft;
    commit((d) => discardDraft(d, draft.id), { label: "pos.draft" });
    toast(t("discarded"), { action: { label: tc("actions.undo"), onClick: () => commit((d) => void (d.drafts[copy.id] = copy), { label: "pos.draft" }) } });
  };

  return (
    <li className="rounded-xl border bg-card p-3 shadow-xs">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
          <Ico className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{name}</p>
          <p className="text-xs text-muted-foreground">
            {td(draft.channel)}
            {draft.tableIds.length ? ` · ${fmt.digits(draft.tableIds.map((id) => tables[id]?.code ?? id).join(" + "))}` : ""} · {tt("items", { count: itemCount(draft.lines) })}
          </p>
          <p className="text-xs text-muted-foreground">
            {t("ago", { time: draft.heldAt ? fmt.relative(draft.heldAt, now) : "" })} · {l.t(register?.name)}
          </p>
        </div>
        <span className="font-semibold tabular-nums">{fmt.money(total)}</span>
      </div>
      <div className="mt-3 flex gap-2">
        <Button variant="outline" size="xl" className="text-destructive-ink" onClick={() => void discard()} aria-label={t("discard")}>
          <Trash2 />
        </Button>
        <Button size="xl" className="flex-1" onClick={resume}>
          <Play />
          {t("resume")}
        </Button>
      </div>
    </li>
  );
}
