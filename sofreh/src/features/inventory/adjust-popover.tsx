"use client";

import { Diff } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Segmented } from "@/components/ui/segmented";
import { useL } from "@/hooks/use-format";
import { api } from "@/mock/api";
import type { Ingredient } from "@/mock/types";
import { useQty } from "./inv-bits";

type Reason = "receive" | "waste" | "count";

/**
 * Quick ± on a stock row: received (adds), waste (takes off) or a count correction (type what's actually there,
 * the difference is booked).
 */
export function AdjustPopover({ ing }: { ing: Ingredient }) {
  const t = useTranslations("inventory.stock.adjust");
  const tc = useTranslations("common.units");
  const ti = useTranslations("inventory");
  const l = useL();
  const qty = useQty();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<Reason>("receive");
  const [value, setValue] = useState("");
  const [note, setNote] = useState("");
  const n = Number(value.replace(",", "."));
  const valid = value.trim() !== "" && Number.isFinite(n) && n >= 0 && (reason !== "waste" || n <= ing.onHand);
  const delta = reason === "receive" ? n : reason === "waste" ? -n : n - ing.onHand;

  const apply = async () => {
    if (!valid || (reason !== "count" && n === 0)) return;
    try {
      if (reason === "receive") await api.stock.receive(ing.id, n, { note: note || undefined });
      else if (reason === "waste") await api.inventory.waste({ ingredientId: ing.id, qty: n, reason: "spoiled", note: note || undefined });
      else await api.stock.adjust(ing.id, delta, "count", note || undefined);
      toast.success(t("done", { name: l.t(ing.name), delta: qty(delta, ing.unit, { sign: true }) }));
      setOpen(false);
      setValue("");
      setNote("");
    } catch {
      toast.error(ti("failed"));
    }
  };

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setValue(reason === "count" ? String(ing.onHand) : "");
      }}
    >
      <PopoverTrigger asChild>
        <Button size="icon-sm" variant="outline" aria-label={t("label")} onClick={(e) => e.stopPropagation()}>
          <Diff />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-3" onClick={(e) => e.stopPropagation()}>
        <p className="text-sm font-semibold">{t("title", { name: l.t(ing.name) })}</p>
        <Segmented
          label={t("reason")}
          size="sm"
          fill
          value={reason}
          onChange={(r) => {
            setReason(r);
            setValue(r === "count" ? String(ing.onHand) : "");
          }}
          options={[
            { value: "receive", label: t("receive") },
            { value: "waste", label: t("waste") },
            { value: "count", label: t("count") },
          ]}
        />
        <div className="space-y-1.5">
          <Label htmlFor={`adj-${ing.id}`}>
            {t("qty")} ({tc(ing.unit)})
          </Label>
          <Input id={`adj-${ing.id}`} value={value} onChange={(e) => setValue(e.target.value)} inputMode="decimal" dir="ltr" autoFocus onKeyDown={(e) => e.key === "Enter" && void apply()} aria-invalid={value !== "" && !valid} />
          {valid && delta !== 0 ? <p className={delta > 0 ? "text-xs text-success-ink" : "text-xs text-destructive"}>{qty(delta, ing.unit, { sign: true })}</p> : null}
        </div>
        <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("note")} aria-label={t("note")} />
        <Button className="w-full" size="sm" disabled={!valid || delta === 0} onClick={() => void apply()}>
          {t("apply")}
        </Button>
      </PopoverContent>
    </Popover>
  );
}
