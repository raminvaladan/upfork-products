"use client"

import { BellRing, Copy, Eye } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useMemo, useState } from "react"
import { toast } from "sonner"
import * as z from "zod/mini"

import { useConsoleFormat } from "@/components/admin/dashboard/format"
import { BarsChart, ComboChart, DonutChart } from "@/components/charts/kit/charts"
import { ChartFrame, useChartDir } from "@/components/charts/kit/frame"
import { BarList, FunnelBars, Heatmap, Sparkline } from "@/components/charts/kit/plain"
import { col, StatusChip } from "@/components/data-table/columns"
import { DataTable } from "@/components/data-table/data-table"
import type { Tone } from "@/components/data-table/types"
import { SavedLine, useAutosave } from "@/components/forms/autosave"
import { diffValues, DiffReview, type Change } from "@/components/forms/diff-review"
import { Dropzone, type DroppedFile } from "@/components/forms/dropzone"
import { FormAlert, KitCountry, KitDate, KitPhone, KitSelect, KitSwitch, KitText, KitTextarea, useKitForm } from "@/components/forms/kit"
import { RichTextField } from "@/components/forms/rich-text"
import { Wizard } from "@/components/forms/wizard"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useBookingRows, useDashboardPart } from "@/lib/api/console-hooks"
import { addDays } from "@/lib/clock"
import { useToday } from "@/lib/clock-react"
import { isEmail } from "@/lib/digits"
import { separator } from "@/lib/i18n/locales"
import { periodOf } from "@/stores/console"

import { Block } from "../primitives"

type Part = "table" | "charts" | "forms"

export function KitSections({ part }: { part: Part }) {
  return part === "table" ? <KitTable /> : part === "charts" ? <KitCharts /> : <KitForms />
}

// ---- The DataTable over every booking ------------------------------------------------------------------------------------------

type BookingRow = NonNullable<ReturnType<typeof useBookingRows>["data"]>[number]

const TONES: Record<string, Tone> = { pending: "warning", confirmed: "lapis", deposit_paid: "accent", fully_paid: "success", completed: "neutral", cancelled: "destructive" }

