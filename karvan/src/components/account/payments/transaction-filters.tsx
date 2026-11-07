"use client"

import { useTranslations } from "next-intl"

import { MiniSelect } from "@/components/site/tours/mini-select"

import type { TransactionFilter, TransactionRow } from "./transactions"

/** The history's three filters, arriving when "Filters" is pressed or hovered. Only the values these rows have are offered. */
export default function TransactionFilters({ rows, filter, setFilter }: { rows: TransactionRow[]; filter: TransactionFilter; setFilter: (change: Partial<TransactionFilter>) => void }) {
  const t = useTranslations("account.payments.history")
  const statuses = [...new Set(rows.map((row) => row.status))]
  const methods = [...new Set(rows.map((row) => row.method))]
  const trips = [...new Map(rows.map((row) => [row.bookingId, row.trip])).entries()]
  return (
    <div className="account-toolbar" data-filters="">
      <MiniSelect label={t("filterStatus")} prefix={t("filterStatusPrefix")} value={filter.status ?? "all"} options={[{ id: "all", label: t("all") }, ...statuses.map((id) => ({ id, label: t(`statuses.${id}`) }))]} onChange={(id) => setFilter({ status: id === "all" ? null : id })} className="w-full sm:w-52" align="start" />
      <MiniSelect label={t("filterMethod")} prefix={t("filterMethodPrefix")} value={filter.method ?? "all"} options={[{ id: "all", label: t("all") }, ...methods.map((id) => ({ id, label: t(`methods.${id}`) }))]} onChange={(id) => setFilter({ method: id === "all" ? null : id })} className="w-full sm:w-56" align="start" />
      <MiniSelect label={t("filterTrip")} prefix={t("filterTripPrefix")} value={filter.trip ?? "all"} options={[{ id: "all", label: t("allTrips") }, ...trips.map(([id, title]) => ({ id, label: title }))]} onChange={(id) => setFilter({ trip: id === "all" ? null : id })} className="w-full sm:w-72" align="start" />
    </div>
  )
}
