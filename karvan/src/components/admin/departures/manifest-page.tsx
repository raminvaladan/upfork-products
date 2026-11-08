"use client"

import { BedDouble, Bus, Download, FileDown, LoaderCircle, Megaphone, Settings2, Sparkles, TriangleAlert } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { OpsSelect, parseMoney } from "@/components/admin/bookings/actions"
import { PAY_TONES, STATUS_TONES, useOpsWrite, useStaffId } from "@/components/admin/bookings/shared"
import { useConsoleFormat } from "@/components/admin/dashboard/format"
import { OpsTabs } from "@/components/admin/ops-tabs"
import { PageHeader } from "@/components/admin/page-header"
import { StatusChip } from "@/components/data-table/columns"
import { FieldLabel, TextField } from "@/components/site/checkout/fields"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { hrefFor, routeById } from "@/config/routes"
import { generateRooming, roomCounts, type Room, type RoomType } from "@/lib/admin/rooming"
import { useApiQuery } from "@/lib/api/hooks"
import { opsApi, type Manifest } from "@/lib/api/ops"
import { addMonths } from "@/lib/clock"
import { toLatinDigits } from "@/lib/digits"
import type { Locale } from "@/lib/i18n/locales"
import { DIETARY } from "@/lib/schemas/vocabulary"
import { cn } from "@/lib/utils"

import { DEPARTURE_TONES } from "./views"

const TABS = ["travelers", "rooming", "transport", "bookings", "activity"] as const
type Tab = (typeof TABS)[number]
const TRANSPORT = ["coach", "minibus", "van", "train", "boat", "flight"] as const
const ROOM_TYPES = ["double", "twin", "single", "triple", "family", "share"] as const

export type ManifestTraveler = Manifest["rows"][number]["travelers"][number] & { bookingId: string; messagedAt: string | null; passportSoon: boolean }

/** A passport that ends inside six months of the trip's last day (the action center's rule, P2a). */
const soon = (expiry: string, end: string) => expiry < addMonths(end, 6)

