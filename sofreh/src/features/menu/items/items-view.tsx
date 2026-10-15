"use client";

import { Download, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { useCan } from "@/components/domain/can";
import { EmptyState, NoResults } from "@/components/domain/empty-state";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { useFormat, useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { useDb } from "@/store/hooks";
import { menuApi } from "../api";
import { downloadCsv } from "../lib/csv";
import { CardGridSkeleton, HeaderSkeleton, MenuPage } from "../components/page-shell";
import { useItemRows, type ItemRow } from "../selectors";
import { useRun } from "../use-run";
import { BulkActions, FloatingBulkBar } from "./bulk-actions";
import { ItemsFilters } from "./items-filters";
import { ItemsGrid } from "./items-grid";
import { ItemsStats } from "./items-stats";
import { ItemsTable } from "./items-table";
import { useFilteredRows, useItemFilters } from "./use-item-filters";

export function ItemsView() {
  return (
    <MenuPage
      resource="menu"
      skeleton={
        <>
          <HeaderSkeleton />
          <CardGridSkeleton count={10} />
        </>
      }
    >
      <ItemsBody />
    </MenuPage>
  );
}

function ItemsBody() {
  const t = useTranslations("menu.items");
  const fmt = useFormat();
  const l = useL();
  const run = useRun();
  const { can, special } = useCan();
  const canEdit = can("menu", "edit");
  const showCosts = special("view_costs");
  const rows = useItemRows();
  const { f, setF, active, clear } = useItemFilters();
  const filtered = useFilteredRows(rows, f);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const categories = useDb((d) => d.categories);
  const stations = useDb((d) => d.stations);
  const visibleSelected = useMemo(() => [...selected].filter((id) => filtered.some((r) => r.item.id === id)), [selected, filtered]);

  const onToggleActive = useCallback(
    (r: ItemRow, on: boolean) => void run(menuApi.setActive([r.item.id], on), t(on ? "activatedOne" : "deactivatedOne", { name: l.t(r.item.name) }), () => void menuApi.setActive([r.item.id], !on)),
    [run, t, l],
  );
  const onToggle86 = useCallback(
    (r: ItemRow, on: boolean) => {
      const before = r.item;
      void run(menuApi.set86([r.item.id], on), t(on ? "eightySixedOne" : "backOnSaleOne", { name: l.t(r.item.name) }), () => void menuApi.restoreItems([before]));
    },
    [run, t, l],
  );

  const exportCsv = () => {
    const header = ["SKU", "Name (EN)", "Name (FA)", t("col.category"), t("col.price"), ...(showCosts ? [t("col.cost"), t("col.margin")] : []), t("col.station"), t("col.status"), t("col.available")];
    downloadCsv(
      "menu-items",
      header,
      filtered.map((r) => [
        r.item.sku,
        r.item.name.en,
        r.item.name.fa,
        l.t(categories[r.item.categoryId]?.name),
        fmt.moneyNumber(r.item.price.amount),
        ...(showCosts ? [fmt.moneyNumber(r.cost), `${Math.round(r.margin.marginPct * 100)}%`] : []),
        l.t(stations[r.item.stationId]?.name),
        r.item.active ? t("status.active") : t("status.inactive"),
        t(`availability.${r.item.availability.status}`),
      ]),
    );
    toast.success(t("exported", { count: filtered.length, n: fmt.integer(filtered.length) }));
  };

  const summary = (
    <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
      {t("showing", { shown: fmt.integer(filtered.length), total: fmt.integer(rows.length) })}
    </p>
  );

  const empty =
    rows.length === 0 ? (
      <EmptyState
        illustration="empty-plate"
        title={t("empty.title")}
        description={t("empty.body")}
        action={
          can("menu", "create") ? (
            <Button asChild>
              <Link href="/menu/items/new">
                <Plus />
                {t("new")}
              </Link>
            </Button>
          ) : undefined
        }
      />
    ) : (
      <NoResults onClear={clear} />
    );

  return (
    <div className="animate-rise">
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <>
            <Button variant="outline" onClick={exportCsv}>
              <Download />
              <span className="hidden sm:inline">{t("export")}</span>
            </Button>
            {can("menu", "create") ? (
              <Button asChild data-page-new>
                <Link href="/menu/items/new">
                  <Plus />
                  {t("new")}
                </Link>
              </Button>
            ) : null}
          </>
        }
      />
      <ItemsStats rows={rows} showCosts={showCosts} />
      <ItemsFilters rows={rows} f={f} setF={setF} active={active} clear={clear} showCosts={showCosts} />
      {f.view === "table" ? (
        <ItemsTable
          summary={summary}
          rows={filtered}
          canEdit={canEdit}
          showCosts={showCosts}
          empty={empty}
          onToggle86={onToggle86}
          bulkActions={(sel, clearSel) => <BulkActions ids={sel.map((r) => r.item.id)} clear={clearSel} />}
        />
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border bg-card">{empty}</div>
      ) : (
        <>
          <div className="mb-1">{summary}</div>
          <ItemsGrid rows={filtered} selected={selected} setSelected={setSelected} canEdit={canEdit} showCosts={showCosts} onToggleActive={onToggleActive} onToggle86={onToggle86} />
          {canEdit ? (
            <FloatingBulkBar count={visibleSelected.length} onClear={() => setSelected(new Set())}>
              <BulkActions ids={visibleSelected} clear={() => setSelected(new Set())} />
            </FloatingBulkBar>
          ) : null}
        </>
      )}
    </div>
  );
}
