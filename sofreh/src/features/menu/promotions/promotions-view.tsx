"use client";

import { Hourglass, LayoutGrid, Plus, Rows3 } from "lucide-react";
import { parseAsArrayOf, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useCan } from "@/components/domain/can";
import { EmptyState, NoResults } from "@/components/domain/empty-state";
import { FilterChip } from "@/components/domain/filter-chip";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFormat, useL } from "@/hooks/use-format";
import { iso } from "@/lib/time";
import type { Promotion } from "@/mock/types";
import { simNow } from "@/store/db";
import { useDb, useHistory, useNow } from "@/store/hooks";
import { uid } from "@/store/persist";
import { menuApi } from "../api";
import { CardGridSkeleton, HeaderSkeleton, MenuPage } from "../components/page-shell";
import { isAutomatic, promoState, promoStats, type PromoState } from "../lib/promo";
import { useRun } from "../use-run";
import { AutoPromoCard } from "./auto-promo-card";
import { CouponTicket } from "./coupon-ticket";
import { PromoAnalytics } from "./promo-analytics";
import { PromotionSheet } from "./promotion-sheet";
import { PromotionsTable, type PromoRow } from "./promotions-table";

const STATES: PromoState[] = ["active", "scheduled", "paused", "expired"];

export function PromotionsView() {
  return (
    <MenuPage
      resource="promotions"
      skeleton={
        <>
          <HeaderSkeleton actions={1} />
          <CardGridSkeleton count={6} className="grid-cols-[repeat(auto-fill,minmax(min(100%,24rem),1fr))]" height="h-44" />
        </>
      }
    >
      <PromotionsBody />
    </MenuPage>
  );
}