/** §10.5's manifest: who's on the departure and what operations must know, the rooming list, the transport, exports and one message to all. */
export function ManifestPage({ id, initialTab }: { id: string; initialTab: string | null }) {
  const t = useTranslations("adminDepartures.manifest")
  const ts = useTranslations("adminDepartures.status")
  const f = useConsoleFormat()
  const locale = f.locale
  const { data, status, refetch, dataUpdatedAt, isFetching } = useApiQuery(["ops", "manifest", id], () => opsApi.manifest(id))
  const [tab, setTabState] = useState<Tab>(() => (TABS.includes(initialTab as Tab) ? (initialTab as Tab) : "travelers"))
  const [dialog, setDialog] = useState<"message" | "edit" | null>(null)
  const [exporting, setExporting] = useState(false)
  const setTab = (next: Tab) => {
    setTabState(next)
    const url = new URL(window.location.href)
    if (next === "travelers") url.searchParams.delete("tab")
    else url.searchParams.set("tab", next)
    window.history.replaceState(null, "", url)
  }
  const travelers = useMemo<ManifestTraveler[]>(() => (data ? data.rows.flatMap((row) => row.travelers.map((traveler) => ({ ...traveler, bookingId: row.booking.id, messagedAt: row.messagedAt, passportSoon: soon(traveler.passport.expiry, data.departure.endDate) }))) : []), [data])

  if (status === "pending") {
    return (
      <div className="console-page" aria-hidden="true" data-manifest-state="pending">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    )
  }
  if (status === "error") {
    return (
      <div className="console-page">
        <div className="dt-state" role="alert" data-manifest-state="error">
          <p className="text-sm font-semibold">{t("errorTitle")}</p>
          <p className="max-w-sm text-[0.8125rem] text-muted-foreground">{t("errorBody")}</p>
          <Button size="sm" variant="outline" onClick={() => void refetch()} data-manifest-retry="">
            {t("retry")}
          </Button>
        </div>
      </div>
    )
  }
  if (!data) {
    return (
      <div className="console-page">
        <div className="ops-not-found" role="status" data-departure-not-found={id}>
          <p className="ops-not-found-mark" aria-hidden="true">
            {"?"}
          </p>
          <h2 className="type-h3">{t("notFoundTitle")}</h2>
          <p className="max-w-md text-[0.875rem] text-muted-foreground">{t("notFoundBody")}</p>
          <Button render={<IntentLink href={hrefFor(routeById("admin.departures")) as never} />} nativeButton={false}>
            {t("notFoundList")}
          </Button>
        </div>
      </div>
    )
  }
  const { departure } = data
  const seats = data.rows.reduce((sum, row) => sum + row.booking.adults + row.booking.children + row.booking.infants, 0)
  const flags = {
    dietary: travelers.filter((traveler) => traveler.dietary.length > 0).length,
    medical: travelers.filter((traveler) => traveler.medicalFlag).length,
    access: travelers.filter((traveler) => traveler.accessibilityFlag).length,
    passports: travelers.filter((traveler) => traveler.passportSoon).length,
    names: seats - travelers.length,
  }
  const exportCsv = async () => {
    const { buildCsv, downloadCsv } = await import("@/components/data-table/csv")
    const text = buildCsv(
      [
        { header: t("csv.booking"), kind: "text", value: (row: ManifestTraveler) => row.bookingId },
        { header: t("csv.name"), kind: "text", value: (row: ManifestTraveler) => row.name.en },
        { header: t("csv.kind"), kind: "text", value: (row: ManifestTraveler) => t(`kind.${row.kind}`) },
        { header: t("csv.nationality"), kind: "text", value: (row: ManifestTraveler) => row.nationality.toUpperCase() },
        { header: t("csv.birth"), kind: "date", value: (row: ManifestTraveler) => row.dateOfBirth },
        { header: t("csv.passport"), kind: "text", value: (row: ManifestTraveler) => row.passport.masked },
        { header: t("csv.expiry"), kind: "date", value: (row: ManifestTraveler) => row.passport.expiry },
        { header: t("csv.dietary"), kind: "text", value: (row: ManifestTraveler) => row.dietary.map((diet) => t(`diet.${diet}`)).join("; ") },
        { header: t("csv.medical"), kind: "text", value: (row: ManifestTraveler) => (row.medicalFlag ? t("csv.yes") : "") },
        { header: t("csv.access"), kind: "text", value: (row: ManifestTraveler) => (row.accessibilityFlag ? t("csv.yes") : "") },
      ],
      travelers,
    )
    downloadCsv(`karvan-manifest-${departure.id}.csv`, text)
  }
  const exportPdf = async () => {
    setExporting(true)
    try {
      const { downloadManifest } = await import("@/lib/pdf/manifest-doc")
      const keys = ["title", "rooming", "departure", "guide", "seats", "checkIn", "checkOut", "name", "booking", "nationality", "passport", "expiry", "needs", "room", "type", "guests", "medical", "access", "nameToCome", "cot", "sample", "rooms"] as const
      const strings = {
        ...(Object.fromEntries(keys.map((key) => [key, t(`pdf.${key}`)])) as Record<(typeof keys)[number], string>),
        diet: Object.fromEntries(DIETARY.map((diet) => [diet, t(`diet.${diet}`)])),
        roomType: Object.fromEntries(ROOM_TYPES.map((type) => [type, t(`rooming.type.${type}`)])),
        kind: { adult: t("kind.adult"), child: t("kind.child"), infant: t("kind.infant") },
      }
      await downloadManifest(data, generateRooming(roomingInput(data)), locale, strings)
    } catch (error) {
      console.error(error)
      toast.error(t("pdfFailed"))
    } finally {
      setExporting(false)
    }
  }
  return (
    <div className="console-page" data-manifest={departure.id} data-departure-status={departure.status}>
      <PageHeader
        eyebrow={
          <IntentLink href={hrefFor(routeById("admin.departures")) as never} className="underline-offset-2 hover:underline">
            {t("back")}
          </IntentLink>
        }
        title={<bdi dir="auto">{data.tour?.title[locale]}</bdi>}
        description={
          <span className="ops-head-line">
            <StatusChip tone={DEPARTURE_TONES[departure.status] ?? "neutral"}>{ts(departure.status)}</StatusChip>
            <span className="dt-num">{f.day(departure.startDate, "dayMonth")} – {f.day(departure.endDate, "medium")}</span>
            {locale === "fa" ? "، " : " · "}
            <bdi dir="ltr">{departure.id}</bdi>
          </span>
        }
        updatedAt={dataUpdatedAt || undefined}
        onRefresh={() => void refetch()}
        refreshing={isFetching}
      />
      <div className="ops-quick" role="group" aria-label={t("actionsLabel")} data-quick-actions="">
            <Button onClick={() => setDialog("message")} disabled={data.rows.length === 0} data-manifest-action="message">
              <Megaphone aria-hidden="true" className="size-4" />
              {t("messageAll")}
            </Button>
            <Button variant="outline" onClick={() => void exportCsv()} disabled={travelers.length === 0} data-manifest-action="csv">
              <Download aria-hidden="true" className="size-4" />
              {t("csvExport")}
            </Button>
            <Button variant="outline" onClick={() => void exportPdf()} disabled={exporting || data.rows.length === 0} data-manifest-action="pdf">
              {exporting ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : <FileDown aria-hidden="true" className="size-4" />}
              {t("pdfExport")}
            </Button>
            <Button variant="outline" onClick={() => setDialog("edit")} data-manifest-action="edit">
              <Settings2 aria-hidden="true" className="size-4" />
              {t("edit")}
            </Button>
      </div>
      <dl className="ops-seats" data-manifest-seats="">
        {(
          [
            ["capacity", departure.capacity],
            ["sold", departure.sold],
            ["held", departure.held],
            ["left", Math.max(0, departure.seatsLeft)],
            ["waitlist", departure.waitlisted],
          ] as const
        ).map(([key, value]) => (
          <div key={key} data-seat={key}>
            <dt>{t(`seats.${key}`)}</dt>
            <dd className="dt-num">{f.number(value)}</dd>
          </div>
        ))}
        <div data-seat="threshold">
          <dt>{t("seats.threshold")}</dt>
          <dd>{departure.guaranteed ? <span className="text-success-text">{t("guaranteed")}</span> : t("toGo", { count: Math.max(0, (data.tour?.minGroup ?? 0) - departure.sold) })}</dd>
        </div>
        <div data-seat="guide">
          <dt>{t("seats.guide")}</dt>
          <dd>
            <bdi dir="auto">{data.guide?.name[locale] ?? "—"}</bdi>
          </dd>
        </div>
        <div data-seat="price">
          <dt>{t("seats.price")}</dt>
          <dd className="dt-num">{f.money(departure.effectivePriceCents)}</dd>
        </div>
      </dl>
      <OpsTabs label={t("tabsLabel")} tabs={TABS.map((item) => ({ id: item, label: t(`tabs.${item}`), count: item === "travelers" ? travelers.length : item === "bookings" ? data.rows.length : undefined }))} tab={tab} onTab={(next) => setTab(next as Tab)} />
      <div role="tabpanel" aria-label={t(`tabs.${tab}`)} className="ops-tab-panel" data-tab-panel={tab}>
        {tab === "travelers" ? <Travelers travelers={travelers} flags={flags} /> : null}
        {tab === "rooming" ? <Rooming data={data} /> : null}
        {tab === "transport" ? <Transport data={data} seats={seats} /> : null}
        {tab === "bookings" ? <Bookings data={data} /> : null}
        {tab === "activity" ? <ActivityList data={data} /> : null}
      </div>
      {dialog === "message" ? <MessageAll data={data} travelers={seats} onClose={() => setDialog(null)} /> : null}
      {dialog === "edit" ? <EditDeparture data={data} onClose={() => setDialog(null)} /> : null}
    </div>
  )
}