function KitTable() {
  const t = useTranslations("admin.kit.table")
  const ts = useTranslations("admin.status")
  const tc = useTranslations("admin.dashboard.channels.names")
  const f = useConsoleFormat()
  const { data, status, refetch } = useBookingRows()
  const columns = useMemo(
    () => [
      col.text<BookingRow>("ref", { header: t("ref"), value: (row) => row.booking.id, primary: true, pin: "start", size: 150, cell: (row) => <bdi dir="ltr" className="font-mono text-[0.8125rem] font-semibold">{row.booking.id}</bdi> }),
      col.person<BookingRow>("customer", { header: t("customer"), value: (row) => row.customer?.name[f.locale] ?? "", avatar: (row) => row.customer?.avatarSeed ?? null, search: (row) => `${row.customer?.name.en ?? ""} ${row.customer?.name.fa ?? ""}`, csv: (row) => row.customer?.name[f.locale] ?? "", size: 200, card: true }),
      col.text<BookingRow>("tour", { header: t("tour"), value: (row) => row.tour?.title[f.locale] ?? "", search: (row) => `${row.tour?.title.en ?? ""} ${row.tour?.title.fa ?? ""}`, size: 240, card: true }),
      col.status<BookingRow>("status", { header: t("status"), value: (row) => row.booking.status, label: (value) => ts(value as "pending"), tone: (value) => TONES[value] ?? "neutral", facet: { label: (value) => ts(value as "pending"), order: ["pending", "confirmed", "deposit_paid", "fully_paid", "completed", "cancelled"] } }),
      col.status<BookingRow>("channel", { header: t("channel"), value: (row) => row.booking.channel, label: (value) => tc(value as "direct"), tone: () => "neutral", facet: { label: (value) => tc(value as "direct"), order: ["direct", "organic", "paid", "agents", "referrals"] }, size: 140 }),
      col.date<BookingRow>("start", { header: t("start"), value: (row) => row.booking.startDate, card: true }),
      col.number<BookingRow>("seats", { header: t("seats"), value: (row) => row.seats, size: 96 }),
      col.money<BookingRow>("total", { header: t("total"), value: (row) => row.booking.totalCents, card: true }),
      col.progress<BookingRow>("paid", { header: t("paid"), value: (row) => (row.booking.totalCents === 0 ? 0 : row.money.paidCents / row.booking.totalCents), size: 150 }),
      col.date<BookingRow>("created", { header: t("created"), value: (row) => row.booking.createdAt.slice(0, 10), hidden: true }),
    ],
    [t, ts, tc, f.locale],
  )
  return (
    <Block title={t("title")} note={t("note", { count: data?.length ?? 320 })}>
      <DataTable
        id="ds-bookings"
        label={t("title")}
        rows={data}
        status={status}
        onRetry={() => void refetch()}
        columns={columns}
        getRowId={(row) => row.booking.id}
        rowLink={(row) => ({ route: "admin.bookings.detail", params: { ref: row.booking.id } })}
        peek={(row) => (
          <dl className="grid grid-cols-1 gap-3 text-sm" data-peek-body="">
            <div>
              <dt className="text-xs text-muted-foreground">{t("customer")}</dt>
              <dd className="font-medium">{row.customer?.name[f.locale]}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t("tour")}</dt>
              <dd>{row.tour?.title[f.locale]}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t("dates")}</dt>
              <dd className="kit-num">{`${f.day(row.booking.startDate, "medium")} – ${f.day(row.booking.endDate, "medium")}`}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t("status")}</dt>
              <dd>
                <StatusChip tone={TONES[row.booking.status] ?? "neutral"}>{ts(row.booking.status)}</StatusChip>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t("money")}</dt>
              <dd className="kit-num">{t("moneyLine", { paid: f.moneyExact(row.money.paidCents), total: f.moneyExact(row.booking.totalCents) })}</dd>
            </div>
          </dl>
        )}
        peekTitle={(row) => row.booking.id}
        views={[
          { id: "all", label: t("views.all") },
          { id: "pending", label: t("views.pending"), filters: { status: ["pending"] } },
          { id: "paid", label: t("views.paid"), filters: { status: ["fully_paid", "completed"] } },
          { id: "cancelled", label: t("views.cancelled"), filters: { status: ["cancelled"] } },
        ]}
        bulkActions={[{ id: "remind", label: t("remind"), Icon: BellRing, run: (rows) => void toast.success(t("reminded", { count: rows.length }), { description: t("remindedBody") }) }]}
        rowActions={(row) => [
          { id: "open", label: t("open"), Icon: Eye, link: { route: "admin.bookings.detail", params: { ref: row.booking.id } } },
          { id: "copy", label: t("copy"), Icon: Copy, run: () => void navigator.clipboard?.writeText(row.booking.id).then(() => toast.success(t("copied", { ref: row.booking.id }))) },
        ]}
        searchPlaceholder={t("search")}
        countLabel={(shown, total) => (shown === total ? t("count", { count: total }) : t("countOf", { shown, total }))}
        maxHeight="34rem"
      />
    </Block>
  )
}

// ---- Every chart type -------------------------------------------------------------------------------------------------------------

