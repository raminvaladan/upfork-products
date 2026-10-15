"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { CircleDot, ClipboardPlus, Sparkles, Truck } from "lucide-react";
import { parseAsArrayOf, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import { DataTable } from "@/components/data-table/data-table";
import { ExportButton, SearchInput } from "@/components/data-table/toolbar";
import { Guard, useCan } from "@/components/domain/can";
import { EmptyState, NoResults } from "@/components/domain/empty-state";
import { FilterPopover } from "@/components/domain/filter-popover";
import { Money } from "@/components/domain/money";
import { Ready } from "@/components/domain/ready";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useFormat, useL } from "@/hooks/use-format";
import { useRouter } from "@/i18n/navigation";
import type { PurchaseOrder } from "@/mock/types";
import { useDb, useHistory, useNow } from "@/store/hooks";
import { isOpenPo, needsOrder, onOrderMap, poTotal } from "./lib";
import { PoStatusChip } from "./po-bits";
import { PoWizard } from "./po-wizard";
import { PageSkeleton } from "./stock-view";

const STATUSES = ["draft", "sent", "partial", "received", "cancelled"] as const;

export function PurchaseOrdersView() {
  return (
    <Ready fallback={<PageSkeleton />}>
      <Guard resource="purchasing">
        <Body />
      </Guard>
    </Ready>
  );
}