export const roomingInput = (data: Manifest) =>
  data.rows.map((row) => ({
    bookingId: row.booking.id,
    adults: row.booking.adults,
    children: row.booking.children,
    infants: row.booking.infants,
    singleRooms: row.booking.singleRooms,
    travelers: row.travelers.map((traveler) => ({ id: traveler.id, name: traveler.name.en, kind: traveler.kind, relationship: traveler.relationship, gender: traveler.gender, dietary: traveler.dietary })),
  }))

/** Flags at a glance (§10.5): a strip of counts, then each traveler's own chips, the passport only as the book keeps it (its last four). */
function Travelers({ travelers, flags }: { travelers: ManifestTraveler[]; flags: Record<"dietary" | "medical" | "access" | "passports" | "names", number> }) {
  const t = useTranslations("adminDepartures.manifest")
  const f = useConsoleFormat()
  const locale = f.locale
  return (
    <div className="grid gap-4">
      <ul className="ops-flags" aria-label={t("flagsLabel")} data-manifest-flags="">
        {(Object.entries(flags) as [keyof typeof flags, number][]).map(([key, count]) => (
          <li key={key} className={cn("ops-flag", count > 0 && `is-${key}`)} data-flag={key} data-flag-count={count}>
            <span className="dt-num text-lg font-semibold">{f.number(count)}</span>
            <span className="text-xs">{t(`flags.${key}`)}</span>
          </li>
        ))}
      </ul>
      {travelers.length === 0 ? <p className="dt-state text-[0.8125rem] text-muted-foreground">{t("noTravelers")}</p> : null}
      <div className="ops-manifest-table" role="table" aria-label={t("tabs.travelers")} data-manifest-travelers={travelers.length}>
        <div role="row" className="ops-mt-head">
          {(["name", "booking", "nationality", "passport", "dietary", "flags", "messaged"] as const).map((key) => (
            <span key={key} role="columnheader">
              {t(`columns.${key}`)}
            </span>
          ))}
        </div>
        {travelers.map((traveler) => (
          <div key={traveler.id} role="row" className="ops-mt-row" data-manifest-traveler={traveler.id}>
            <span role="cell" className="font-medium">
              <bdi dir="auto">{traveler.name[locale]}</bdi>
              <span className="block text-xs font-normal text-muted-foreground">{t(`kind.${traveler.kind}`)}</span>
            </span>
            <span role="cell">
              <IntentLink href={hrefFor(routeById("admin.bookings.detail"), { params: { ref: traveler.bookingId } }) as never} className="font-mono text-xs text-primary-text underline-offset-2 hover:underline">
                {traveler.bookingId}
              </IntentLink>
            </span>
            <span role="cell" className="font-mono text-xs uppercase">
              {traveler.nationality}
            </span>
            <span role="cell" className="text-xs">
              <bdi dir="ltr">{traveler.passport.masked}</bdi>
              <span className={cn("block dt-num", traveler.passportSoon && "font-semibold text-warning-text")}>
                {traveler.passportSoon ? <TriangleAlert aria-hidden="true" className="me-1 inline size-3" /> : null}
                {t("expires", { date: f.day(traveler.passport.expiry, "medium") })}
              </span>
            </span>
            <span role="cell" className="flex flex-wrap gap-1">
              {traveler.dietary.length === 0 ? <span className="text-xs text-muted-foreground">—</span> : traveler.dietary.map((diet) => <StatusChip key={diet} tone="lapis">{t(`diet.${diet}`)}</StatusChip>)}
            </span>
            <span role="cell" className="flex flex-wrap gap-1">
              {traveler.medicalFlag ? <StatusChip tone="destructive">{t("medical")}</StatusChip> : null}
              {traveler.accessibilityFlag ? <StatusChip tone="accent">{t("access")}</StatusChip> : null}
              {!traveler.medicalFlag && !traveler.accessibilityFlag ? <span className="text-xs text-muted-foreground">—</span> : null}
            </span>
            <span role="cell" className="text-xs" data-messaged={traveler.messagedAt ? "" : undefined}>
              {traveler.messagedAt ? <span className="text-success-text">{t("messaged")}</span> : <span className="text-muted-foreground">—</span>}
            </span>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{t("flagsNote")}</p>
    </div>
  )
}

/** The rooming list generator (§10.5): rooms from each booking's own party, shown as the hotel would read them. */
function Rooming({ data }: { data: Manifest }) {
  const t = useTranslations("adminDepartures.manifest.rooming")
  const f = useConsoleFormat()
  const [rooms, setRooms] = useState<Room[] | null>(null)
  const counts = rooms ? roomCounts(rooms) : {}
  const exportCsv = async () => {
    if (!rooms) return
    const { buildCsv, downloadCsv } = await import("@/components/data-table/csv")
    const rows = rooms.flatMap((room) => room.guests.map((guest, index) => ({ room, guest, index })))
    const text = buildCsv(
      [
        { header: t("csv.room"), kind: "number", value: (row: (typeof rows)[number]) => row.room.number },
        { header: t("csv.type"), kind: "text", value: (row: (typeof rows)[number]) => t(`type.${row.room.type}`) },
        { header: t("csv.guest"), kind: "text", value: (row: (typeof rows)[number]) => row.guest.name ?? t("nameToCome") },
        { header: t("csv.kind"), kind: "text", value: (row: (typeof rows)[number]) => t(`kind.${row.guest.kind}`) },
        { header: t("csv.booking"), kind: "text", value: (row: (typeof rows)[number]) => row.room.bookingId },
        { header: t("csv.checkIn"), kind: "date", value: () => data.departure.startDate },
        { header: t("csv.checkOut"), kind: "date", value: () => data.departure.endDate },
        { header: t("csv.cot"), kind: "text", value: (row: (typeof rows)[number]) => (row.room.cot && row.index === 0 ? t("csv.yes") : "") },
      ],
      rows,
    )
    downloadCsv(`karvan-rooming-${data.departure.id}.csv`, text)
  }
  return (
    <div className="grid gap-4" data-rooming={rooms ? rooms.length : ""}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-[0.8125rem] text-muted-foreground">{t("intro")}</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setRooms(generateRooming(roomingInput(data)))} disabled={data.rows.length === 0} data-rooming-generate="">
            <Sparkles aria-hidden="true" className="size-4" />
            {rooms ? t("again") : t("generate")}
          </Button>
          {rooms ? (
            <Button variant="outline" onClick={() => void exportCsv()} data-rooming-csv="">
              <Download aria-hidden="true" className="size-4" />
              {t("csvExport")}
            </Button>
          ) : null}
        </div>
      </div>
      {rooms ? (
        <>
          <p className="text-sm font-semibold" data-rooming-summary="">
            {t("summary", { count: rooms.length })}{" "}
            <span className="font-normal text-muted-foreground">
              {(Object.entries(counts) as [RoomType, number][]).map(([type, count]) => t("countOf", { count, type: t(`type.${type}`) })).join(f.locale === "fa" ? "، " : ", ")}
            </span>
          </p>
          <ol className="ops-rooms" data-rooms="">
            {rooms.map((room, index) => (
              <li key={room.number} className="ops-room" data-room={room.number} data-room-type={room.type} style={{ "--i": index } as React.CSSProperties}>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <BedDouble aria-hidden="true" className="size-4 text-primary-text" />
                    {t("room", { number: room.number })}
                  </span>
                  <StatusChip tone={room.type === "share" ? "warning" : "neutral"}>{t(`type.${room.type}`)}</StatusChip>
                </div>
                <ul className="grid gap-0.5 text-[0.8125rem]">
                  {room.guests.map((guest, at) => (
                    <li key={at} className="flex items-center justify-between gap-2">
                      <bdi dir="ltr" className={cn("truncate", !guest.name && "text-muted-foreground italic")}>
                        {guest.name ?? t("nameToCome")}
                      </bdi>
                      <span className="text-xs text-muted-foreground">{t(`kind.${guest.kind}`)}</span>
                    </li>
                  ))}
                </ul>
                <p className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                  <span className="font-mono">{room.bookingId}</span>
                  {room.cot ? <span>{t("cot")}</span> : null}
                  {room.type === "share" ? <span>{t("shareNote")}</span> : null}
                </p>
              </li>
            ))}
          </ol>
          <p className="text-xs text-muted-foreground">{t("rules")}</p>
        </>
      ) : (
        <p className="dt-state text-[0.8125rem] text-muted-foreground" data-rooming-empty="">
          {data.rows.length === 0 ? t("noBookings") : t("notYet")}
        </p>
      )}
    </div>
  )
}

/** Transport assignment (§10.5): how the group moves, from whom, where and when it's picked up, saved on the departure and audited. */
function Transport({ data, seats }: { data: Manifest; seats: number }) {
  const t = useTranslations("adminDepartures.manifest.transport")
  const locale = useLocale() as Locale
  const staffId = useStaffId()
  const current = data.departure.transport
  const suggested = seats <= 7 ? "van" : seats <= 16 ? "minibus" : "coach"
  const [kind, setKind] = useState<string>(current?.kind ?? suggested)
  const [supplier, setSupplier] = useState<string>(current?.supplierId ?? "none")
  const [vehicle, setVehicle] = useState(current?.vehicle ?? "")
  const [pickup, setPickup] = useState(current?.pickup ?? "")
  const [time, setTime] = useState(current?.pickupTime ?? "08:00")
  const save = useOpsWrite(
    () => opsApi.updateDeparture(data.departure.id, { transport: { kind: kind as (typeof TRANSPORT)[number], supplierId: supplier === "none" ? null : supplier, vehicle: vehicle.trim(), pickup: pickup.trim(), pickupTime: toLatinDigits(time.trim()) } }, staffId),
    () => toast.success(t("saved")),
  )
  const timeOk = /^([01]\d|2[0-3]):[0-5]\d$/.test(toLatinDigits(time.trim()))
  return (
    <form
      className="ops-panel grid max-w-3xl gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        if (timeOk) void save.run(undefined)
      }}
      data-transport={current?.kind ?? ""}
    >
      <p className="text-[0.8125rem] text-muted-foreground">
        <Bus aria-hidden="true" className="me-1.5 inline size-4" />
        {t("suggest", { seats, kind: t(`kind.${suggested}`) })}
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <OpsSelect id="transport-kind" label={t("vehicleKind")} value={kind} onValue={setKind} options={TRANSPORT.map((value) => ({ value, label: t(`kind.${value}`) }))} />
        <OpsSelect id="transport-supplier" label={t("supplier")} value={supplier} onValue={setSupplier} options={[{ value: "none", label: t("ourOwn") }, ...data.suppliers.map((item) => ({ value: item.id, label: item.name[locale] }))]} />
        <TextField id="transport-vehicle" label={t("vehicle")} value={vehicle} onValue={setVehicle} placeholder={t("vehiclePlaceholder")} optional={t("optional")} dir="auto" />
        <TextField id="transport-time" label={t("time")} value={time} onValue={setTime} placeholder="07:30" ltr inputMode="numeric" problem={timeOk ? undefined : { code: "time" }} errorScope="admin.form.errors" />
        <div className="sm:col-span-2">
          <TextField id="transport-pickup" label={t("pickup")} value={pickup} onValue={setPickup} placeholder={t("pickupPlaceholder")} dir="auto" />
        </div>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={save.isPending} data-transport-save="">
          {t("save")}
        </Button>
      </div>
    </form>
  )
}

function Bookings({ data }: { data: Manifest }) {
  const t = useTranslations("adminDepartures.manifest")
  const ts = useTranslations("admin.status")
  const tp = useTranslations("adminBookings.payment")
  const f = useConsoleFormat()
  return (
    <div className="grid gap-4">
      <ul className="grid gap-2" data-manifest-bookings="">
        {data.rows.length === 0 ? <p className="text-[0.8125rem] text-muted-foreground">{t("noBookings")}</p> : null}
        {data.rows.map((row) => (
          <li key={row.booking.id}>
            <IntentLink href={hrefFor(routeById("admin.bookings.detail"), { params: { ref: row.booking.id } }) as never} className="ops-row ops-row-link" data-manifest-booking={row.booking.id}>
              <span className="min-w-0 flex-1">
                <span className="block font-mono text-sm font-semibold">{row.booking.id}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  <bdi dir="auto">{row.customer?.name[f.locale]}</bdi>
                  {f.locale === "fa" ? "، " : " · "}
                  {t("seatsCount", { count: row.booking.adults + row.booking.children + row.booking.infants })}
                </span>
              </span>
              <StatusChip tone={STATUS_TONES[row.booking.status]}>{ts(row.booking.status)}</StatusChip>
              <StatusChip tone={PAY_TONES[row.money.paymentStatus] ?? "neutral"}>{tp(row.money.paymentStatus)}</StatusChip>
            </IntentLink>
          </li>
        ))}
      </ul>
      {data.waitlist.length > 0 ? (
        <section className="ops-panel" aria-label={t("waitlist")}>
          <h2 className="text-sm font-semibold">{t("waitlist")}</h2>
          <ul className="grid gap-1 text-[0.8125rem]" data-manifest-waitlist={data.waitlist.length}>
            {data.waitlist.map((entry) => (
              <li key={entry.id} className="flex justify-between gap-2">
                <bdi dir="auto">{entry.name?.[f.locale] ?? "—"}</bdi>
                <span className="dt-num text-muted-foreground">{t("seatsCount", { count: entry.seats })}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}

function ActivityList({ data }: { data: Manifest }) {
  const t = useTranslations("adminDepartures.manifest.activity")
  const f = useConsoleFormat()
  return (
    <section className="ops-panel" data-manifest-activity={data.activity.length}>
      {data.activity.length === 0 ? <p className="text-[0.8125rem] text-muted-foreground">{t("empty")}</p> : null}
      <ol className="ops-timeline-list">
        {data.activity.map((event) => (
          <li key={event.id} className="ops-activity">
            <span className="ops-activity-dot" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-[0.8125rem]">{t(`actions.${event.action.replace(".", "_")}` as "actions.departure_edited", { bookings: Number(event.detail?.bookings ?? 0), travelers: Number(event.detail?.travelers ?? 0) })}</p>
              <p className="dt-num text-xs text-muted-foreground">{f.day(event.createdAt.slice(0, 10), "medium")}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** "Message all travelers" (§10.5): one logged message per booking, to whoever booked for the others; each traveler then shows it was sent. */
function MessageAll({ data, travelers, onClose }: { data: Manifest; travelers: number; onClose: () => void }) {
  const t = useTranslations("adminDepartures.manifest.message")
  const staffId = useStaffId()
  const [subject, setSubject] = useState("")
  const [body, setBody] = useState("")
  const send = useOpsWrite(() => opsApi.messageDeparture(data.departure.id, { subject, body }, staffId), (count) => {
    toast.success(t("done", { count }), { description: t("notSent") })
    onClose()
  })
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl" data-message-all="">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("body", { bookings: data.rows.length, travelers })}</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            if (body.trim()) void send.run(undefined)
          }}
        >
          <div>
            <FieldLabel htmlFor="message-subject">{t("subject")}</FieldLabel>
            <Input id="message-subject" value={subject} onChange={(event) => setSubject(event.target.value)} dir="auto" placeholder={t("subjectPlaceholder")} />
          </div>
          <div>
            <FieldLabel htmlFor="message-body">{t("message")}</FieldLabel>
            <Textarea id="message-body" value={body} onChange={(event) => setBody(event.target.value)} dir="auto" rows={6} placeholder={t("bodyPlaceholder")} data-message-all-body="" />
          </div>
          <p className="text-xs text-muted-foreground">{t("honest")}</p>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={!body.trim() || send.isPending} data-message-all-send="">
              {t("send", { count: data.rows.length })}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function EditDeparture({ data, onClose }: { data: Manifest; onClose: () => void }) {
  const t = useTranslations("adminDepartures.manifest.editor")
  const locale = useLocale() as Locale
  const staffId = useStaffId()
  const { departure } = data
  const [capacity, setCapacity] = useState(String(departure.capacity))
  const [guide, setGuide] = useState(departure.guideId)
  const [price, setPrice] = useState((departure.priceCents / 100).toFixed(2))
  const [sale, setSale] = useState(departure.salePriceCents ? (departure.salePriceCents / 100).toFixed(2) : "")
  const save = useOpsWrite(
    (patch: Parameters<typeof opsApi.updateDeparture>[1]) => opsApi.updateDeparture(departure.id, patch, staffId),
    () => {
      toast.success(t("saved"))
      onClose()
    },
  )
  const cap = Number(toLatinDigits(capacity.trim()))
  const capProblem = !Number.isInteger(cap) || cap < Math.max(8, departure.sold + departure.held) || cap > 24
  const priceCents = parseMoney(price)
  const saleCents = sale.trim() ? parseMoney(sale) : null
  const priceProblem = priceCents === null || priceCents < 1000
  const saleProblem = sale.trim() !== "" && (saleCents === null || (priceCents !== null && saleCents >= priceCents))
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg" data-departure-editor="">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("body", { taken: departure.sold + departure.held })}</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            if (capProblem || priceProblem || saleProblem || priceCents === null) return
            const patch: Parameters<typeof opsApi.updateDeparture>[1] = {}
            if (cap !== departure.capacity) patch.capacity = cap
            if (guide !== departure.guideId) patch.guideId = guide
            if (priceCents !== departure.priceCents) patch.priceCents = priceCents
            if (saleCents !== departure.salePriceCents) patch.salePriceCents = saleCents
            if (Object.keys(patch).length === 0) return onClose()
            void save.run(patch)
          }}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField id="departure-capacity" label={t("capacity")} value={capacity} onValue={setCapacity} inputMode="numeric" ltr problem={capProblem ? { code: "capacity" } : undefined} errorScope="admin.form.errors" hint={t("capacityHint", { min: Math.max(8, departure.sold + departure.held) })} />
            <OpsSelect id="departure-guide" label={t("guide")} value={guide} onValue={setGuide} options={data.guides.map((item) => ({ value: item.id, label: item.name[locale] }))} />
            <TextField id="departure-price" label={t("price")} value={price} onValue={setPrice} inputMode="decimal" ltr problem={priceProblem ? { code: "invalid" } : undefined} errorScope="admin.form.errors" />
            <TextField id="departure-sale" label={t("sale")} value={sale} onValue={setSale} inputMode="decimal" ltr optional={t("optional")} problem={saleProblem ? { code: "sale" } : undefined} errorScope="admin.form.errors" />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={save.isPending} data-departure-save="">
              {t("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

