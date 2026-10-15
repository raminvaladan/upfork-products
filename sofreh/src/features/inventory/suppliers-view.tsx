"use client";

import { ClipboardList, ClipboardPlus, Clock3, Mail, Phone, Star } from "lucide-react";
import { parseAsString, useQueryState } from "nuqs";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { Guard, useCan } from "@/components/domain/can";
import { Money } from "@/components/domain/money";
import { Ready } from "@/components/domain/ready";
import { StockStatusChip } from "@/components/domain/status-chip";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useFormat, useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { DAY } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { Supplier } from "@/mock/types";
import { useDb, useHistory, useNow } from "@/store/hooks";
import { IngredientIcon, useQty } from "./inv-bits";
import { isOpenPo, poReceivedTotal, poTotal, stockState } from "./lib";
import { PoStatusChip } from "./po-bits";
import { PageSkeleton } from "./stock-view";

export function SuppliersView() {
  return (
    <Ready fallback={<PageSkeleton />}>
      <Guard resource="purchasing">
        <Body />
      </Guard>
    </Ready>
  );
}

function useSupplierStats() {
  const now = useNow(60_000);
  const history = useHistory(true);
  const pos = useDb((d) => d.purchaseOrders);
  const ingredients = useDb((d) => d.ingredients);
  return useMemo(() => {
    const m = new Map<string, { open: number; spend: number; items: number; low: number }>();
    const get = (id: string) => m.get(id) ?? (m.set(id, { open: 0, spend: 0, items: 0, low: 0 }), m.get(id)!);
    for (const p of Object.values(pos)) {
      const s = get(p.supplierId);
      if (isOpenPo(p)) s.open++;
      if (p.receivedAt && now - new Date(p.receivedAt).getTime() <= 30 * DAY) s.spend += poReceivedTotal(p);
    }
    for (const i of Object.values(ingredients)) {
      const s = get(i.supplierId);
      s.items++;
      if (i.onHand < i.min) s.low++;
    }
    return { stats: m, loading: history !== "ready" };
  }, [pos, ingredients, now, history]);
}

function Body() {
  const t = useTranslations("inventory.suppliers");
  const td = useTranslations("data.ingredientCategory");
  const l = useL();
  const { special } = useCan();
  const [open, setOpen] = useQueryState("supplier", parseAsString.withOptions({ history: "replace", scroll: false }));
  const suppliers = useDb((d) => d.suppliers);
  const { stats, loading } = useSupplierStats();
  const selected = open ? suppliers[open] : undefined;

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Object.values(suppliers).map((s) => {
          const st = stats.get(s.id);
          return (
            <li key={s.id}>
              <button type="button" onClick={() => void setOpen(s.id)} className="flex h-full w-full flex-col gap-4 rounded-xl border bg-card p-4 text-start shadow-xs transition-shadow outline-none hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-primary/30">
                <div className="flex items-start gap-3">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl text-base font-bold text-white shadow-sm" style={{ background: s.color }}>
                    {s.monogram}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-lg font-semibold rtl:font-bold">{l.t(s.name)}</p>
                    <p className="truncate text-sm text-muted-foreground">{s.contactName}</p>
                  </div>
                  <Rating value={s.rating} />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {s.categories.map((c) => (
                    <span key={c} className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px]">
                      <IngredientIcon category={c} size="sm" className="size-4 rounded-sm [&_svg]:size-2.5" />
                      {td(c)}
                    </span>
                  ))}
                </div>
                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t pt-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <Clock3 className="size-3.5" />
                    {t("lead", { count: s.leadDays })}
                  </span>
                  <span className={cn("inline-flex items-center gap-1.5", (st?.open ?? 0) > 0 ? "font-medium text-info-ink" : "text-muted-foreground")}>
                    <ClipboardList className="size-3.5" />
                    {t("openPos", { count: st?.open ?? 0 })}
                  </span>
                  {special("view_costs") ? (
                    <span className="ms-auto text-end">
                      <span className="block text-[10px] text-muted-foreground">{t("spend")}</span>
                      <span className="text-sm font-semibold">{loading ? "…" : <Money value={st?.spend ?? 0} compact />}</span>
                    </span>
                  ) : null}
                </div>
              </button>
            </li>
          );
        })}
      </ul>
      <Sheet open={!!selected} onOpenChange={(o) => !o && void setOpen(null)}>
        <SheetContent className="w-full gap-0 p-0 sm:max-w-lg">{selected ? <SupplierDetail s={selected} /> : null}</SheetContent>
      </Sheet>
    </>
  );
}

