"use client";

import { ArrowLeft, Ban, PackageCheck, Printer, Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Guard, useCan } from "@/components/domain/can";
import { confirmDialog } from "@/components/domain/confirm";
import { EmptyState } from "@/components/domain/empty-state";
import { Money } from "@/components/domain/money";
import { MoneyInput } from "@/components/domain/money-input";
import { Ready } from "@/components/domain/ready";
import { PrintPreview } from "@/components/print/print-preview";
import { usePageCrumb } from "@/components/shell/breadcrumbs";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useFormat, useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { PurchaseOrder } from "@/mock/types";
import { useDb, useHistory } from "@/store/hooks";
import { IngredientIcon, useQty } from "./inv-bits";
import { poReceivedTotal, poTotal } from "./lib";
import { PoStatusChip } from "./po-bits";
import { PoDocument } from "./po-document";

export function PoPage({ id }: { id: string }) {
  return (
    <Ready fallback={<Skeleton className="h-[32rem] w-full" />}>
      <Guard resource="purchasing">
        <Body id={id} />
      </Guard>
    </Ready>
  );
}

const STEPS = ["draft", "sent", "received"] as const;

function Body({ id }: { id: string }) {
  const t = useTranslations("inventory.po.detail");
  const tw = useTranslations("inventory.po.wizard");
  const ti = useTranslations("inventory");
  const tp = useTranslations("data.poStatus");
  const fmt = useFormat();
  const l = useL();
  const qty = useQty();
  const { can } = useCan();
  const po = useDb((d) => d.purchaseOrders[id]);
  const history = useHistory(!po);
  const supplier = useDb((d) => (po ? d.suppliers[po.supplierId] : undefined));
  const ingredients = useDb((d) => d.ingredients);
  const staff = useDb((d) => d.staff);
  const [receiving, setReceiving] = useState(false);
  const [printing, setPrinting] = useState(false);
  usePageCrumb(po?.code ?? null);

  if (!po) {
    if (history !== "ready") return <Skeleton className="h-[32rem] w-full" />;
    return (
      <EmptyState
        illustration="clipboard"
        title={t("notFound")}
        action={
          <Button asChild variant="outline">
            <Link href="/inventory/purchase-orders">{t("back")}</Link>
          </Button>
        }
      />
    );
  }
  const edit = can("purchasing", "edit");
  const at = po.status === "received" ? 2 : po.status === "sent" || po.status === "partial" ? 1 : 0;
  const by = staff[po.createdBy];

  return (
    <div className="space-y-5">
      <Button asChild variant="ghost" size="sm" className="-ms-2 text-muted-foreground">
        <Link href="/inventory/purchase-orders">
          <ArrowLeft className="rtl:-scale-x-100" />
          {t("back")}
        </Link>
      </Button>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-[1.75rem] font-semibold tracking-tight" dir="ltr">
              {po.code}
            </h1>
            <PoStatusChip status={po.status} />
          </div>
          {supplier ? (
            <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span className="grid size-6 place-items-center rounded text-[9px] font-bold text-white" style={{ background: supplier.color }}>
                {supplier.monogram}
              </span>
              <span className="font-medium text-foreground">{l.t(supplier.name)}</span>
              <span>· {t("expectedAt", { date: fmt.date(po.expectedAt, "medium") })}</span>
              {po.sentAt ? <span>· {t("sentAt", { date: fmt.dateTime(po.sentAt) })}</span> : null}
              {by ? <span>· {t("createdBy", { name: l.name(by) })}</span> : null}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {edit && po.status === "draft" ? (
            <Button
              onClick={async () => {
                try {
                  await api.purchasing.send(po.id, "email");
                  toast.success(tw("sent", { code: po.code, supplier: l.t(supplier?.name) }));
                } catch {
                  toast.error(ti("failed"));
                }
              }}
            >
              <Send className="rtl:-scale-x-100" />
              {t("send")}
            </Button>
          ) : null}
          {edit && (po.status === "sent" || po.status === "partial") ? (
            <Button onClick={() => setReceiving(true)}>
              <PackageCheck />
              {t("receive")}
            </Button>
          ) : null}
          <Button variant="outline" onClick={() => setPrinting(true)}>
            <Printer />
            {t("print")}
          </Button>
          {edit && po.status !== "received" && po.status !== "cancelled" ? (
            <Button
              variant="ghost"
              className="text-destructive hover:text-destructive"
              onClick={async () => {
                if (!(await confirmDialog({ title: t("cancelTitle", { code: po.code }), description: t("cancelBody"), destructive: true, confirmLabel: t("cancel") }))) return;
                await api.purchasing.cancel(po.id);
                toast.success(t("cancelled", { code: po.code }));
              }}
            >
              <Ban />
              {t("cancel")}
            </Button>
          ) : null}
        </div>
      </div>

      {po.status !== "cancelled" ? (
        <ol className="grid max-w-xl grid-cols-3 gap-2">
          {STEPS.map((s, i) => (
            <li key={s} className="space-y-1">
              <span className={cn("block h-1.5 rounded-full", i <= at ? "bg-success" : po.status === "partial" && i === 2 ? "bg-warning" : "bg-border")} />
              <span className={cn("text-xs", i <= at ? "font-medium" : "text-muted-foreground")}>{tp(i === 2 && po.status === "partial" ? "partial" : s)}</span>
            </li>
          ))}
        </ol>
      ) : null}

      <div className="overflow-hidden rounded-lg border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 text-start font-medium">{ti("stock.columns.ingredient")}</th>
              <th className="px-3 py-2.5 text-end font-medium">{t("ordered")}</th>
              <th className="px-3 py-2.5 text-end font-medium">{t("received")}</th>
              <th className="px-3 py-2.5 text-end font-medium">{t("cost")}</th>
              <th className="px-4 py-2.5 text-end font-medium">{t("total")}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {po.lines.map((x) => {
              const ing = ingredients[x.ingredientId];
              const got = x.receivedQty ?? 0;
              return (
                <tr key={x.ingredientId}>
                  <td className="px-4 py-2.5">
                    <span className="flex items-center gap-2.5">
                      {ing ? <IngredientIcon category={ing.category} size="sm" /> : null}
                      <span className="font-medium">{l.t(ing?.name)}</span>
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-end tabular-nums">{ing ? qty(x.qty, ing.unit) : x.qty}</td>
                  <td className={cn("px-3 py-2.5 text-end tabular-nums", got > 0 && got < x.qty * 0.98 ? "text-warning-ink" : got > 0 ? "text-success-ink" : "text-muted-foreground")}>{got > 0 && ing ? qty(got, ing.unit) : "—"}</td>
                  <td className="px-3 py-2.5 text-end">
                    <Money value={x.unitCost} />
                  </td>
                  <td className="px-4 py-2.5 text-end font-medium">
                    <Money value={Math.round(x.qty * x.unitCost)} />
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="border-t bg-muted/30">
            <tr>
              <td colSpan={4} className="px-4 py-3 text-end font-semibold">
                {t("total")}
              </td>
              <td className="px-4 py-3 text-end text-base font-semibold">
                <Money value={poTotal(po)} />
                {po.status === "partial" ? (
                  <span className="block text-xs font-normal text-muted-foreground">
                    {t("received")} <Money value={poReceivedTotal(po)} />
                  </span>
                ) : null}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      {po.notes ? <p className="rounded-lg bg-muted px-4 py-3 text-sm">{po.notes}</p> : null}

      <ReceiveDialog po={po} open={receiving} onOpenChange={setReceiving} />
      <PrintPreview open={printing} onOpenChange={setPrinting} title={`${t("document")} · ${po.code}`} paper="a4">
        <PoDocument po={po} />
      </PrintPreview>
    </div>
  );
}

function ReceiveDialog({ po, open, onOpenChange }: { po: PurchaseOrder; open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useTranslations("inventory.po.detail");
  const ti = useTranslations("inventory");
  const tu = useTranslations("common.units");
  const l = useL();
  const ingredients = useDb((d) => d.ingredients);
  const remaining = (x: PurchaseOrder["lines"][number]) => Math.max(0, +(x.qty - (x.receivedQty ?? 0)).toFixed(3));
  const [got, setGot] = useState<Record<string, { qty: string; cost: number }>>({});
  const [busy, setBusy] = useState(false);
  const value = (x: PurchaseOrder["lines"][number]) => got[x.ingredientId] ?? { qty: String(remaining(x)), cost: x.unitCost };

  const submit = async () => {
    const lines = po.lines.map((x) => ({ ingredientId: x.ingredientId, qty: Math.max(0, Number(value(x).qty) || 0), unitCost: value(x).cost })).filter((x) => x.qty > 0);
    if (!lines.length) return;
    setBusy(true);
    try {
      await api.purchasing.receive(po.id, lines);
      const full = po.lines.every((x) => (x.receivedQty ?? 0) + (lines.find((y) => y.ingredientId === x.ingredientId)?.qty ?? 0) >= x.qty * 0.98);
      toast.success(full ? t("doneFull", { code: po.code }) : t("donePart", { code: po.code }));
      setGot({});
      onOpenChange(false);
    } catch {
      toast.error(ti("failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("receiveTitle", { code: po.code })}</DialogTitle>
          <DialogDescription>{t("receiveBody")}</DialogDescription>
        </DialogHeader>
        <div className="max-h-[50vh] overflow-y-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-start font-medium">{ti("stock.columns.ingredient")}</th>
                <th className="w-32 px-2 py-2 text-start font-medium">{t("actualQty")}</th>
                <th className="w-36 px-2 py-2 text-start font-medium">{t("actualCost")}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {po.lines
                .filter((x) => remaining(x) > 0)
                .map((x) => {
                  const ing = ingredients[x.ingredientId];
                  const v = value(x);
                  return (
                    <tr key={x.ingredientId}>
                      <td className="px-3 py-2">
                        <span className="block font-medium">{l.t(ing?.name)}</span>
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                          {t("ordered")} {remaining(x)} {ing ? tu(ing.unit) : ""}
                        </span>
                      </td>
                      <td className="px-2 py-2">
                        <div className="flex items-center gap-1">
                          <Input type="number" min={0} step="any" dir="ltr" className="h-8 w-20" value={v.qty} onChange={(e) => setGot((g) => ({ ...g, [x.ingredientId]: { ...v, qty: e.target.value } }))} aria-label={t("actualQty")} />
                          <span className="text-xs text-muted-foreground">{ing ? tu(ing.unit) : ""}</span>
                        </div>
                      </td>
                      <td className="px-2 py-2">
                        <MoneyInput size="sm" value={v.cost} onChange={(c) => setGot((g) => ({ ...g, [x.ingredientId]: { ...v, cost: c ?? 0 } }))} aria-label={t("actualCost")} />
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
        <DialogFooter className="gap-2 sm:justify-between">
          <Button variant="ghost" onClick={() => setGot({})}>
            {t("receiveAll")}
          </Button>
          <Button onClick={() => void submit()} disabled={busy}>
            <PackageCheck />
            {t("confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
