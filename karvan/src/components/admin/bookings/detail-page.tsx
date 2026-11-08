"use client"

import { AtSign, Ban, Copy, CreditCard, Download, FileText, LoaderCircle, Mail, MessageCircle, PenLine, Printer, Send, Undo2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useMemo, useState, type ReactNode } from "react"
import { toast } from "sonner"

import { useConsoleFormat } from "@/components/admin/dashboard/format"
import { OpsTabs } from "@/components/admin/ops-tabs"
import { PageHeader } from "@/components/admin/page-header"
import { StatusChip } from "@/components/data-table/columns"
import { PersonAvatar } from "@/components/media/person-avatar"
import { FieldLabel } from "@/components/site/checkout/fields"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { hrefFor, routeById } from "@/config/routes"
import type { TemplateId } from "@/lib/admin/templates"
import { useApiQuery } from "@/lib/api/hooks"
import { opsApi, type OpsBooking } from "@/lib/api/ops"
import { useNow, useToday } from "@/lib/clock-react"
import { diffDays } from "@/lib/clock"
import { formatTimeAgo } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { refundPct } from "@/lib/pricing"
import { cn } from "@/lib/utils"

import { CancelDialog, OpsSelect, RecordPaymentDialog, RefundDialog } from "./actions"
import { MoveConfirm, MovePicker, type MoveRequest } from "./move"
import { PAY_TONES, STATUS_TONES, useOpsWrite, useStaffId } from "./shared"
import { NotFound } from "./not-found"

const TABS = ["overview", "payments", "documents", "communication", "activity", "notes"] as const
type Tab = (typeof TABS)[number]
const TEMPLATES: TemplateId[] = ["confirmation", "reminder", "payment_link", "pretrip"]