function Rating({ value }: { value: number }) {
  const t = useTranslations("inventory.suppliers");
  const fmt = useFormat();
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-chip-warning px-2 py-0.5 text-xs font-semibold text-chip-warning-foreground" title={t("rating", { rating: fmt.number(value, { maximumFractionDigits: 1 }) })}>
      <Star className="size-3 fill-current" />
      {fmt.number(value, { maximumFractionDigits: 1 })}
    </span>
  );
}

function SupplierDetail({ s }: { s: Supplier }) {
  const t = useTranslations("inventory.suppliers");
  const fmt = useFormat();
  const l = useL();
  const qty = useQty();
  const { can } = useCan();
  const now = useNow(60_000);
  const ingredients = useDb((d) => d.ingredients);
  const pos = useDb((d) => d.purchaseOrders);
  const items = Object.values(ingredients).filter((i) => i.supplierId === s.id);
  const orders = Object.values(pos)
    .filter((p) => p.supplierId === s.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <div className="flex h-full min-h-0 flex-col">
      <SheetHeader className="border-b pe-12">
        <div className="flex items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl text-base font-bold text-white" style={{ background: s.color }}>
            {s.monogram}
          </span>
          <div className="min-w-0 flex-1">
            <SheetTitle className="font-display text-xl">{l.t(s.name)}</SheetTitle>
            <SheetDescription>
              {s.contactName} · {t("lead", { count: s.leadDays })}
            </SheetDescription>
          </div>
          <Rating value={s.rating} />
        </div>
        <div className="flex flex-wrap gap-2">
          {can("purchasing", "create") ? (
            <Button size="sm" asChild>
              <Link href={`/inventory/purchase-orders?new=1&supplier=${s.id}`}>
                <ClipboardPlus />
                {t("newPo")}
              </Link>
            </Button>
          ) : null}
          <Button size="sm" variant="outline" asChild>
            <a href={`tel:${s.phone.replace(/\s/g, "")}`}>
              <Phone />
              <span dir="ltr">{s.phone}</span>
            </a>
          </Button>
          <Button size="sm" variant="outline" asChild>
            <a href={`mailto:${s.email}`}>
              <Mail />
              {t("email")}
            </a>
          </Button>
        </div>
      </SheetHeader>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
        <section>
          <h3 className="mb-2 text-sm font-semibold">{t("items", { count: items.length })}</h3>
          <ul className="divide-y rounded-lg border">
            {items.map((i) => (
              <li key={i.id}>
                <Link href={`/inventory?ingredient=${i.id}`} className="flex items-center gap-3 px-3 py-2 hover:bg-muted/50">
                  <IngredientIcon category={i.category} size="sm" />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{l.t(i.name)}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{qty(i.onHand, i.unit)}</span>
                  <StockStatusChip status={stockState(i, now)} size="sm" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3 className="mb-2 text-sm font-semibold">{t("history")}</h3>
          {orders.length ? (
            <ul className="divide-y rounded-lg border">
              {orders.slice(0, 10).map((p) => (
                <li key={p.id}>
                  <Link href={`/inventory/purchase-orders/${p.id}`} className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-muted/50">
                    <span className="font-mono font-semibold" dir="ltr">
                      {p.code}
                    </span>
                    <span className="text-xs text-muted-foreground">{fmt.date(p.createdAt, "monthDay")}</span>
                    <span className="ms-auto">
                      <Money value={poTotal(p)} className="font-medium" />
                    </span>
                    <PoStatusChip status={p.status} size="sm" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">{t("noOrders")}</p>
          )}
        </section>
      </div>
    </div>
  );
}
