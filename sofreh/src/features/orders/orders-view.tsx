"use client";

import { Banknote, CircleDot, ExternalLink, LayoutGrid, MapPin, Plus, Rows3, SlidersHorizontal, UserRound, Wallet } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useMemo, useState } from "react";
import { ColumnsMenu, ExportButton, SearchInput } from "@/components/data-table/toolbar";
import { SavedViews } from "@/components/data-table/saved-views";
import { Guard } from "@/components/domain/can";
import { DateRangePicker } from "@/components/domain/date-range";
import { EmptyState, NoResults } from "@/components/domain/empty-state";
import { FilterPopover, type FilterOption } from "@/components/domain/filter-popover";
import { Ready } from "@/components/domain/ready";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Segmented } from "@/components/ui/segmented";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { currencies } from "@/config/currency";
import { useFormat, useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { presetRange } from "@/lib/ranges";
import { cn } from "@/lib/utils";
import type { Order } from "@/mock/types";
import { useDb, useHistory, useNow } from "@/store/hooks";
import { channelIcon } from "./order-bits";
import { OrderDetail, OrderHead, OrderPrimaryActions } from "./order-detail";
import { OrderOverlays } from "./order-overlays";
import { OrdersBoard } from "./orders-board";
import { OrdersTable } from "./orders-table";
import { filterOrders, matchesExcept, ORDER_TABS, ordersInRange, PAID_STATES, paidState, tabCounts, type FilterCtx, type OrderFilters } from "./selectors";
import { useOrderFilters } from "./use-order-filters";

export function OrdersView() {
  return (
    <Ready fallback={<OrdersSkeleton />}>
      <Guard resource="orders">
        <OrdersBody />
        <OrderOverlays />
      </Guard>
    </Ready>
  );
}

function OrdersSkeleton() {
  return (
    <div className="space-y-6" aria-busy>
      <div className="space-y-2">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Skeleton className="h-9 w-[28rem] max-w-full" />
      <div className="space-y-2">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    </div>
  );
}

function OrdersBody() {
  const t = useTranslations("orders");
  const td = useTranslations("data");
  const fmt = useFormat();
  const l = useL();
  const { q, set, filters, activeCount, clear } = useOrderFilters();
  const now = useNow(60_000);
  const range = useMemo(() => presetRange(q.range, now, q.from && q.to ? { from: q.from, to: q.to } : undefined), [q.range, q.from, q.to, now]);
  const history = useHistory(q.range !== "today");
  const loading = q.range !== "today" && history !== "ready";

  const orders = useDb((d) => d.orders);
  const customers = useDb((d) => d.customers);
  const items = useDb((d) => d.items);
  const tables = useDb((d) => d.tables);
  const zones = useDb((d) => d.zones);
  const payments = useDb((d) => d.payments);
  const staff = useDb((d) => d.staff);
  const ctx: FilterCtx = useMemo(
    () => ({ customers, items, tables, payments, minorPerMajor: 10 ** currencies[fmt.currency].decimals }),
    [customers, items, tables, payments, fmt.currency],
  );

  const list = useMemo(() => ordersInRange(orders, range.from, range.to), [orders, range.from, range.to]);
  const rows = useMemo(() => filterOrders(list, filters, ctx), [list, filters, ctx]);
  const counts = useMemo(() => tabCounts(list, filters, ctx), [list, filters, ctx]);
  const facet = useCallback(
    <K extends keyof OrderFilters>(key: K, value: (o: Order) => string | string[]) => {
      const m = new Map<string, number>();
      for (const o of list) {
        if (!matchesExcept(o, filters, ctx, key)) continue;
        const v = value(o);
        for (const x of Array.isArray(v) ? v : [v]) m.set(x, (m.get(x) ?? 0) + 1);
      }
      return m;
    },
    [list, filters, ctx],
  );

  const channelOpts: FilterOption[] = useMemo(() => {
    const c = facet("channel", (o) => o.channel);
    return (["dine_in", "takeaway", "delivery", "qr"] as const).map((ch) => {
      const Ico = channelIcon[ch];
      return { value: ch, label: td(`channel.${ch}`), icon: <Ico className="size-4 text-muted-foreground" />, count: c.get(ch) ?? 0 };
    });
  }, [facet, td]);
  const statusOpts: FilterOption[] = useMemo(() => {
    const c = facet("status", (o) => o.status);
    return (["new", "accepted", "preparing", "ready", "served", "out_for_delivery", "completed", "cancelled", "refunded"] as const).map((s) => ({ value: s, label: td(`orderStatus.${s}`), count: c.get(s) ?? 0 }));
  }, [facet, td]);
  const serverOpts: FilterOption[] = useMemo(() => {
    const c = facet("server", (o) => o.serverId);
    return [...c.keys()]
      .filter((id) => staff[id])
      .sort((a, b) => (c.get(b) ?? 0) - (c.get(a) ?? 0))
      .map((id) => ({ value: id, label: l.name(staff[id]), count: c.get(id) ?? 0 }));
  }, [facet, staff, l]);
  const placeOpts: FilterOption[] = useMemo(() => {
    const c = facet("place", (o) => {
      const ids = o.tableIds ?? [];
      return [...ids, ...new Set(ids.map((id) => `zone:${tables[id]?.zoneId}`))];
    });
    const zoneList = Object.values(zones).map((z) => ({ value: `zone:${z.id}`, label: l.t(z.name), icon: <MapPin className="size-4 text-muted-foreground" />, count: c.get(`zone:${z.id}`) ?? 0 }));
    const tableList = Object.values(tables)
      .filter((x) => !x.mergedInto)
      .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }))
      .map((x) => ({ value: x.id, label: <span className="font-mono" dir="ltr">{x.code}</span>, count: c.get(x.id) ?? 0 }));
    return [...zoneList, ...tableList];
  }, [facet, zones, tables, l]);
  const paymentOpts: FilterOption[] = useMemo(() => {
    const c = facet("payment", (o) => paidState(o, payments));
    return PAID_STATES.map((p) => ({ value: p, label: t(`paid.${p}`), count: c.get(p) ?? 0 }));
  }, [facet, payments, t]);

  const open = useCallback((o: Order) => void set({ order: o.id }), [set]);
  const selected = useDb((d) => (q.order ? d.orders[q.order] : undefined));
  const filtering = activeCount > 0 || q.tab !== "all";

  const empty = filtering ? (
    <NoResults
      onClear={() => {
        clear();
        void set({ tab: "all" });
      }}
    />
  ) : (
    <EmptyState
      illustration="empty-plate"
      title={t("empty.title")}
      description={t("empty.body")}
      action={
        <Button asChild>
          <Link href="/pos">{t("empty.openPos")}</Link>
        </Button>
      }
    />
  );

  const filterBar = (
    <div className="flex flex-wrap items-center gap-2">
      <SearchInput value={q.q} onChange={(v) => void set({ q: v })} placeholder={t("search")} className="w-full sm:w-72" />
      <DateRangePicker
        value={{ preset: q.range, custom: q.from && q.to ? { from: q.from, to: q.to } : undefined, compare: "none" }}
        onChange={(v) => void set({ range: v.preset, from: v.custom?.from ?? null, to: v.custom?.to ?? null })}
        showCompare={false}
      />
      <FilterPopover label={t("filters.channel")} options={channelOpts} value={q.channel} onChange={(v) => void set({ channel: v as typeof q.channel })} />
      <FilterPopover label={t("filters.status")} icon={<CircleDot className="size-3.5" />} options={statusOpts} value={q.status} onChange={(v) => void set({ status: v as typeof q.status })} />
      <FilterPopover label={t("filters.server")} icon={<UserRound className="size-3.5" />} options={serverOpts} value={q.server} onChange={(v) => void set({ server: v })} />
      <FilterPopover label={t("filters.zone")} icon={<MapPin className="size-3.5" />} options={placeOpts} value={q.place} onChange={(v) => void set({ place: v })} />
      <FilterPopover label={t("filters.payment")} icon={<Wallet className="size-3.5" />} options={paymentOpts} value={q.payment} onChange={(v) => void set({ payment: v as typeof q.payment })} />
      <AmountFilter min={q.min} max={q.max} onChange={(min, max) => void set({ min, max })} />
      {activeCount ? (
        <Button variant="ghost" size="sm" onClick={clear} className="text-muted-foreground">
          {t("filters.clear")}
        </Button>
      ) : null}
    </div>
  );

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <>
            <SavedViews scope="orders" ignore={["order"]} />
            <Button asChild>
              <Link href="/pos">
                <Plus />
                {t("newOrder")}
              </Link>
            </Button>
          </>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="-mx-1 overflow-x-auto px-1">
            <Tabs value={q.tab} onValueChange={(v) => void set({ tab: v as typeof q.tab })}>
              <TabsList>
                {ORDER_TABS.map((k) => (
                  <TabsTrigger key={k} value={k} className="gap-1.5 px-3">
                    {t(`tabs.${k}`)}
                    <span className="text-muted-foreground tabular-nums">{fmt.integer(counts[k])}</span>
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
          <Segmented
            label={t("view.label")}
            value={q.view}
            onChange={(v) => void set({ view: v })}
            size="sm"
            options={[
              { value: "table", label: t("view.table"), icon: <Rows3 className="size-3.5" /> },
              { value: "board", label: t("view.board"), icon: <LayoutGrid className="size-3.5" /> },
            ]}
          />
        </div>
      </PageHeader>

      {q.view === "table" ? (
        <OrdersTable
          rows={rows}
          loading={loading}
          onOpen={open}
          empty={empty}
          toolbar={(table) => (
            <div className="flex flex-wrap items-start justify-between gap-2">
              {filterBar}
              <div className="flex items-center gap-2">
                <ColumnsMenu table={table} />
                <ExportButton table={table} name="orders" />
              </div>
            </div>
          )}
        />
      ) : (
        <div className="space-y-3">
          {filterBar}
          {loading ? <Skeleton className="h-96 w-full" /> : rows.length ? <OrdersBoard rows={rows} onOpen={open} /> : empty}
        </div>
      )}

      <Sheet open={!!selected} onOpenChange={(o) => !o && void set({ order: null })}>
        <SheetContent className="w-full gap-0 overflow-y-auto p-0 sm:max-w-xl">
          {selected ? (
            <>
              <SheetHeader className="sticky top-0 z-10 gap-3 border-b bg-popover/95 p-4 pe-12 backdrop-blur">
                <SheetTitle className="sr-only">{t("detail.title", { number: `#${selected.number}` })}</SheetTitle>
                <SheetDescription className="sr-only">{t("description")}</SheetDescription>
                <OrderHead order={selected} />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <OrderPrimaryActions order={selected} compact />
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/orders/${selected.id}`}>
                      <ExternalLink />
                      {t("detail.openFull")}
                    </Link>
                  </Button>
                </div>
              </SheetHeader>
              <div className="p-4">
                <OrderDetail order={selected} variant="sheet" />
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}

function AmountFilter({ min, max, onChange }: { min: number | null; max: number | null; onChange: (min: number | null, max: number | null) => void }) {
  const t = useTranslations("orders.filters");
  const fmt = useFormat();
  const [lo, setLo] = useState(min?.toString() ?? "");
  const [hi, setHi] = useState(max?.toString() ?? "");
  const active = min !== null || max !== null;
  const parse = (s: string) => (s.trim() && Number.isFinite(Number(s)) ? Number(s) : null);
  const label = active ? `${min !== null ? fmt.number(min) : "…"} – ${max !== null ? fmt.number(max) : "…"}` : t("amount");
  return (
    <Popover
      onOpenChange={(o) => {
        if (o) {
          setLo(min?.toString() ?? "");
          setHi(max?.toString() ?? "");
        }
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[0.8125rem] font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/30",
            active ? "border-primary-edge bg-accent text-accent-foreground" : "border-dashed text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {active ? <Banknote className="size-3.5" /> : <SlidersHorizontal className="size-3.5" />}
          {label}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 space-y-3">
        <p className="text-sm font-medium">
          {t("amount")} <span className="text-xs font-normal text-muted-foreground">({fmt.currency})</span>
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Input inputMode="decimal" value={lo} onChange={(e) => setLo(e.target.value)} placeholder={t("min")} aria-label={t("min")} dir="ltr" />
          <Input inputMode="decimal" value={hi} onChange={(e) => setHi(e.target.value)} placeholder={t("max")} aria-label={t("max")} dir="ltr" />
        </div>
        <div className="flex justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setLo("");
              setHi("");
              onChange(null, null);
            }}
          >
            {t("anyAmount")}
          </Button>
          <Button size="sm" onClick={() => onChange(parse(lo), parse(hi))}>
            {t("apply")}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