/** Row 52: a booking's page, its quick actions and six tabs, every one reading and writing the same rows the rest of the console does. */
export function BookingDetailPage({ reference, initialTab }: { reference: string; initialTab: string | null }) {
  const t = useTranslations("adminBookings.detail")
  const ts = useTranslations("admin.status")
  const tp = useTranslations("adminBookings.payment")
  const f = useConsoleFormat()
  const locale = f.locale
  const today = useToday()
  const staffId = useStaffId()
  const { data, status, refetch, dataUpdatedAt, isFetching } = useApiQuery(["ops", "booking", reference], () => opsApi.booking(reference))
  const [tab, setTabState] = useState<Tab>(() => (TABS.includes(initialTab as Tab) ? (initialTab as Tab) : "overview"))
  const [dialog, setDialog] = useState<"payment" | "refund" | "cancel" | null>(null)
  const [moving, setMoving] = useState<MoveRequest | null>(null)
  const confirm = useOpsWrite(() => opsApi.sendTemplate([reference], "confirmation", staffId), () => toast.success(t("confirmationSent", { ref: reference }), { description: t("notSent") }))
  const setTab = (next: Tab) => {
    setTabState(next)
    const url = new URL(window.location.href)
    if (next === "overview") url.searchParams.delete("tab")
    else url.searchParams.set("tab", next)
    window.history.replaceState(null, "", url)
  }

  if (status === "pending") {
    return (
      <div className="console-page" aria-hidden="true" data-booking-state="pending">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-11 w-full" />
        <div className="grid gap-3 md:grid-cols-2">
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-56 w-full" />
        </div>
      </div>
    )
  }
  if (status === "error") {
    return (
      <div className="console-page">
        <div className="dt-state" role="alert" data-booking-state="error">
          <p className="text-sm font-semibold">{t("errorTitle")}</p>
          <p className="max-w-sm text-[0.8125rem] text-muted-foreground">{t("errorBody")}</p>
          <Button size="sm" variant="outline" onClick={() => void refetch()} data-booking-retry="">
            {t("retry")}
          </Button>
        </div>
      </div>
    )
  }
  if (!data) {
    return (
      <div className="console-page">
        <NotFound reference={reference} />
      </div>
    )
  }
  const { booking, money } = data
  const open = booking.status !== "cancelled" && booking.status !== "completed"
  const policy = data.tour ? refundPct(diffDays(today, booking.startDate), data.tour.freeCancellation) : 0
  const counts: Partial<Record<Tab, number>> = { payments: data.payments.length + data.refunds.length, communication: data.threads.reduce((sum, thread) => sum + thread.messages.length, 0), activity: data.activity.length, notes: booking.notes.length }

  return (
    <div className="console-page ops-booking" data-booking={booking.id} data-booking-status={booking.status}>
      <PageHeader
        eyebrow={
          <IntentLink href={hrefFor(routeById("admin.bookings")) as never} className="underline-offset-2 hover:underline">
            {t("back")}
          </IntentLink>
        }
        title={
          <bdi dir="ltr" className="ops-ref-title">
            {booking.id}
          </bdi>
        }
        description={
          <span className="ops-head-line">
            <StatusChip tone={STATUS_TONES[booking.status]}>{ts(booking.status)}</StatusChip>
            <StatusChip tone={PAY_TONES[money.paymentStatus] ?? "neutral"}>{tp(money.paymentStatus)}</StatusChip>
            <bdi dir="auto">{data.customer?.name[locale]}</bdi>
            {locale === "fa" ? "، " : " · "}
            <bdi dir="auto">{data.tour?.title[locale]}</bdi>
            {locale === "fa" ? "، " : " · "}
            <span className="dt-num">
              {f.day(booking.startDate, "dayMonth")} – {f.day(booking.endDate, "medium")}
            </span>
          </span>
        }
        updatedAt={dataUpdatedAt || undefined}
        onRefresh={() => void refetch()}
        refreshing={isFetching}
      />
      <div className="ops-quick" role="group" aria-label={t("quickActions")} data-quick-actions="">
            {open && money.dueCents > 0 ? (
              <Button onClick={() => setDialog("payment")} data-quick="payment">
                <CreditCard aria-hidden="true" className="size-4" />
                {t("recordPayment")}
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => void confirm.run(undefined)} disabled={confirm.isPending || booking.status === "cancelled"} data-quick="confirmation">
              <Send aria-hidden="true" className="size-4" />
              {t("sendConfirmation")}
            </Button>
            {data.refundRoom > 0 ? (
              <Button variant="outline" onClick={() => setDialog("refund")} data-quick="refund">
                <Undo2 aria-hidden="true" className="size-4" />
                {t("refund")}
              </Button>
            ) : null}
            {open ? (
              <Button variant="outline" render={<IntentLink href={hrefFor(routeById("admin.bookings.edit"), { params: { ref: booking.id } }) as never} />} nativeButton={false} data-quick="edit">
                <PenLine aria-hidden="true" className="size-4" />
                {t("edit")}
              </Button>
            ) : null}
            <Button variant="outline" render={<IntentLink href={hrefFor(routeById("admin.bookings.new"), { query: { from: booking.id } }) as never} />} nativeButton={false} data-quick="duplicate">
              <Copy aria-hidden="true" className="size-4" />
              {t("duplicate")}
            </Button>
            <Button variant="outline" onClick={() => window.print()} data-quick="print">
              <Printer aria-hidden="true" className="size-4" />
              {t("print")}
            </Button>
            {open ? (
              <Button variant="destructive-soft" onClick={() => setDialog("cancel")} data-quick="cancel">
                <Ban aria-hidden="true" className="size-4" />
                {t("cancel")}
              </Button>
            ) : null}
      </div>
      <OpsTabs label={t("tabsLabel")} tabs={TABS.map((id) => ({ id, label: t(`tabs.${id}`), count: counts[id] }))} tab={tab} onTab={(id) => setTab(id as Tab)} />
      <div role="tabpanel" aria-label={t(`tabs.${tab}`)} className="ops-tab-panel" data-tab-panel={tab}>
        {tab === "overview" ? <Overview data={data} onMove={setMoving} /> : null}
        {tab === "payments" ? <Payments data={data} /> : null}
        {tab === "documents" ? <Documents data={data} /> : null}
        {tab === "communication" ? <Communication data={data} /> : null}
        {tab === "activity" ? <Activity data={data} /> : null}
        {tab === "notes" ? <Notes data={data} /> : null}
      </div>
      {dialog === "payment" ? <RecordPaymentDialog open onOpenChange={(next) => !next && setDialog(null)} bookingId={booking.id} dueCents={money.dueCents} /> : null}
      {dialog === "refund" ? <RefundDialog open onOpenChange={(next) => !next && setDialog(null)} bookingId={booking.id} roomCents={data.refundRoom} /> : null}
      {dialog === "cancel" ? <CancelDialog open onOpenChange={(next) => !next && setDialog(null)} bookingId={booking.id} paidCents={money.paidCents} policyPct={policy} /> : null}
      <MoveConfirm request={moving} onClose={() => setMoving(null)} />
    </div>
  )
}

function Card({ title, children, action, name }: { title: string; children: ReactNode; action?: ReactNode; name: string }) {
  return (
    <section className="ops-panel" aria-label={title} data-panel={name}>
      <header className="ops-panel-head">
        <h2 className="text-sm font-semibold">{title}</h2>
        {action}
      </header>
      {children}
    </section>
  )
}

function Overview({ data, onMove }: { data: OpsBooking; onMove: (request: MoveRequest) => void }) {
  const t = useTranslations("adminBookings.detail.overview")
  const td = useTranslations("adminBookings.detail.overview.kind")
  const f = useConsoleFormat()
  const locale = f.locale
  const { booking } = data
  const open = booking.status !== "cancelled" && booking.status !== "completed" && booking.startDate > data.moveFacts.today
  const twins = Math.ceil(Math.max(0, booking.adults - booking.singleRooms) / 2)
  const extras = booking.lines.filter((line) => line.kind === "extra")
  return (
    <div className="ops-overview">
      <Card
        name="trip"
        title={t("trip")}
        action={open ? <MovePicker bookingRef={booking.id} fromDate={booking.startDate} dates={data.dates} onPick={onMove} compact /> : null}
      >
        <dl className="ops-facts">
          <div className="col-span-full">
            <dt>{t("tour")}</dt>
            <dd>
              <bdi dir="auto">{data.tour?.title[locale]}</bdi>
            </dd>
          </div>
          <div>
            <dt>{t("dates")}</dt>
            <dd className="dt-num">
              {f.day(booking.startDate, "dayMonth")} – {f.day(booking.endDate, "medium")}
            </dd>
          </div>
          <div>
            <dt>{t("departure")}</dt>
            <dd>
              <IntentLink href={hrefFor(routeById("admin.departures.detail"), { params: { id: booking.departureId } }) as never} className="text-primary-text underline-offset-2 hover:underline" data-open-manifest="">
                {t("manifest")}
              </IntentLink>
            </dd>
          </div>
          <div>
            <dt>{t("route")}</dt>
            <dd>
              <bdi dir="auto">{data.tour ? `${data.tour.startCity[locale]} – ${data.tour.endCity[locale]}` : "—"}</bdi>
            </dd>
          </div>
          <div>
            <dt>{t("channel")}</dt>
            <dd>{t(`channels.${booking.channel}`)}</dd>
          </div>
          <div>
            <dt>{t("agent")}</dt>
            <dd>
              <bdi dir="auto">{data.agent?.company[locale] ?? t("direct")}</bdi>
            </dd>
          </div>
          <div>
            <dt>{t("assignee")}</dt>
            <dd>
              <bdi dir="auto">{data.assignee?.name[locale] ?? "—"}</bdi>
            </dd>
          </div>
        </dl>
      </Card>
      <Card name="customer" title={t("customer")}>
        {data.customer ? (
          <div className="flex items-start gap-3">
            <PersonAvatar seed={data.customer.avatarSeed} name={data.customer.name[locale]} />
            <dl className="ops-facts min-w-0 flex-1">
              <div className="col-span-full">
                <dt>{t("name")}</dt>
                <dd>
                  <bdi dir="auto">{data.customer.name[locale]}</bdi>
                </dd>
              </div>
              <div className="col-span-full">
                <dt>{t("email")}</dt>
                <dd>
                  <bdi dir="ltr" className="break-all">
                    {data.customer.email || "—"}
                  </bdi>
                </dd>
              </div>
              <div>
                <dt>{t("phone")}</dt>
                <dd>
                  <bdi dir="ltr">{data.customer.phone || "—"}</bdi>
                </dd>
              </div>
              <div>
                <dt>{t("language")}</dt>
                <dd>{t(`languages.${data.customer.locale === "fa" ? "fa" : "en"}`)}</dd>
              </div>
            </dl>
          </div>
        ) : (
          <p className="text-[0.8125rem] text-muted-foreground">{t("noCustomer")}</p>
        )}
      </Card>
      <Card name="travelers" title={t("travelers", { named: data.travelers.length, seats: booking.adults + booking.children + booking.infants })}>
        {data.travelers.length === 0 ? <p className="text-[0.8125rem] text-muted-foreground">{t("namesPending")}</p> : null}
        <ul className="grid gap-2" data-overview-travelers="">
          {data.travelers.map((traveler) => (
            <li key={traveler.id} className="ops-traveler">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">
                  <bdi dir="auto">{traveler.name[locale]}</bdi>
                </span>
                <span className="block text-xs text-muted-foreground">
                  {td(traveler.kind)}
                  {locale === "fa" ? "، " : " · "}
                  {t("passport")} <bdi dir="ltr">{traveler.passport.masked || "—"}</bdi>
                  {locale === "fa" ? "، " : " · "}
                  {t("expires", { date: f.day(traveler.passport.expiry, "medium") })}
                </span>
              </span>
              <span className="flex flex-wrap justify-end gap-1">
                {traveler.dietary.map((diet) => (
                  <StatusChip key={diet} tone="lapis">
                    {t(`diet.${diet}`)}
                  </StatusChip>
                ))}
                {traveler.medicalFlag ? <StatusChip tone="destructive">{t("medical")}</StatusChip> : null}
                {traveler.accessibilityFlag ? <StatusChip tone="accent">{t("access")}</StatusChip> : null}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-1 grid gap-2 border-t pt-3" data-overview-rooms="">
          <p className="text-xs font-semibold text-muted-foreground">{t("rooms")}</p><dl className="ops-facts">
          <div>
            <dt>{t("twins")}</dt>
            <dd className="dt-num">{f.number(twins)}</dd>
          </div>
          <div>
            <dt>{t("singles")}</dt>
            <dd className="dt-num">{f.number(booking.singleRooms)}</dd>
          </div>
          <div>
            <dt>{t("children")}</dt>
            <dd className="dt-num">{f.number(booking.children + booking.infants)}</dd>
          </div>
          <div className="col-span-full">
            <dt>{t("extras")}</dt>
            <dd>{extras.length === 0 ? t("noExtras") : extras.map((line) => line.label[locale]).join(locale === "fa" ? "، " : ", ")}</dd>
          </div>
        </dl>
        <p className="mt-2 text-xs text-muted-foreground">{t("roomsNote")}</p>
              </div>
      </Card>

    </div>
  )
}

function Payments({ data }: { data: OpsBooking }) {
  const t = useTranslations("adminBookings.detail.payments")
  const tm = useTranslations("adminBookings.actions.methods")
  const f = useConsoleFormat()
  const { booking, money } = data
  // What the parts add up to, part by part: a part is paid once what's been paid reaches its end.
  const ends = booking.schedule.reduce<number[]>((sums, item) => [...sums, (sums.at(-1) ?? 0) + item.amountCents], [])
  return (
    <div className="ops-overview">
      <Card name="schedule" title={t("schedule")}>
        <ul className="grid gap-2" data-payment-schedule="">
          {booking.schedule.map((item, index) => {
            const paid = (ends[index] ?? Infinity) <= money.paidCents
            return (
              <li key={index} className="ops-row" data-part={item.kind} data-part-paid={paid ? "" : undefined}>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{t(`part.${item.kind}`)}</span>
                  <span className="dt-num block text-xs text-muted-foreground">{t("dueOn", { date: f.day(item.dueDate, "medium") })}</span>
                </span>
                <span className="dt-num text-sm font-semibold">{f.moneyExact(item.amountCents)}</span>
                <StatusChip tone={paid ? "success" : booking.status === "cancelled" ? "neutral" : "warning"}>{paid ? t("paid") : booking.status === "cancelled" ? t("closed") : t("open")}</StatusChip>
              </li>
            )
          })}
        </ul>
        <dl className="ops-facts mt-3">
          <div>
            <dt>{t("total")}</dt>
            <dd className="dt-num">{f.moneyExact(booking.totalCents)}</dd>
          </div>
          <div>
            <dt>{t("paidSoFar")}</dt>
            <dd className="dt-num" data-paid-cents={money.paidCents}>
              {f.moneyExact(money.paidCents)}
            </dd>
          </div>
          <div>
            <dt>{t("due")}</dt>
            <dd className="dt-num font-semibold" data-due-cents={money.dueCents}>
              {f.moneyExact(money.dueCents)}
            </dd>
          </div>
          <div>
            <dt>{t("refunded")}</dt>
            <dd className="dt-num">{f.moneyExact(money.refundedCents)}</dd>
          </div>
        </dl>
      </Card>
      <Card name="transactions" title={t("transactions")}>
        {data.payments.length === 0 ? <p className="text-[0.8125rem] text-muted-foreground">{t("noPayments")}</p> : null}
        <ul className="grid gap-2" data-transactions="">
          {data.payments.map((payment) => (
            <li key={payment.id} className="ops-row" data-transaction={payment.id} data-transaction-status={payment.status}>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{tm(payment.method === "gift_card" ? "gift_card" : (payment.method as "card"))}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  <bdi dir="ltr">{payment.reference}</bdi>
                  {f.locale === "fa" ? "، " : " · "}
                  <span className="dt-num">{f.day(payment.createdAt.slice(0, 10), "medium")}</span>
                </span>
              </span>
              <span className="dt-num text-sm font-semibold">{f.moneyExact(payment.amountCents)}</span>
              <StatusChip tone={payment.status === "succeeded" ? "success" : payment.status === "pending" ? "warning" : "destructive"}>{t(`status.${payment.status}`)}</StatusChip>
            </li>
          ))}
        </ul>
      </Card>
      <Card name="refunds" title={t("refunds")}>
        {data.refunds.length === 0 ? <p className="text-[0.8125rem] text-muted-foreground">{t("noRefunds")}</p> : null}
        <ul className="grid gap-2" data-refunds="">
          {data.refunds.map((refund) => (
            <li key={refund.id} className="ops-row" data-refund={refund.id} data-refund-status={refund.status}>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">
                  <bdi dir="auto">{refund.reason[f.locale]}</bdi>
                </span>
                <span className="dt-num block text-xs text-muted-foreground">{t("requested", { date: f.day(refund.requestedAt.slice(0, 10), "medium") })}</span>
              </span>
              <span className="dt-num text-sm font-semibold">{f.moneyExact(refund.amountCents)}</span>
              <StatusChip tone={refund.status === "completed" ? "success" : refund.status === "pending" ? "warning" : "neutral"}>{t(`refund.${refund.status}`)}</StatusChip>
            </li>
          ))}
        </ul>
        {data.refunds.some((refund) => refund.status === "pending") ? <p className="mt-2 text-xs text-muted-foreground">{t("refundWaits")}</p> : null}
      </Card>
    </div>
  )
}

/** Documents (row 52): the voucher, the invoice and the e-tickets, made in the browser by the site's own PDF kit (`downloadBookingDocument`). */
function Documents({ data }: { data: OpsBooking }) {
  const t = useTranslations("adminBookings.detail.documents")
  const locale = useLocale() as Locale
  const [state, setState] = useState<Record<string, "making" | "failed" | undefined>>({})
  const make = async (kind: "voucher" | "invoice" | "ticket" | "receipt", paymentId?: string) => {
    const key = paymentId ?? kind
    setState((value) => ({ ...value, [key]: "making" }))
    try {
      const { downloadBookingDocument } = await import("@/lib/pdf/booking-docs")
      await downloadBookingDocument(data.booking.id, kind, locale, paymentId)
      setState((value) => ({ ...value, [key]: undefined }))
    } catch (error) {
      console.error(error)
      setState((value) => ({ ...value, [key]: "failed" }))
    }
  }
  const paid = data.payments.filter((payment) => payment.status === "succeeded")
  const docs = [
    { kind: "voucher" as const, ready: data.booking.status !== "cancelled" && data.booking.status !== "pending" },
    { kind: "invoice" as const, ready: Boolean(data.invoice) },
    { kind: "ticket" as const, ready: data.booking.status === "fully_paid" || data.booking.status === "completed" },
  ]
  return (
    <div className="ops-docs" data-documents="">
      {docs.map((doc) => (
        <div key={doc.kind} className="ops-doc" data-doc={doc.kind}>
          <FileText aria-hidden="true" className="size-6 text-primary-text" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{t(`${doc.kind}.title`)}</p>
            <p className="text-xs text-muted-foreground">{doc.ready ? t(`${doc.kind}.body`) : t(`${doc.kind}.notYet`)}</p>
          </div>
          <Button size="sm" variant="outline" disabled={!doc.ready || state[doc.kind] === "making"} onClick={() => void make(doc.kind)} data-document={doc.kind} data-document-state={state[doc.kind] ?? "idle"}>
            {state[doc.kind] === "making" ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : <Download aria-hidden="true" className="size-4" />}
            {t("download")}
          </Button>
          {state[doc.kind] === "failed" ? <p className="basis-full text-xs text-destructive-text" role="alert">{t("failed")}</p> : null}
        </div>
      ))}
      {paid.map((payment) => (
        <div key={payment.id} className="ops-doc" data-doc="receipt">
          <FileText aria-hidden="true" className="size-6 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{t("receipt.title")}</p>
            <p className="dt-num text-xs text-muted-foreground">{payment.createdAt.slice(0, 10)}</p>
          </div>
          <Button size="sm" variant="ghost" disabled={state[payment.id] === "making"} onClick={() => void make("receipt", payment.id)} data-document="receipt" data-document-payment={payment.id}>
            <Download aria-hidden="true" className="size-4" />
            {t("download")}
          </Button>
        </div>
      ))}
    </div>
  )
}

/** The e-mail and WhatsApp log, and a composer with templates (row 52). Nothing leaves the demo: a message is a row in the conversation. */
function Communication({ data }: { data: OpsBooking }) {
  const t = useTranslations("adminBookings.detail.communication")
  const f = useConsoleFormat()
  const staffId = useStaffId()
  const now = useNow()
  const [channel, setChannel] = useState<"email" | "whatsapp">("email")
  const [template, setTemplate] = useState<string>("none")
  const [subject, setSubject] = useState("")
  const [body, setBody] = useState("")
  const [filling, setFilling] = useState(false)
  const send = useOpsWrite(
    () => opsApi.message(data.booking.id, { channel, subject: subject.trim() || data.booking.id, body, template: template === "none" ? null : template }, staffId),
    () => {
      toast.success(t("sent"), { description: t("notSent") })
      setBody("")
      setSubject("")
      setTemplate("none")
    },
  )
  const pick = async (id: string) => {
    setTemplate(id)
    if (id === "none") return
    setFilling(true)
    const filled = await opsApi.fillTemplate(data.booking.id, id as TemplateId, staffId).finally(() => setFilling(false))
    if (!filled) return
    const language = data.customer?.locale === "fa" ? "fa" : "en"
    setSubject(typeof filled.subject === "string" ? filled.subject : filled.subject[language])
    setBody(typeof filled.body === "string" ? filled.body : filled.body[language])
  }
  const messages = data.threads.flatMap((thread) => thread.messages.map((message) => ({ thread, message }))).sort((a, b) => b.message.createdAt.localeCompare(a.message.createdAt))
  return (
    <div className="ops-comms">
      <Card name="composer" title={t("compose")}>
        <form
          className="grid gap-3"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            if (body.trim()) void send.run(undefined)
          }}
          data-composer=""
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="ops-segment" role="group" aria-label={t("channel")}>
              {(["email", "whatsapp"] as const).map((value) => (
                <button key={value} type="button" className="ops-segment-item" aria-pressed={channel === value} onClick={() => setChannel(value)} data-composer-channel={value}>
                  {value === "email" ? <Mail aria-hidden="true" className="size-4" /> : <MessageCircle aria-hidden="true" className="size-4" />}
                  {t(`channels.${value}`)}
                </button>
              ))}
            </div>
            <OpsSelect id="composer-template" label={t("template")} value={template} onValue={(value) => void pick(value)} options={[{ value: "none", label: t("templates.none") }, ...TEMPLATES.map((id) => ({ value: id, label: t(`templates.${id}`) }))]} />
          </div>
          <div className="min-w-0">
            <FieldLabel htmlFor="composer-subject">{t("subject")}</FieldLabel>
            <Input id="composer-subject" value={subject} onChange={(event) => setSubject(event.target.value)} dir="auto" placeholder={t("subjectPlaceholder")} data-composer-subject="" />
          </div>
          <div className="min-w-0">
            <FieldLabel htmlFor="composer-body">{t("message")}</FieldLabel>
            <Textarea id="composer-body" value={body} onChange={(event) => setBody(event.target.value)} dir="auto" rows={7} placeholder={t("bodyPlaceholder")} aria-busy={filling} data-composer-body="" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">{t("honest")}</p>
            <Button type="submit" disabled={!body.trim() || send.isPending} data-composer-send="">
              <Send aria-hidden="true" className="size-4" />
              {t("send")}
            </Button>
          </div>
        </form>
      </Card>
      <Card name="log" title={t("log", { count: messages.length })}>
        {messages.length === 0 ? <p className="text-[0.8125rem] text-muted-foreground">{t("empty")}</p> : null}
        <ol className="ops-log" data-message-log="">
          {messages.map(({ thread, message }) => {
            const who = message.staffId ? data.people[message.staffId] : null
            return (
              <li key={message.id} className={cn("ops-log-item", message.from === "staff" && "is-staff")} data-message={message.id} data-message-channel={message.channel ?? "portal"} data-message-template={message.template ?? ""}>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    <bdi dir="auto">{message.from === "staff" ? (who?.name[f.locale] ?? t("team")) : (data.customer?.name[f.locale] ?? t("traveler"))}</bdi>
                  </span>
                  <StatusChip tone="neutral">{t(`channels.${message.channel ?? "portal"}`)}</StatusChip>
                  {message.template ? <span>{t(`templates.${message.template}` as "templates.none")}</span> : null}
                  <span className="dt-num">{now ? formatTimeAgo(f.locale, message.createdAt, now) : message.createdAt.slice(0, 10)}</span>
                </div>
                <p className="mt-1 text-xs font-medium">
                  <bdi dir="auto">{thread.subject}</bdi>
                </p>
                <p className="mt-1 text-[0.8125rem] whitespace-pre-line" dir="auto">
                  {message.body}
                </p>
              </li>
            )
          })}
        </ol>
      </Card>
    </div>
  )
}

/** Activity (row 52): every change to the booking, its payments and refunds, from the audit, newest first, with who made it and what moved. */
function Activity({ data }: { data: OpsBooking }) {
  const t = useTranslations("adminBookings.detail.activity")
  const ts = useTranslations("admin.status")
  const f = useConsoleFormat()
  const now = useNow()
  const say = (event: OpsBooking["activity"][number]) => {
    const d = event.detail ?? {}
    const money = (key: string) => (typeof d[key] === "number" ? f.moneyExact(d[key] as number) : "")
    const day = (key: string) => (typeof d[key] === "string" ? f.day(d[key] as string, "medium") : "")
    switch (event.action) {
      case "booking.status_changed":
        return d.to === "cancelled" && typeof d.refund === "number" ? t("cancelled", { refund: money("refund"), pct: f.percent(Number(d.pct ?? 0) / 100) }) : t("status", { from: d.from ? ts(String(d.from) as "pending") : "—", to: d.to ? ts(String(d.to) as "pending") : "—" })
      case "booking.rescheduled":
        return t("rescheduled", { from: day("fromDate"), to: day("toDate"), before: money("totalBefore"), after: money("totalAfter") })
      case "booking.edited":
        return d.totalBefore !== undefined ? t("edited", { before: money("totalBefore"), after: money("totalAfter") }) : t("editedPlain")
      case "payment.recorded":
        return d.amount !== undefined ? t("payment", { amount: money("amount") }) : t("paymentPlain")
      case "refund.requested":
        return d.amount !== undefined ? t("refundRequested", { amount: money("amount") }) : t("refundRequestedPlain")
      case "booking.message_sent":
        return t("message", { channel: t(`channels.${String(d.channel ?? "email")}` as "channels.email") })
      default:
        return t(`actions.${event.action.replace(".", "_")}` as "actions.booking_created")
    }
  }
  return (
    <Card name="activity" title={t("title")}>
      {data.activity.length === 0 ? <p className="text-[0.8125rem] text-muted-foreground">{t("empty")}</p> : null}
      <ol className="ops-timeline-list" data-activity="">
        {data.activity.map((event) => {
          const who = data.people[event.actorId]
          return (
            <li key={event.id} className="ops-activity" data-audit={event.action}>
              <span className="ops-activity-dot" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-[0.8125rem]">
                  <span className="font-semibold">
                    <bdi dir="auto">{who?.name[f.locale] ?? t("system")}</bdi>
                  </span>{" "}
                  {say(event)}
                </p>
                {typeof event.detail?.reason === "string" && event.detail.reason ? (
                  <p className="text-xs text-muted-foreground">
                    {t("reason")} <bdi dir="auto">{event.detail.reason}</bdi>
                  </p>
                ) : null}
                <p className="dt-num text-xs text-muted-foreground">{now ? formatTimeAgo(f.locale, event.createdAt, now) : event.createdAt.slice(0, 10)}</p>
              </div>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}

/** Internal notes with @mentions (row 52): a note naming @First reaches that colleague's Mentions (P7a's `staffInbox`). */
function Notes({ data }: { data: OpsBooking }) {
  const t = useTranslations("adminBookings.detail.notes")
  const f = useConsoleFormat()
  const staffId = useStaffId()
  const now = useNow()
  const [body, setBody] = useState("")
  const team = useApiQuery(["ops", "wizardBase"], () => opsApi.wizardBase(), { staleTime: 60_000 })
  const handles = useMemo(() => (team.data?.staff ?? []).filter((person) => person.id !== staffId).map((person) => ({ id: person.id, handle: `@${person.name.en.split(" ")[0]?.toLowerCase() ?? ""}`, name: person.name })), [team.data, staffId])
  const typing = /@(\w*)$/.exec(body)?.[1]
  const suggestions = typing !== undefined ? handles.filter((item) => item.handle.slice(1).startsWith(typing.toLowerCase())).slice(0, 5) : []
  const add = useOpsWrite(() => opsApi.note(data.booking.id, body, staffId), () => {
    toast.success(t("added"))
    setBody("")
  })
  const highlight = (text: string) => text.split(/(@\w+)/g).map((part, index) => (part.startsWith("@") && handles.some((item) => item.handle === part.toLowerCase()) ? <mark key={index} className="ops-mention">{part}</mark> : part))
  return (
    <div className="ops-comms">
      <Card name="note-composer" title={t("add")}>
        <form
          className="grid gap-3"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            if (body.trim()) void add.run(undefined)
          }}
          data-note-form=""
        >
          <div className="relative min-w-0">
            <FieldLabel htmlFor="note-body">{t("label")}</FieldLabel>
            <Textarea id="note-body" value={body} onChange={(event) => setBody(event.target.value)} dir="auto" rows={4} placeholder={t("placeholder")} data-note-body="" />
            {suggestions.length > 0 ? (
              <ul className="ops-mentions" aria-label={t("mentionList")} data-mention-list="">
                {suggestions.map((item) => (
                  <li key={item.id}>
                    <button type="button" className="ops-date-option" onClick={() => setBody((text) => text.replace(/@\w*$/, `${item.handle} `))} data-mention={item.handle}>
                      <AtSign aria-hidden="true" className="size-3.5" />
                      <span className="font-mono text-xs">{item.handle}</span>
                      <bdi dir="auto" className="text-xs text-muted-foreground">
                        {item.name[f.locale]}
                      </bdi>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">{t("hint")}</p>
            <Button type="submit" disabled={!body.trim() || add.isPending} data-note-add="">
              {t("submit")}
            </Button>
          </div>
        </form>
      </Card>
      <Card name="notes" title={t("title", { count: data.booking.notes.length })}>
        {data.booking.notes.length === 0 ? <p className="text-[0.8125rem] text-muted-foreground">{t("empty")}</p> : null}
        <ol className="ops-log" data-notes="">
          {[...data.booking.notes].reverse().map((note, index) => (
            <li key={index} className="ops-log-item is-staff" data-note={index}>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  <bdi dir="auto">{data.people[note.staffId]?.name[f.locale] ?? t("team")}</bdi>
                </span>
                <span className="dt-num">{now ? formatTimeAgo(f.locale, note.createdAt, now) : note.createdAt.slice(0, 10)}</span>
              </div>
              <p className="mt-1 text-[0.8125rem] whitespace-pre-line" dir="auto">
                {highlight(note.body[f.locale])}
              </p>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  )
}
