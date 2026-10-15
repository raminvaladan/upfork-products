"use client";

import { ArrowLeft, ArrowRight, CalendarDays, Check, Mail, MessageCircle, Plus, Send, Star, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { DayPicker as PersianDayPicker } from "react-day-picker/persian";
import { toast } from "sonner";
import { Money } from "@/components/domain/money";
import { MoneyInput } from "@/components/domain/money-input";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Segmented } from "@/components/ui/segmented";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useFormat, useL } from "@/hooks/use-format";
import { iso, DAY } from "@/lib/time";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { Supplier } from "@/mock/types";
import { getDb } from "@/store/db";
import { useDb, useNow } from "@/store/hooks";
import { IngredientIcon, useQty } from "./inv-bits";
import { needsOrder, onOrderMap, suggestedQty } from "./lib";

type Line = { ingredientId: string; qty: number; unitCost: number };
const STEPS = ["supplier", "lines", "send"] as const;

/** Supplier → lines prefilled to reach par → send (or save a draft). Returns the new order's id. */
export function PoWizard({ supplierId: preset, ingredientId, onDone }: { supplierId?: string; ingredientId?: string; onDone: (id?: string) => void }) {
  const t = useTranslations("inventory.po.wizard");
  const ti = useTranslations("inventory");
  const fmt = useFormat();
  const l = useL();
  const qtyText = useQty();
  const tu = useTranslations("common.units");
  const now = useNow(60_000);
  const suppliers = useDb((d) => d.suppliers);
  const ingredients = useDb((d) => d.ingredients);
  const settings = useDb((d) => d.settings);
  const pos = useDb((d) => d.purchaseOrders);
  const onOrder = useMemo(() => onOrderMap(pos), [pos]);
  const [step, setStep] = useState<(typeof STEPS)[number]>(preset ? "lines" : "supplier");
  const [supplierId, setSupplierId] = useState<string | undefined>(preset);
  const [lines, setLines] = useState<Line[]>(() => (preset ? initialLines(preset) : []));
  const [expected, setExpected] = useState<number>(() => now + (preset ? (suppliers[preset]?.leadDays ?? 1) : 1) * DAY);
  const [notes, setNotes] = useState("");
  const [channel, setChannel] = useState<"email" | "whatsapp">("email");
  const [busy, setBusy] = useState(false);
  const supplier = supplierId ? suppliers[supplierId] : undefined;

  function initialLines(sid: string): Line[] {
    const low = Object.values(ingredients).filter((i) => i.supplierId === sid && (needsOrder(i, onOrder.get(i.id)) || i.id === ingredientId));
    return low.map((i) => ({ ingredientId: i.id, qty: suggestedQty(i, onOrder.get(i.id)) || (i.id === ingredientId ? Math.max(1, suggestedQty({ ...i, onHand: i.min })) : 0), unitCost: i.costPerUnit })).filter((x) => x.qty > 0);
  }
  const pick = (s: Supplier) => {
    setSupplierId(s.id);
    setLines(initialLines(s.id));
    setExpected(now + s.leadDays * DAY);
    setStep("lines");
  };
  const lowBy = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of Object.values(ingredients)) if (needsOrder(i, onOrder.get(i.id))) m.set(i.supplierId, (m.get(i.supplierId) ?? 0) + 1);
    return m;
  }, [ingredients, onOrder]);
  const total = Math.round(lines.reduce((s, x) => s + x.qty * x.unitCost, 0));
  const others = Object.values(ingredients).filter((i) => !lines.some((x) => x.ingredientId === i.id) && (!supplierId || i.supplierId === supplierId));
  const valid = lines.some((x) => x.qty > 0);

  const save = async (send: boolean) => {
    if (!supplierId || !valid) return toast.error(t("noLines"));
    setBusy(true);
    try {
      const id = await api.purchasing.create({ supplierId, lines, expectedAt: iso(expected), notes: notes.trim() || undefined });
      const code = getDb().purchaseOrders[id]?.code ?? "";
      if (send) {
        await api.purchasing.send(id, channel);
        toast.success(t("sent", { code, supplier: l.t(supplier!.name) }));
      } else toast.success(t("drafted", { code }));
      onDone(id);
    } catch {
      toast.error(ti("failed"));
    } finally {
      setBusy(false);
    }
  };

  const message = supplier
    ? t("message", {
        contact: supplier.contactName.split(" ")[0],
        restaurant: l.t(settings.storeName),
        date: fmt.date(expected, "medium"),
        lines: lines
          .filter((x) => x.qty > 0)
          .map((x) => `• ${l.t(ingredients[x.ingredientId]?.name)} — ${qtyText(x.qty, ingredients[x.ingredientId]?.unit ?? "pc")}`)
          .join("\n"),
        total: fmt.money(total),
      })
    : "";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <SheetHeader className="border-b pe-12">
        <SheetTitle className="font-display text-xl">{t("title")}</SheetTitle>
        <SheetDescription className="sr-only">{t("title")}</SheetDescription>
        <ol className="flex items-center gap-2 text-xs">
          {STEPS.map((s, i) => {
            const at = STEPS.indexOf(step);
            return (
              <li key={s} className="flex items-center gap-2">
                <span className={cn("grid size-6 place-items-center rounded-full border text-[11px] font-semibold", i < at ? "border-success bg-success text-success-foreground" : i === at ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground")}>{i < at ? <Check className="size-3" /> : fmt.integer(i + 1)}</span>
                <span className={i === at ? "font-semibold" : "text-muted-foreground"}>{t(`steps.${s}`)}</span>
                {i < STEPS.length - 1 ? <span className="h-px w-6 bg-border" /> : null}
              </li>
            );
          })}
        </ol>
      </SheetHeader>

      <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6">
        {step === "supplier" ? (
          <div className="space-y-3">
            <p className="text-sm font-medium">{t("pickSupplier")}</p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {Object.values(suppliers)
                .sort((a, b) => (lowBy.get(b.id) ?? 0) - (lowBy.get(a.id) ?? 0))
                .map((s) => (
                  <li key={s.id}>
                    <button type="button" onClick={() => pick(s)} className={cn("flex w-full items-center gap-3 rounded-lg border p-3 text-start transition-colors outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-primary/30", supplierId === s.id && "border-primary-edge bg-accent")}>
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg text-sm font-bold text-white" style={{ background: s.color }}>
                        {s.monogram}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{l.t(s.name)}</span>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Star className="size-3 fill-warning text-warning" />
                          {fmt.number(s.rating, { maximumFractionDigits: 1 })}
                        </span>
                      </span>
                      <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", (lowBy.get(s.id) ?? 0) > 0 ? "bg-chip-warning text-chip-warning-foreground" : "bg-muted text-muted-foreground")}>{t("lowCount", { count: lowBy.get(s.id) ?? 0 })}</span>
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        ) : step === "lines" && supplier ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg text-xs font-bold text-white" style={{ background: supplier.color }}>
                {supplier.monogram}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{l.t(supplier.name)}</p>
                <p className="text-xs text-muted-foreground">{t("suggested")}</p>
              </div>
            </div>
            <div className="overflow-hidden rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 text-start font-medium">{ti("stock.columns.ingredient")}</th>
                    <th className="w-28 px-2 py-2 text-start font-medium">{t("qty")}</th>
                    <th className="w-32 px-2 py-2 text-start font-medium">{t("unitCost")}</th>
                    <th className="px-3 py-2 text-end font-medium">{t("lineTotal")}</th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {lines.map((x, i) => {
                    const ing = ingredients[x.ingredientId];
                    if (!ing) return null;
                    return (
                      <tr key={x.ingredientId}>
                        <td className="px-3 py-2">
                          <span className="flex items-center gap-2">
                            <IngredientIcon category={ing.category} size="sm" />
                            <span className="min-w-0">
                              <span className="block truncate font-medium">{l.t(ing.name)}</span>
                              <span className="block text-[11px] text-muted-foreground tabular-nums">
                                {qtyText(ing.onHand, ing.unit)} / {qtyText(ing.par, ing.unit)}
                              </span>
                            </span>
                          </span>
                        </td>
                        <td className="px-2 py-2">
                          <div className="flex items-center gap-1">
                            <Input type="number" min={0} step="any" dir="ltr" className="h-8 w-20" value={x.qty} onChange={(e) => setLines((ls) => ls.map((y, k) => (k === i ? { ...y, qty: Math.max(0, Number(e.target.value) || 0) } : y)))} aria-label={t("qty")} />
                            <span className="text-xs text-muted-foreground">{tu(ing.unit)}</span>
                          </div>
                        </td>
                        <td className="px-2 py-2">
                          <MoneyInput size="sm" value={x.unitCost} onChange={(v) => setLines((ls) => ls.map((y, k) => (k === i ? { ...y, unitCost: v ?? 0 } : y)))} aria-label={t("unitCost")} />
                        </td>
                        <td className="px-3 py-2 text-end">
                          <Money value={Math.round(x.qty * x.unitCost)} className="font-medium" />
                        </td>
                        <td className="pe-2">
                          <Button size="icon-sm" variant="ghost" aria-label={t("remove")} onClick={() => setLines((ls) => ls.filter((_, k) => k !== i))}>
                            <Trash2 />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {others.length ? (
              <Select value="" onValueChange={(id) => setLines((ls) => [...ls, { ingredientId: id, qty: Math.max(suggestedQty(ingredients[id]), 1), unitCost: ingredients[id].costPerUnit }])}>
                <SelectTrigger className="w-full sm:w-72">
                  <Plus className="size-4" />
                  <SelectValue placeholder={t("addLine")} />
                </SelectTrigger>
                <SelectContent>
                  {others.map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      <IngredientIcon category={i.category} size="sm" className="size-5 rounded" />
                      {l.t(i.name)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t("expected")}</Label>
                <DateButton value={expected} onChange={setExpected} min={now} />
              </div>
              <div className="flex items-end justify-end">
                <p className="text-end">
                  <span className="block text-xs text-muted-foreground">{t("total")}</span>
                  <Money value={total} className="font-display text-2xl font-semibold" />
                </p>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="po-notes">{t("notes")}</Label>
              <Textarea id="po-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
          </div>
        ) : supplier ? (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t("channel")}</Label>
              <Segmented
                label={t("channel")}
                size="sm"
                value={channel}
                onChange={setChannel}
                options={[
                  { value: "email", label: "Email", icon: <Mail className="size-3.5" /> },
                  { value: "whatsapp", label: "WhatsApp", icon: <MessageCircle className="size-3.5" /> },
                ]}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("preview")}</Label>
              <div className="rounded-lg border bg-muted/40 p-3">
                <p className="mb-2 text-xs text-muted-foreground" dir="ltr">
                  {channel === "email" ? supplier.email : supplier.phone}
                </p>
                <p className="rounded-md bg-card px-3 py-2.5 text-sm whitespace-pre-line shadow-xs">{message}</p>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <SheetFooter className="flex-row items-center justify-between gap-2 border-t">
        {step !== "supplier" ? (
          <Button variant="ghost" onClick={() => setStep(step === "send" ? "lines" : "supplier")}>
            <ArrowLeft className="rtl:-scale-x-100" />
            {t("back")}
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          {step !== "supplier" ? (
            <Button variant="outline" disabled={busy || !valid} onClick={() => void save(false)}>
              {t("saveDraft")}
            </Button>
          ) : null}
          {step === "lines" ? (
            <Button disabled={!valid} onClick={() => setStep("send")}>
              {t("next")}
              <ArrowRight className="rtl:-scale-x-100" />
            </Button>
          ) : step === "send" ? (
            <Button disabled={busy || !valid} onClick={() => void save(true)}>
              <Send className="rtl:-scale-x-100" />
              {t("send")}
            </Button>
          ) : null}
        </div>
      </SheetFooter>
    </div>
  );
}

function DateButton({ value, onChange, min }: { value: number; onChange: (v: number) => void; min: number }) {
  const fmt = useFormat();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const selected = new Date(value);
  const pick = (d: Date | undefined) => {
    if (!d) return;
    d.setHours(10, 0, 0, 0);
    onChange(d.getTime());
    setOpen(false);
  };
  const disabled = { before: new Date(min) };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" className="w-full justify-start gap-2 font-normal">
          <CalendarDays className="text-muted-foreground" />
          {fmt.date(selected, "weekdayShort")} · {fmt.date(selected, "medium")}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-2">
        {locale === "fa" ? <PersianDayPicker mode="single" selected={selected} onSelect={pick} defaultMonth={selected} disabled={disabled} className="text-sm" /> : <Calendar mode="single" selected={selected} onSelect={pick} defaultMonth={selected} disabled={disabled} />}
      </PopoverContent>
    </Popover>
  );
}
