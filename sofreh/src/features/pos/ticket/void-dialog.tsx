"use client";

import { Ban } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { create } from "zustand";
import { confirmWithPin } from "@/components/domain/confirm";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { mutate } from "@/mock/api";
import type { OrderLine } from "@/mock/types";
import { voidSentLine } from "@/store/actions/pos";
import { useOperator, useRegisterId } from "../use-pos";
import { useTicketActions } from "../use-ticket-actions";

const REASONS = ["wrongOrder", "changedMind", "quality", "kitchenError", "other"] as const;

export const useVoid = create<{ line: OrderLine | null; open: (line: OrderLine | null) => void }>((set) => ({ line: null, open: (line) => set({ line }) }));

/** Voiding a line that is already in the kitchen: a reason, then a manager's PIN. */
export function VoidDialog() {
  const t = useTranslations("pos.void");
  const tc = useTranslations("common");
  const l = useL();
  const { line, open } = useVoid();
  const registerId = useRegisterId();
  const op = useOperator();
  const { failed } = useTicketActions();
  const [reason, setReason] = useState<(typeof REASONS)[number]>("wrongOrder");
  const [other, setOther] = useState("");

  const go = async () => {
    if (!line) return;
    const text = reason === "other" ? other.trim() || t("reasons.other") : t(`reasons.${reason}`);
    const name = l.t(line.nameSnapshot);
    open(null);
    const r = await confirmWithPin({ title: t("pinTitle", { name }), description: t("pinDescription", { reason: text }), pin: true, destructive: true });
    if (!r.ok) return;
    try {
      await mutate("pos.void", (d) => voidSentLine(d, registerId, line.id, text, op.staff?.id ?? "st-sara", r.approvedBy));
      toast.success(t("done", { name }));
    } catch (e) {
      failed(e);
    }
  };

  return (
    <Dialog
      open={!!line}
      onOpenChange={(o) => {
        if (!o) open(null);
        setReason("wrongOrder");
        setOther("");
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{line ? t("title", { name: l.t(line.nameSnapshot) }) : ""}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <div role="radiogroup" aria-label={t("reasonLabel")} className="grid gap-2 sm:grid-cols-2">
          {REASONS.map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={reason === r}
              onClick={() => setReason(r)}
              className={cn("min-h-12 rounded-lg border px-3 text-start text-sm font-medium transition-colors", reason === r ? "border-transparent bg-accent text-accent-foreground ring-[1.5px] ring-primary-ink" : "bg-card hover:bg-muted")}
            >
              {t(`reasons.${r}`)}
            </button>
          ))}
        </div>
        {reason === "other" ? <Input autoFocus value={other} onChange={(e) => setOther(e.target.value)} className="h-11" placeholder={t("reasonLabel")} maxLength={80} /> : null}
        <DialogFooter>
          <Button variant="outline" size="xl" onClick={() => open(null)}>
            {tc("actions.cancel")}
          </Button>
          <Button variant="destructive" size="xl" onClick={go}>
            <Ban />
            {t("next")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