function Body() {
  const t = useTranslations("inventory.po");
  const td = useTranslations("data.poStatus");
  const fmt = useFormat();
  const l = useL();
  const router = useRouter();
  const { can } = useCan();
  const now = useNow(60_000);
  useHistory(true);
  const [q, set] = useQueryStates(
    {
      q: parseAsString.withDefault(""),
      status: parseAsArrayOf(parseAsStringLiteral(STATUSES)).withDefault([]),
      supplierF: parseAsArrayOf(parseAsString).withDefault([]),
      new: parseAsString,
      supplier: parseAsString,
      ingredient: parseAsString,
    },
    { history: "replace", scroll: false },
  );
  const pos = useDb((d) => d.purchaseOrders);
  const suppliers = useDb((d) => d.suppliers);
  const ingredients = useDb((d) => d.ingredients);
  const onOrder = useMemo(() => onOrderMap(pos), [pos]);
  const lowCount = Object.values(ingredients).filter((i) => needsOrder(i, onOrder.get(i.id))).length;

  const all = useMemo(() => Object.values(pos).sort((a, b) => (isOpenPo(b) ? 1 : 0) - (isOpenPo(a) ? 1 : 0) || b.createdAt.localeCompare(a.createdAt)), [pos]);
  const rows = useMemo(() => {
    const needle = q.q.trim().toLowerCase();
    return all.filter((p) => (!q.status.length || q.status.includes(p.status)) && (!q.supplierF.length || q.supplierF.includes(p.supplierId)) && (!needle || `${p.code} ${suppliers[p.supplierId]?.name.en} ${suppliers[p.supplierId]?.name.fa}`.toLowerCase().includes(needle)));
  }, [all, q.q, q.status, q.supplierF, suppliers]);

  // A link like ?new=1&supplier=…&ingredient=… (Reorder, the low-stock notification) opens the wizard.
  useEffect(() => {
    if (q.new === "low" && !q.supplier) {
      const first = Object.values(ingredients).find((i) => needsOrder(i, onOrder.get(i.id)));
      if (first) void set({ supplier: first.supplierId, new: "1" });
    }
  }, [q.new, q.supplier, ingredients, onOrder, set]);

  const columns = useMemo<ColumnDef<PurchaseOrder, unknown>[]>(
    () => [
      {
        id: "code",
        accessorFn: (p) => p.code,
        header: t("columns.code"),
        meta: { label: t("columns.code") },
        cell: ({ row: { original: p } }) => (
          <span className="font-mono text-[0.8125rem] font-semibold" dir="ltr">
            {p.code}
          </span>
        ),
      },
      {
        id: "supplier",
        accessorFn: (p) => l.t(suppliers[p.supplierId]?.name),
        header: t("columns.supplier"),
        meta: { label: t("columns.supplier") },
        cell: ({ row: { original: p } }) => {
          const s = suppliers[p.supplierId];
          return s ? (
            <span className="flex items-center gap-2">
              <span className="grid size-7 shrink-0 place-items-center rounded-md text-[10px] font-bold text-white" style={{ background: s.color }}>
                {s.monogram}
              </span>
              <span className="truncate font-medium">{l.t(s.name)}</span>
            </span>
          ) : null;
        },
      },
      { id: "status", accessorFn: (p) => p.status, header: t("columns.status"), meta: { label: t("columns.status"), csv: (p) => td(p.status) }, cell: ({ row: { original: p } }) => <PoStatusChip status={p.status} size="sm" /> },
      { id: "lines", accessorFn: (p) => p.lines.length, header: t("columns.lines"), meta: { label: t("columns.lines") }, cell: ({ row: { original: p } }) => <span className="text-[0.8125rem] text-muted-foreground">{t("lines", { count: p.lines.length })}</span> },
      { id: "total", accessorFn: (p) => poTotal(p), header: t("columns.total"), meta: { label: t("columns.total"), align: "end", csv: (p) => fmt.moneyNumber(poTotal(p)) }, cell: ({ row: { original: p } }) => <Money value={poTotal(p)} className="font-semibold" /> },
      {
        id: "expected",
        accessorFn: (p) => p.expectedAt,
        header: t("columns.expected"),
        meta: { label: t("columns.expected") },
        cell: ({ row: { original: p } }) => {
          const late = isOpenPo(p) && p.status !== "draft" && new Date(p.expectedAt).getTime() < now;
          return <span className={late ? "font-medium text-destructive" : "text-[0.8125rem] text-muted-foreground"}>{fmt.date(p.expectedAt, "monthDay")}</span>;
        },
      },
      { id: "created", accessorFn: (p) => p.createdAt, header: t("columns.created"), meta: { label: t("columns.created") }, cell: ({ row: { original: p } }) => <span className="text-[0.8125rem] text-muted-foreground">{fmt.date(p.createdAt, "monthDay")}</span> },
    ],
    [t, td, fmt, l, suppliers, now],
  );

  const wizardOpen = !!q.new && q.new !== "low";
  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          can("purchasing", "create") ? (
            <>
              <Button variant="outline" onClick={() => void set({ new: "1", supplier: null, ingredient: null })}>
                <ClipboardPlus />
                {t("new")}
              </Button>
              <Button onClick={() => void set({ new: "low", supplier: null, ingredient: null })} disabled={!lowCount}>
                <Sparkles />
                {t("fromLow")}
                {lowCount ? <span className="rounded-full bg-background/25 px-1.5 text-xs tabular-nums">{fmt.integer(lowCount)}</span> : null}
              </Button>
            </>
          ) : null
        }
      />
      {all.length ? (
        <DataTable
          data={rows}
          columns={columns}
          getRowId={(p) => p.id}
          onRowClick={(p) => router.push(`/inventory/purchase-orders/${p.id}`)}
          storageKey="purchase-orders"
          initialSorting={[]}
          empty={<NoResults onClear={() => void set({ q: "", status: [], supplierF: [] })} />}
          toolbar={(table) => (
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <SearchInput value={q.q} onChange={(v) => void set({ q: v })} placeholder={t("search")} className="w-full sm:w-64" />
                <FilterPopover label={t("columns.status")} icon={<CircleDot className="size-3.5" />} value={q.status} onChange={(v) => void set({ status: v as (typeof STATUSES)[number][] })} options={STATUSES.map((s) => ({ value: s, label: td(s), count: all.filter((p) => p.status === s).length }))} />
                <FilterPopover label={t("columns.supplier")} icon={<Truck className="size-3.5" />} value={q.supplierF} onChange={(v) => void set({ supplierF: v })} options={Object.values(suppliers).map((s) => ({ value: s.id, label: l.t(s.name), count: all.filter((p) => p.supplierId === s.id).length }))} />
              </div>
              <ExportButton table={table} name="purchase-orders" />
            </div>
          )}
        />
      ) : (
        <EmptyState illustration="clipboard" title={t("empty")} description={t("emptyBody")} />
      )}
      <Sheet open={wizardOpen} onOpenChange={(o) => !o && void set({ new: null, supplier: null, ingredient: null })}>
        <SheetContent className="w-full gap-0 p-0 sm:max-w-3xl">
          {wizardOpen ? (
            <PoWizard
              key={`${q.supplier ?? ""}-${q.ingredient ?? ""}`}
              supplierId={q.supplier ?? undefined}
              ingredientId={q.ingredient ?? undefined}
              onDone={(id) => {
                void set({ new: null, supplier: null, ingredient: null });
                if (id) router.push(`/inventory/purchase-orders/${id}`);
              }}
            />
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}