function PromotionsBody() {
  const t = useTranslations("menu.promotions");
  const ts = useTranslations("data.promotionState");
  const fmt = useFormat();
  const l = useL();
  const run = useRun();
  const { can } = useCan();
  const canEdit = can("promotions", "edit");
  const now = useNow(30_000);
  const promos = useDb((d) => d.promotions);
  const orders = useDb((d) => d.orders);
  const history = useHistory();
  const counting = history !== "ready";
  const [q, setQ] = useQueryStates(
    { tab: parseAsStringLiteral(["coupons", "automatic"] as const).withDefault("coupons"), view: parseAsStringLiteral(["cards", "table"] as const).withDefault("cards"), state: parseAsArrayOf(parseAsString).withDefault([]) },
    { history: "replace" },
  );
  const [editing, setEditing] = useState<{ promo: Promotion; isNew: boolean } | null>(null);
  const [analytics, setAnalytics] = useState<Promotion | null>(null);

  const stats = useMemo(() => promoStats(orders), [orders]);
  const rows = useMemo<PromoRow[]>(
    () =>
      Object.values(promos)
        .filter((p) => (q.tab === "coupons" ? !isAutomatic(p) : isAutomatic(p)))
        .map((p) => ({ p, stats: stats.get(p.id), state: promoState(p, now || simNow(), stats.get(p.id)?.uses ?? 0) }))
        .sort((a, b) => STATES.indexOf(a.state) - STATES.indexOf(b.state) || l.t(a.p.name).localeCompare(l.t(b.p.name))),
    [promos, stats, now, q.tab, l],
  );
  const shown = rows.filter((r) => !q.state.length || q.state.includes(r.state));
  const tabCount = (auto: boolean) => Object.values(promos).filter((p) => isAutomatic(p) === auto).length;

  const create = () => {
    const coupon = q.tab === "coupons";
    setEditing({
      isNew: true,
      promo: {
        id: uid("promo"),
        kind: coupon ? "coupon" : "happy_hour",
        code: coupon ? "" : undefined,
        name: { en: "", fa: "" },
        description: { en: "", fa: "" },
        discount: { type: "percent", value: coupon ? 10 : 20 },
        channels: ["dine_in", "takeaway", "delivery", "qr"],
        used: 0,
        active: true,
        startsAt: iso(simNow()),
        scope: coupon ? undefined : { categoryIds: ["drinks"] },
        schedule: coupon ? undefined : [{ days: [0, 1, 2, 3, 4, 5, 6], from: "15:00", to: "17:00" }],
      },
    });
  };
  const save = (p: Promotion) => run(menuApi.savePromotion(p), t(editing?.isNew ? "created" : "saved", { name: l.t(p.name) }));
  const remove = async (p: Promotion) => {
    setEditing(null);
    await run(menuApi.deletePromotion(p.id), t("deleted", { name: l.t(p.name) }), () => void menuApi.restore("promotions", p));
  };
  const toggle = (p: Promotion, on: boolean) => void run(menuApi.setPromotionActive(p.id, on), t(on ? "resumed" : "paused", { name: l.t(p.name) }), () => void menuApi.setPromotionActive(p.id, !on));

  const empty = rows.length ? (
    <NoResults onClear={() => void setQ({ state: [] })} />
  ) : (
    <EmptyState illustration="receipt-heart" title={t(q.tab === "coupons" ? "empty.coupons" : "empty.automatic")} description={t("empty.body")} action={can("promotions", "create") ? <Button onClick={create}>{t(q.tab === "coupons" ? "newCoupon" : "newAuto")}</Button> : undefined} />
  );

  return (
    <div>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          can("promotions", "create") ? (
            <Button data-page-new onClick={create}>
              <Plus />
              {t(q.tab === "coupons" ? "newCoupon" : "newAuto")}
            </Button>
          ) : null
        }
      >
        <Tabs value={q.tab} onValueChange={(v) => void setQ({ tab: v as "coupons" | "automatic", state: [] })}>
          <TabsList>
            <TabsTrigger value="coupons" className="px-3">
              {t("tabs.coupons")} <span className="text-muted-foreground tabular-nums">{fmt.integer(tabCount(false))}</span>
            </TabsTrigger>
            <TabsTrigger value="automatic" className="px-3">
              {t("tabs.automatic")} <span className="text-muted-foreground tabular-nums">{fmt.integer(tabCount(true))}</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {STATES.map((s) => {
          const n = rows.filter((r) => r.state === s).length;
          return (
            <FilterChip key={s} active={q.state.includes(s)} count={fmt.integer(n)} onClick={() => void setQ({ state: q.state.includes(s) ? q.state.filter((x) => x !== s) : [...q.state, s] })}>
              {ts(s)}
            </FilterChip>
          );
        })}
        {counting ? (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground" aria-live="polite">
            <Hourglass className="size-3.5 animate-pulse" />
            {t("countingHistory")}
          </span>
        ) : null}
        <Segmented
          className="ms-auto"
          label={t("view")}
          value={q.view}
          onChange={(v) => void setQ({ view: v })}
          options={[
            { value: "cards", label: <span className="sr-only sm:not-sr-only">{t("cards")}</span>, icon: <LayoutGrid className="size-4" /> },
            { value: "table", label: <span className="sr-only sm:not-sr-only">{t("table")}</span>, icon: <Rows3 className="size-4" /> },
          ]}
        />
      </div>
      {q.view === "table" ? (
        <PromotionsTable rows={shown} counting={counting} coupons={q.tab === "coupons"} onOpen={(p) => setEditing({ promo: p, isNew: false })} empty={empty} />
      ) : shown.length === 0 ? (
        <div className="rounded-lg border bg-card">{empty}</div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,25rem),1fr))] gap-4">
          {shown.map((r) =>
            q.tab === "coupons" ? (
              <CouponTicket key={r.p.id} p={r.p} state={r.state} used={counting ? null : (r.stats?.uses ?? 0)} canEdit={canEdit} onOpen={() => setEditing({ promo: r.p, isNew: false })} onAnalytics={() => setAnalytics(r.p)} onToggle={(on) => toggle(r.p, on)} />
            ) : (
              <AutoPromoCard key={r.p.id} p={r.p} state={r.state} used={counting ? null : (r.stats?.uses ?? 0)} canEdit={canEdit} onOpen={() => setEditing({ promo: r.p, isNew: false })} onAnalytics={() => setAnalytics(r.p)} onToggle={(on) => toggle(r.p, on)} />
            ),
          )}
        </div>
      )}
      <PromotionSheet promo={editing?.promo ?? null} isNew={!!editing?.isNew} onClose={() => setEditing(null)} onSave={save} onDelete={(p) => void remove(p)} />
      <PromoAnalytics promo={analytics} onClose={() => setAnalytics(null)} />
    </div>
  );
}