function KitCharts() {
  const t = useTranslations("admin.kit.charts")
  const td = useTranslations("admin.dashboard")
  const ts = useTranslations("admin.status")
  const f = useConsoleFormat()
  const { rtl } = useChartDir()
  const today = useToday()
  const period = periodOf({ preset: "90d" }, today)
  const revenue = useDashboardPart("revenue", period)
  const channels = useDashboardPart("channels", period)
  const pipeline = useDashboardPart("pipeline", period)
  const funnel = useDashboardPart("funnel", period)
  const destinations = useDashboardPart("destinations", period)
  const occupancy = useDashboardPart("occupancy", period)
  const kpis = useDashboardPart("kpis", period)
  const wait = <Skeleton className="h-64 rounded-base" />
  const total = (pipeline.data ?? []).reduce((sum, row) => sum + row.count, 0)
  const colors: Record<string, string> = { pending: "var(--chart-2)", confirmed: "var(--chart-3)", deposit_paid: "var(--chart-6)", fully_paid: "var(--chart-1)", completed: "var(--chart-5)", cancelled: "var(--chart-4)" }
  return (
    <div className="grid grid-cols-1 gap-10 xl:grid-cols-2" data-ds-charts="">
      <Block title={t("combo")} note={t("comboNote")} className="xl:col-span-2">
        {revenue.data ? (
          <ChartFrame
            name={t("combo")}
            summary={td("revenue.summary", { days: 90, revenue: f.money(revenue.data.reduce((sum, point) => sum + point.revenueCents, 0)), bookings: f.number(revenue.data.reduce((sum, point) => sum + point.bookings, 0)), before: f.money(revenue.data.reduce((sum, point) => sum + point.previousRevenueCents, 0)) })}
            table={{ columns: [{ id: "from", header: td("revenue.columns.from"), kind: "date" }, { id: "revenue", header: td("revenue.columns.revenue"), kind: "money", align: "end" }], rows: revenue.data.map((point) => ({ from: point.from, revenue: point.revenueCents })), format: (column, raw) => (column === "from" ? f.day(String(raw), "medium") : f.money(Number(raw))) }}
          >
            <ComboChart data={revenue.data.map((point) => ({ key: point.from, label: f.day(point.from), area: point.revenueCents, bars: point.bookings, ghost: point.previousRevenueCents }))} names={{ area: td("revenue.revenue"), bars: td("revenue.bookings"), ghost: td("revenue.before") }} formatArea={f.money} formatBars={f.number} formatTick={f.moneyCompact} ghost />
          </ChartFrame>
        ) : (
          wait
        )}
      </Block>
      <Block title={t("bars")} note={t("barsNote")}>
        {channels.data ? (
          <ChartFrame name={t("bars")} summary={td("channels.summary", { list: channels.data.map((row) => `${td(`channels.names.${row.channel}`)} ${f.money(row.revenueCents)}`).join(separator(f.locale)) })} table={{ columns: [{ id: "channel", header: td("channels.channel") }, { id: "revenue", header: td("channels.revenue"), kind: "money", align: "end" }], rows: channels.data.map((row) => ({ channel: td(`channels.names.${row.channel}`), revenue: row.revenueCents })), format: (column, raw) => (column === "revenue" ? f.money(Number(raw)) : String(raw)) }}>
            <BarsChart data={channels.data.map((row) => ({ key: row.channel, label: td(`channels.names.${row.channel}`), value: row.revenueCents }))} names={{ value: td("channels.revenue") }} format={f.money} formatTick={f.moneyCompact} />
          </ChartFrame>
        ) : (
          wait
        )}
      </Block>
      <Block title={t("donut")} note={t("donutNote")}>
        {pipeline.data ? (
          <ChartFrame name={t("donut")} summary={td("pipeline.summary", { total: f.number(total), list: pipeline.data.map((row) => `${ts(row.status)} ${f.number(row.count)}`).join(separator(f.locale)) })} table={{ columns: [{ id: "status", header: td("pipeline.status") }, { id: "count", header: td("pipeline.count"), kind: "number", align: "end" }], rows: pipeline.data.map((row) => ({ status: ts(row.status), count: row.count })), format: (column, raw) => (column === "count" ? f.number(Number(raw)) : String(raw)) }}>
            <div className="flex flex-wrap items-center gap-6">
              <DonutChart slices={pipeline.data.map((row) => ({ key: row.status, name: ts(row.status), value: row.count, color: colors[row.status] ?? "var(--chart-1)" }))} total={f.number(total)} totalLabel={td("pipeline.bookings")} format={f.number} size={160} />
              <ul className="grid min-w-0 flex-1 gap-1 text-[0.8125rem]">
                {pipeline.data.map((row) => (
                  <li key={row.status} className="flex items-center gap-2">
                    <span className="pipeline-swatch" style={{ backgroundColor: colors[row.status] }} aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">{ts(row.status)}</span>
                    <span className="kit-num font-semibold">{f.number(row.count)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </ChartFrame>
        ) : (
          wait
        )}
      </Block>
      <Block title={t("funnel")} note={t("funnelNote")}>
        {funnel.data ? (
          <FunnelBars steps={funnel.data.map((step, index) => ({ id: step.id, label: td(`funnel.steps.${step.id}`), count: f.number(step.count), share: (funnel.data?.[0]?.count ?? 0) === 0 ? 0 : step.count / (funnel.data?.[0]?.count ?? 1), step: index === 0 ? "" : td("funnel.carried", { rate: f.percent(step.fromPrevious, 1) }), drop: index === 0 ? null : f.number(step.dropOff) }))} dropLabel={(drop) => td("funnel.dropped", { count: drop })} />
        ) : (
          wait
        )}
      </Block>
      <Block title={t("barlist")} note={t("barlistNote")}>
        {destinations.data ? (
          <BarList items={destinations.data.slice(0, 6).map((row) => ({ key: row.destination.id, label: row.destination.name[f.locale], value: f.money(row.revenueCents), share: (destinations.data?.[0]?.revenueCents ?? 0) === 0 ? 0 : row.revenueCents / (destinations.data?.reduce((sum, item) => sum + item.revenueCents, 0) ?? 1) }))} />
        ) : (
          wait
        )}
      </Block>
      <Block title={t("spark")} note={t("sparkNote")}>
        {kpis.data ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {kpis.data.map((kpi) => (
              <li key={kpi.id} className="kpi-card">
                <span className="kpi-label">{td(`kpis.names.${kpi.id}`)}</span>
                <Sparkline values={kpi.sparkline} rtl={rtl} className="h-8 w-full" />
              </li>
            ))}
          </ul>
        ) : (
          wait
        )}
      </Block>
      <Block title={t("heatmap")} note={t("heatmapNote")} className="xl:col-span-2">
        {occupancy.data ? (
          <Heatmap
            caption={t("heatmap")}
            rowHead={td("occupancy.tour")}
            empty={td("occupancy.noDeparture")}
            columns={occupancy.data.weeks.map((week) => ({ key: week.from, label: f.day(week.from), long: td("occupancy.week", { from: f.day(week.from, "medium"), to: f.day(week.to, "medium") }) }))}
            rows={occupancy.data.rows.map((row) => ({ key: row.tour.id, label: row.tour.title[f.locale], cells: row.cells.map((cell) => (cell ? { share: cell.occupancy, text: f.percent(cell.occupancy) } : null)) }))}
            cellLabel={(rowIndex, columnIndex) => {
              const row = occupancy.data?.rows[rowIndex]
              const cell = row?.cells[columnIndex]
              const week = occupancy.data?.weeks[columnIndex]
              return row && cell && week ? td("occupancy.cell", { tour: row.tour.title[f.locale], from: f.day(week.from, "medium"), share: f.percent(cell.occupancy) }) : td("occupancy.noDeparture")
            }}
          />
        ) : (
          wait
        )}
      </Block>
    </div>
  )
}

// ---- Every form piece ----------------------------------------------------------------------------------------------------------------

const schema = z.object({
  name: z.string().check(z.minLength(1, "required"), z.minLength(2, "min:2"), z.maxLength(80, "max:80")),
  email: z.string().check(z.minLength(1, "required"), z.refine(isEmail, "email")),
  phone: z.string().check(z.minLength(6, "phone")),
  phoneCountry: z.string(),
  country: z.string().check(z.minLength(2, "required")),
  start: z.string().check(z.minLength(10, "required")),
  style: z.string().check(z.minLength(1, "required")),
  address: z.string(),
  notes: z.string(),
  vip: z.boolean(),
})
type KitValues = z.infer<typeof schema>

function KitForms() {
  const t = useTranslations("admin.kit.forms")
  const locale = useLocale()
  const today = useToday()
  const defaults: KitValues = { name: "", email: "", phone: "", phoneCountry: "tr", country: "", start: "", style: "", address: "", notes: "", vip: false }
  const form = useKitForm(schema, defaults)
  const autosave = useAutosave(form, "ds-kit-contact")
  const [story, setStory] = useState("")
  const [files, setFiles] = useState<DroppedFile[]>([])
  const styles = ["culture", "food", "nature", "adventure"].map((value) => ({ value, label: t(`styles.${value as "culture"}`) }))
  const errorCount = Object.keys(form.formState.errors).length

  // An edit with its diff review: a supplier's record as the book might hold it.
  const before = { name: t("sample.name"), email: "bookings@example.com", city: t("sample.city"), terms: t("sample.terms") }
  const [draft, setDraft] = useState(before)
  const [saved, setSaved] = useState(before)
  const [review, setReview] = useState<Change[] | null>(null)
  const labels: Record<string, string> = { name: t("edit.name"), email: t("edit.email"), city: t("edit.city"), terms: t("edit.terms") }

  return (
    <div className="grid grid-cols-1 gap-12" data-ds-forms="">
      <Block title={t("wizard")} note={t("wizardNote")}>
        <div className="grid gap-3 rounded-card border bg-card p-4 sm:p-6">
          <FormAlert count={errorCount} />
          <Wizard
            form={form}
            submitLabel={t("submit")}
            onSubmit={(values) => {
              toast.success(t("submitted", { name: values.name }), { description: t("submittedBody") })
            }}
            aside={<SavedLine state={autosave} />}
            steps={[
              {
                id: "contact",
                title: t("steps.contact"),
                description: t("steps.contactBody"),
                fields: ["name", "email", "phone", "country"],
                render: () => (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <KitText form={form} name="name" label={t("fields.name")} placeholder={t("placeholders.name")} autoComplete="off" />
                    <KitText form={form} name="email" label={t("fields.email")} placeholder="info@example.com" ltr type="email" inputMode="email" autoComplete="off" />
                    <KitPhone form={form} name="phone" country="phoneCountry" label={t("fields.phone")} countryLabel={t("fields.phoneCountry")} placeholder="555 010 0142" />
                    <KitCountry form={form} name="country" label={t("fields.country")} placeholder={t("placeholders.country")} />
                  </div>
                ),
              },
              {
                id: "trip",
                title: t("steps.trip"),
                description: t("steps.tripBody"),
                fields: ["start", "style"],
                render: () => (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <KitDate form={form} name="start" label={t("fields.start")} placeholder={t("placeholders.start")} from={today} to={addDays(today, 540)} />
                    <KitSelect form={form} name="style" label={t("fields.style")} options={styles} placeholder={t("placeholders.style")} />
                    <KitTextarea form={form} name="address" label={t("fields.address")} placeholder={t("placeholders.address")} optional={t("optional")} rows={3} className="sm:col-span-2" />
                  </div>
                ),
              },
              {
                id: "details",
                title: t("steps.details"),
                description: t("steps.detailsBody"),
                fields: [],
                render: () => (
                  <div className="grid grid-cols-1 gap-5">
                    <RichTextField id="kit-story" label={t("fields.story")} value={story} onChange={setStory} placeholder={t("placeholders.story")} hint={t("hints.story")} />
                    <Dropzone id="kit-files" label={t("fields.files")} files={files} onFiles={setFiles} />
                    <KitSwitch form={form} name="vip" label={t("fields.vip")} hint={t("hints.vip")} />
                  </div>
                ),
              },
            ]}
          />
        </div>
      </Block>
      <Block title={t("diff")} note={t("diffNote")}>
        <form
          className="grid gap-4 rounded-card border bg-card p-4 sm:grid-cols-2 sm:p-6"
          onSubmit={(event) => {
            event.preventDefault()
            const changes = diffValues(saved, draft, (path) => labels[path] ?? path)
            if (changes.length === 0) return void toast(t("noChanges"))
            setReview(changes)
          }}
          data-ds-edit=""
          lang={locale}
        >
          {(["name", "email", "city", "terms"] as const).map((key) => (
            <label key={key} className="grid gap-1.5 text-sm">
              <span className="checkout-label">{labels[key]}</span>
              <input value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} className="dt-input" dir={key === "email" ? "ltr" : "auto"} data-edit-field={key} />
            </label>
          ))}
          <div className="flex justify-end sm:col-span-2">
            <Button type="submit" data-edit-save="">
              {t("saveChanges")}
            </Button>
          </div>
        </form>
        <DiffReview
          open={review !== null}
          onOpenChange={(open) => !open && setReview(null)}
          changes={review ?? []}
          onConfirm={() => {
            setSaved(draft)
            setReview(null)
            toast.success(t("savedChanges"))
          }}
        />
      </Block>
    </div>
  )
}
