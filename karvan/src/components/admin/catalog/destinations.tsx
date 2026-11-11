"use client"

import { useLocale, useTranslations } from "next-intl"
import { useMemo } from "react"

import { PlacesMap } from "@/components/admin/dashboard/destinations"
import { useConsoleFormat } from "@/components/admin/dashboard/format"
import { PageHeader } from "@/components/admin/page-header"
import { col } from "@/components/data-table/columns"
import { DataTable } from "@/components/data-table/data-table"
import type { ColumnSpec } from "@/components/data-table/types"
import { Flag } from "@/components/media/flag"
import { KarvanImage } from "@/components/media/karvan-image"
import { catalogOpsApi, type DestinationRowView } from "@/lib/api/catalog-ops"
import { useApiQuery } from "@/lib/api/hooks"
import { bestMonthName } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { destinationPhotoId } from "@/lib/mock/photos"

type Row = DestinationRowView

/** §10.8, row 55: every destination with its tours, dates and stays, on a map and in a table; a row opens its editor. */
export function DestinationsListPage() {
  const t = useTranslations("adminCatalog.destinations")
  const locale = useLocale() as Locale
  const f = useConsoleFormat()
  const { data, status, refetch, dataUpdatedAt, isFetching } = useApiQuery(["catalog", "destinationRows"], () => catalogOpsApi.destinationRows())
  const regionName = (id: string) => data?.find((row) => row.destination.region === id)?.region?.[locale] ?? id
  const columns = useMemo<ColumnSpec<Row>[]>(
    () => [
      col.text<Row>("name", {
        header: t("name"),
        value: (row) => row.destination.name[locale],
        primary: true,
        pin: "start",
        size: 260,
        search: (row) => `${row.destination.name.en} ${row.destination.name.fa} ${row.destination.country.en} ${row.destination.country.fa} ${row.destination.slug}`,
        cell: (row) => (
          <span className="cat-name">
            <KarvanImage id={row.destination.photos?.hero ?? destinationPhotoId(row.destination.slug, "cover")} alt="" sizes="48px" ratio="1 / 1" className="cat-thumb" />
            <span className="min-w-0">
              <bdi dir="auto" className="block truncate font-medium">
                {row.destination.name[locale]}
              </bdi>
              <span className="flex items-center gap-1.5 text-[0.75rem] text-muted-foreground">
                <Flag code={row.destination.countryCode} />
                <bdi dir="auto" className="truncate">
                  {row.destination.country[locale]}
                </bdi>
              </span>
            </span>
          </span>
        ),
      }),
      col.text<Row>("region", { header: t("region"), value: (row) => row.destination.region, label: (value) => regionName(value), cell: (row) => <span>{row.region?.[locale] ?? row.destination.region}</span>, facet: { label: (value) => regionName(value) }, size: 170, card: true }),
      col.number<Row>("tours", { header: t("tours"), value: (row) => row.tours, size: 100, card: true }),
      col.number<Row>("upcoming", { header: t("upcoming"), value: (row) => row.upcoming, size: 120 }),
      col.number<Row>("stays", { header: t("stays"), value: (row) => row.stays, size: 100 }),
      col.custom<Row>("best", { header: t("best"), value: (row) => row.destination.bestMonths[0] ?? 0, cell: (row) => <span className="text-[0.8125rem]">{row.destination.bestMonths.map((month) => bestMonthName(locale, month)).join(locale === "fa" ? "، " : ", ")}</span>, csv: (row) => row.destination.bestMonths.join(" "), size: 230, align: "start" }),
      col.money<Row>("cost", { header: t("cost"), value: (row) => row.destination.costPerDayUsd * 100, size: 130 }),
      col.status<Row>("edited", { header: t("edited"), value: (row) => (row.edited ? "edited" : "seed"), label: (value) => t(`editedStates.${value}` as "editedStates.seed"), tone: (value) => (value === "edited" ? "lapis" : "neutral"), facet: { label: (value) => t(`editedStates.${value}` as "editedStates.seed") }, size: 140 }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the region's words come with the rows
    [locale, t, data],
  )
  return (
    <div className="console-page" data-destinations-list="">
      <PageHeader title={t("title")} description={t("description")} updatedAt={dataUpdatedAt || undefined} onRefresh={() => void refetch()} refreshing={isFetching} />
      <section className="cat-panel" aria-labelledby="cat-dest-map">
        <h2 id="cat-dest-map" className="cat-panel-title">
          {t("map")}
        </h2>
        {data ? <PlacesMap places={data.map((row) => ({ destination: row.destination, weight: Math.max(1, row.upcoming) }))} label={t("mapLabel", { count: f.number(data.length) })} /> : <div className="dest-map cat-places-map" aria-hidden="true" />}
        <p className="mt-2 text-xs text-muted-foreground">{t("mapNote")}</p>
      </section>
      <DataTable<Row>
        id="destinations"
        label={t("title")}
        rows={data}
        status={status}
        onRetry={() => void refetch()}
        columns={columns}
        getRowId={(row) => row.destination.id}
        rowLink={(row) => ({ route: "admin.destinations.detail", params: { id: row.destination.id } })}
        searchPlaceholder={t("search")}
        rowActions={(row) => [{ id: "edit", label: t("edit"), link: { route: "admin.destinations.detail", params: { id: row.destination.id } } }]}
        countLabel={(shown, total) => (shown === total ? t("count", { count: total }) : t("countOf", { shown, total }))}
      />
    </div>
  )
}
