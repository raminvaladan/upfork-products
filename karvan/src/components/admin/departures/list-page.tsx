"use client"

import { useLocale, useTranslations } from "next-intl"
import { useMemo } from "react"

import { useConsoleFormat } from "@/components/admin/dashboard/format"
import { PageHeader } from "@/components/admin/page-header"
import { col } from "@/components/data-table/columns"
import { DataTable } from "@/components/data-table/data-table"
import type { ColumnSpec, TableView } from "@/components/data-table/types"
import { useApiQuery } from "@/lib/api/hooks"
import { opsApi, type DepartureRow } from "@/lib/api/ops"
import type { Locale } from "@/lib/i18n/locales"

import { DEPARTURE_TONES, DepartureTools, DeparturesViews } from "./views"

const STATES = ["available", "guaranteed", "few_seats", "sold_out", "waitlist", "departed", "cancelled"] as const

/** §10.5's list: every departure with its capacity, what's sold, held and waitlisted, its guaranteed threshold, its guide and price. */
export function DeparturesListPage() {
  const t = useTranslations("adminDepartures.list")
  const ts = useTranslations("adminDepartures.status")
  const tb = useTranslations("adminDepartures.band")
  const locale = useLocale() as Locale
  const f = useConsoleFormat()
  const { data, status, refetch, dataUpdatedAt, isFetching } = useApiQuery(["ops", "departureRows"], () => opsApi.departureRows())
  const tours = useMemo(() => {
    const seen = new Map<string, { id: string; title: { en: string; fa: string } }>()
    for (const row of data ?? []) if (row.tour) seen.set(row.tour.id, { id: row.tour.id, title: row.tour.title })
    return [...seen.values()].sort((a, b) => a.title[locale].localeCompare(b.title[locale], locale))
  }, [data, locale])
  const columns = useMemo<ColumnSpec<DepartureRow>[]>(
    () => [
      col.text<DepartureRow>("tour", { header: t("tour"), value: (row) => row.tour?.id ?? "", label: (id) => tours.find((tour) => tour.id === id)?.title[locale] ?? id, primary: true, pin: "start", size: 250, cell: (row) => <bdi dir="auto" className="font-medium">{row.tour?.title[locale]}</bdi>, csv: (row) => row.tour?.title[locale] ?? "", search: (row) => `${row.tour?.title.en ?? ""} ${row.tour?.title.fa ?? ""} ${row.view.id}`, facet: { label: (id) => tours.find((tour) => tour.id === id)?.title[locale] ?? id } }),
      col.date<DepartureRow>("start", { header: t("start"), value: (row) => row.view.startDate, card: true, size: 130 }),
      col.status<DepartureRow>("status", { header: t("status"), value: (row) => row.view.status, label: (value) => ts(value as "available"), tone: (value) => DEPARTURE_TONES[value] ?? "neutral", facet: { label: (value) => ts(value as "available"), order: STATES } }),
      col.number<DepartureRow>("capacity", { header: t("capacity"), value: (row) => row.view.capacity, size: 104 }),
      col.number<DepartureRow>("sold", { header: t("sold"), value: (row) => row.view.sold, size: 88, card: true }),
      col.number<DepartureRow>("held", { header: t("held"), value: (row) => row.view.held, size: 88 }),
      col.number<DepartureRow>("waitlist", { header: t("waitlist"), value: (row) => row.view.waitlisted, size: 104 }),
      col.number<DepartureRow>("left", { header: t("left"), value: (row) => Math.max(0, row.view.seatsLeft), size: 96, card: true }),
      col.progress<DepartureRow>("occupancy", { header: t("occupancy"), value: (row) => (row.view.capacity === 0 ? 0 : (row.view.sold + row.view.held) / row.view.capacity), size: 150 }),
      col.custom<DepartureRow>("threshold", {
        header: t("threshold"),
        value: (row) => (row.tour ? Math.max(0, row.tour.minGroup - row.view.sold) : 0),
        cell: (row) => (row.view.guaranteed ? <span className="text-success-text">{t("guaranteed")}</span> : <span className="dt-num">{t("toGo", { count: Math.max(0, (row.tour?.minGroup ?? 0) - row.view.sold), min: row.tour?.minGroup ?? 0 })}</span>),
        csv: (row) => row.tour?.minGroup ?? 0,
        size: 150,
        align: "start",
      }),
      col.person<DepartureRow>("guide", { header: t("guide"), value: (row) => row.guide?.name[locale] ?? "", avatar: (row) => row.guide?.avatarSeed ?? null, size: 190, facet: { label: (value) => value } }),
      col.money<DepartureRow>("price", { header: t("price"), value: (row) => row.view.effectivePriceCents, card: true, cell: (row) => (row.view.salePriceCents !== null ? <span className="dt-num"><del className="me-1 text-xs text-muted-foreground">{f.money(row.view.priceCents)}</del>{f.money(row.view.salePriceCents)}</span> : <span className="dt-num">{f.money(row.view.priceCents)}</span>) }),
      col.custom<DepartureRow>("override", {
        header: t("override"),
        value: (row) => (row.tour ? row.view.priceCents - row.tour.basePriceCents : 0),
        cell: (row) => {
          const diff = row.tour ? Math.round(((row.view.priceCents - row.tour.basePriceCents) / row.tour.basePriceCents) * 100) : 0
          return <span className="dt-num text-[0.8125rem]">{diff === 0 ? t("base") : `${diff > 0 ? "+" : "−"}${f.number(Math.abs(diff))}%`}</span>
        },
        size: 110,
      }),
      col.status<DepartureRow>("band", { header: t("band"), value: (row) => row.view.band, label: (value) => tb(value as "low"), tone: () => "neutral", facet: { label: (value) => tb(value as "low"), order: ["low", "shoulder", "high"] }, size: 120 }),
      col.text<DepartureRow>("q_upcoming", { header: t("views.upcoming"), value: (row) => (row.upcoming ? "1" : "0"), hidden: true, required: true, search: () => "", facet: { label: (value) => value, hidden: true } }),
      col.text<DepartureRow>("q_risk", { header: t("views.risk"), value: (row) => (row.view.atRisk && row.upcoming ? "1" : "0"), hidden: true, required: true, search: () => "", facet: { label: (value) => value, hidden: true } }),
      col.text<DepartureRow>("q_blackout", { header: t("views.blackout"), value: (row) => (row.blackoutId && row.upcoming ? "1" : "0"), hidden: true, required: true, search: () => "", facet: { label: (value) => value, hidden: true } }),
    ],
    [f, locale, t, tb, tours, ts],
  )
  const count = (test: (row: DepartureRow) => boolean) => (data ? data.filter(test).length : null)
  const views: TableView[] = [
    { id: "upcoming", label: t("views.upcoming"), filters: { q_upcoming: ["1"] }, sort: [{ id: "start", desc: false }], count: count((row) => row.upcoming) },
    { id: "risk", label: t("views.risk"), filters: { q_risk: ["1"] }, sort: [{ id: "start", desc: false }], count: count((row) => row.upcoming && row.view.atRisk) },
    { id: "full", label: t("views.full"), filters: { q_upcoming: ["1"], status: ["few_seats", "sold_out", "waitlist"] }, sort: [{ id: "start", desc: false }], count: count((row) => row.upcoming && ["few_seats", "sold_out", "waitlist"].includes(row.view.status)) },
    { id: "blackout", label: t("views.blackout"), filters: { q_blackout: ["1"] }, count: count((row) => row.upcoming && Boolean(row.blackoutId)) },
    { id: "past", label: t("views.past"), filters: { q_upcoming: ["0"] }, sort: [{ id: "start", desc: true }], count: count((row) => !row.upcoming) },
  ]
  return (
    <div className="console-page" data-departures-list="">
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <>
            <DepartureTools tours={tours} />
            <DeparturesViews current="list" />
          </>
        }
        updatedAt={dataUpdatedAt || undefined}
        onRefresh={() => void refetch()}
        refreshing={isFetching}
      />
      <DataTable<DepartureRow>
        id="departures"
        label={t("title")}
        rows={data}
        status={status}
        onRetry={() => void refetch()}
        columns={columns}
        getRowId={(row) => row.view.id}
        rowLink={(row) => ({ route: "admin.departures.detail", params: { id: row.view.id } })}
        views={views}
        searchPlaceholder={t("search")}
        empty={{ title: t("emptyTitle"), body: t("emptyBody") }}
        rowActions={(row) => [
          { id: "open", label: t("open"), link: { route: "admin.departures.detail", params: { id: row.view.id } } },
          { id: "bookings", label: t("seeBookings"), link: { route: "admin.departures.detail", params: { id: row.view.id }, query: { tab: "bookings" } } },
        ]}
        countLabel={(shown, total) => (shown === total ? t("count", { count: total }) : t("countOf", { shown, total }))}
      />
    </div>
  )
}
