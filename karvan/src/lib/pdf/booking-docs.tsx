import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { QRCodeSVG } from "qrcode.react"

import { siteConfig } from "@/config/site"
import { bookingsApi } from "@/lib/api/bookings"
import { extrasApi } from "@/lib/api/catalog"
import { demoToday } from "@/lib/clock"
import { exactMoney, exactPartsText, exactShares } from "@/lib/currency"
import { formatDay, formatDayRange, formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { Booking, Payment } from "@/lib/schemas/commerce"
import { BANK_HOLD_WORKING_DAYS, BALANCE_DUE_DAYS, refundTiers } from "@/lib/pricing"
import { countryName } from "@/lib/site/countries"

import { Brand, Document, downloadPdf, INK, KarvanPage, kit, Path, PdfImage, photoForPdf, Svg, Text, View, type Kit } from "./kit"

/**
 * A booking's three documents: voucher, invoice, e-ticket, in the reader's language. Only ever through `await import()` on a click: the kit is 450 KB. Numbers come from the booking's own rows, through the same `exactShares` as the page, so a PDF can't say a figure the page doesn't. Every Persian `Text` here goes through `kit`, or sets `direction` and `textAlign` itself (LESSONS P4b.13), and a passport appears as the book holds it: its last four.
 */

type Strings = Record<string, string>
type Detail = NonNullable<Awaited<ReturnType<typeof bookingsApi.detail>>>

const fill = (template: string, values: Record<string, string | number> = {}) => template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""))

/** Direction marks are for a browser's layout. A PDF font draws nothing useful for them, and the kit sets direction itself. */
const plain = (text: string) => text.replace(/[‎‏؜]/g, "")

async function qrPath(value: string) {
  const host = document.createElement("div")
  const root = createRoot(host)
  flushSync(() => root.render(<QRCodeSVG value={value} marginSize={0} level="M" />))
  const svg = host.querySelector("svg")
  const box = svg?.getAttribute("viewBox") ?? "0 0 29 29"
  const paths = svg ? [...svg.querySelectorAll("path")] : []
  const d = paths.at(-1)?.getAttribute("d") ?? ""
  root.unmount()
  return { d, box }
}

function Qr({ qr, size }: { qr: { d: string; box: string }; size: number }) {
  return (
    <Svg viewBox={qr.box} width={size} height={size}>
      <Path d={qr.d} fill={INK.text} />
    </Svg>
  )
}

/** A reference or a code, in a font with the same width for every letter, left to right on any page. */
function Mono({ children, size = 12 }: { children: string; size?: number }) {
  return <Text style={{ fontFamily: "Courier-Bold", fontSize: size, color: INK.text, direction: "ltr", textAlign: "left" }}>{children}</Text>
}

/** A name or an address in Latin letters: left to right, on the reader's side of the column. */
function Latin({ children, size = 9.5, bold, end }: { children: string; size?: number; bold?: boolean; end?: boolean }) {
  return <Text style={{ fontFamily: "Vazirmatn", fontSize: size, fontWeight: bold ? 700 : 400, color: INK.text, direction: "ltr", textAlign: end ? "right" : "left" }}>{children}</Text>
}

function Head({ ui, locale, title, reference, sub }: { ui: Kit; locale: Locale; title: string; reference: string; sub?: string }) {
  return (
    <View style={{ ...ui.row, justifyContent: "space-between", alignItems: "flex-start", borderBottomWidth: 0.75, borderBottomColor: INK.line, paddingBottom: 12, marginBottom: 14 }}>
      <View style={{ gap: 5 }}>
        <Brand locale={locale} />
        <ui.H1>{title}</ui.H1>
      </View>
      <View style={{ gap: 3, alignItems: ui.rtl ? "flex-start" : "flex-end", paddingTop: 2 }}>
        <Mono>{reference}</Mono>
        {sub ? <ui.P muted size={8.5}>{sub}</ui.P> : null}
      </View>
    </View>
  )
}

/** Two boxes side by side, in the reader's order. */
function Facts({ ui, items }: { ui: Kit; items: { label: string; value: string; latin?: boolean }[] }) {
  return (
    <View style={{ ...ui.row, flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
      {items.map((item) => (
        <View key={item.label} style={{ width: "47%", gap: 1.5 }}>
          <ui.Label>{item.label}</ui.Label>
          {item.latin ? <Latin end={ui.rtl}>{item.value}</Latin> : <ui.P>{item.value}</ui.P>}
        </View>
      ))}
    </View>
  )
}

function TravelerTable({ ui, data, s }: { ui: Kit; data: Detail; s: Strings }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <ui.H2>{s.travelersTitle}</ui.H2>
      {data.travelers.map((person, index) => (
        <View key={person.id} style={{ ...ui.row, justifyContent: "space-between", alignItems: "center", borderBottomWidth: 0.5, borderBottomColor: INK.line, paddingVertical: 4.5 }}>
          <View style={{ ...ui.row, gap: 6, alignItems: "center" }}>
            <Latin bold>{person.name.en}</Latin>
            {index === 0 ? <ui.P muted size={8}>{s.lead}</ui.P> : null}
          </View>
          <View style={{ ...ui.row, gap: 4, alignItems: "center" }}>
            <ui.P muted size={8}>{s.passportShort}</ui.P>
            <Latin size={8.5}>{person.passport.masked.replace(/•/g, "*")}</Latin>
          </View>
        </View>
      ))}
    </View>
  )
}

function money(locale: Locale, booking: Booking, paidCents: number, dueCents: number) {
  const [paid = "", due = ""] = exactPartsText(locale, [paidCents, dueCents], booking.currency)
  return { paid: plain(paid), due: plain(due), total: plain(exactMoney(locale, booking.totalCents, booking.currency)) }
}

/** What paid, as the row says it: never more than a brand and four digits. A gift card shows its code; a transfer waiting says it's waiting. */
const paymentLabel = (payment: Payment, s: Strings) => {
  const reference = payment.reference.replace(/•/g, "*")
  if (payment.method === "gift_card") return `${s.methodGift} ${reference}`
  if (payment.status === "pending") return payment.method === "usdt" ? s.pendingUsdt : s.pendingBank
  return reference
}

function VoucherDocument({ data, s, locale, photo, qr }: { data: Detail; s: Strings; locale: Locale; photo: string | null; qr: { d: string; box: string } }) {
  const ui = kit(locale)
  const { booking, tour, customer, assignee, money: bookingMoney } = data
  const v = { ref: booking.id }
  const totals = money(locale, booking, bookingMoney.paidCents, bookingMoney.dueCents)
  return (
    <Document title={`${s.voucherTitle} ${booking.id}`} author={siteConfig.company.legalName.en}>
      <KarvanPage locale={locale} footer={fill(s.footer, { name: siteConfig.company.legalName[locale], licence: siteConfig.company.licence })}>
        <Head ui={ui} locale={locale} title={s.voucherTitle} reference={booking.id} sub={fill(s.issuedOn, { date: formatDay(locale, booking.createdAt.slice(0, 10)) })} />
        {photo ? <PdfImage src={photo} style={{ width: "100%", height: 150, objectFit: "cover", borderRadius: 6, marginBottom: 12 }} /> : null}
        <ui.H2>{tour?.title[locale] ?? ""}</ui.H2>
        <Facts
          ui={ui}
          items={[
            { label: s.dates, value: formatDayRange(locale, booking.startDate, booking.endDate) },
            { label: s.route, value: `${tour?.startCity[locale] ?? ""} – ${tour?.endCity[locale] ?? ""}` },
            { label: s.partyLabel, value: [fill(s.partyAdults, { count: formatNumber(locale, booking.adults) }), booking.children ? fill(s.partyChildren, { count: formatNumber(locale, booking.children) }) : null, booking.infants ? fill(s.partyInfants, { count: formatNumber(locale, booking.infants) }) : null].filter(Boolean).join(locale === "fa" ? "، " : ", ") },
            { label: s.statusLabel, value: s[`status_${booking.status}`] ?? "" },
          ]}
        />
        <TravelerTable ui={ui} data={data} s={s} />
        <View style={{ marginBottom: 14 }}>
          <ui.Line label={s.total} value={totals.total} strong />
          <ui.Line label={s.paid} value={totals.paid} />
          <ui.Line label={s.due} value={totals.due} />
        </View>
        <View style={{ ...ui.row, gap: 14, alignItems: "center", backgroundColor: INK.soft, borderRadius: 6, padding: 12 }}>
          <Qr qr={qr} size={72} />
          <View style={{ flex: 1, gap: 3 }}>
            <ui.H3>{s.voucherHowTitle}</ui.H3>
            <ui.P>{fill(s.voucherHow, v)}</ui.P>
          </View>
        </View>
        <View style={{ marginTop: 14, gap: 2 }}>
          <ui.H3>{s.contactTitle}</ui.H3>
          <ui.P>{assignee?.name[locale] ?? siteConfig.company.legalName[locale]}</ui.P>
          <Latin size={8.5} end={ui.rtl}>{`${assignee?.email ?? siteConfig.company.email}  ·  ${siteConfig.company.phone}`}</Latin>
          {customer ? <ui.P muted size={8.5}>{fill(s.bookedBy, { name: customer.name.en })}</ui.P> : null}
        </View>
      </KarvanPage>
    </Document>
  )
}

function InvoiceDocument({ data, s, locale }: { data: Detail; s: Strings; locale: Locale }) {
  const ui = kit(locale)
  const { booking, invoice, tour, customer, payments, money: bookingMoney } = data
  const currency = booking.currency
  const shown = exactShares(locale, booking.lines.map((line) => line.amountCents), currency)
  const totals = money(locale, booking, bookingMoney.paidCents, bookingMoney.dueCents)
  const billing = invoice?.billing
  const parts = exactPartsText(locale, booking.schedule.map((item) => item.amountCents), currency)
  const cols = { label: { flex: 1 }, qty: { width: 34 }, amount: { width: 112 } }
  // Amounts stand at the far end of their column, under the total they add up to.
  const cell = (text: string, width: { flex?: number; width?: number }, { strong, muted, end }: { strong?: boolean; muted?: boolean; end?: boolean } = {}) => (
    <View style={width}>
      <Text style={{ fontFamily: "Vazirmatn", fontSize: 9, lineHeight: ui.rtl ? 1.7 : 1.4, fontWeight: strong ? 700 : 400, color: muted ? INK.muted : INK.text, direction: ui.rtl ? "rtl" : "ltr", textAlign: Boolean(end) === ui.rtl ? "left" : "right" }}>{text}</Text>
    </View>
  )
  const lastDue = booking.schedule.length > 1 ? booking.schedule.at(-1)?.dueDate : null
  return (
    <Document title={`${s.invoiceTitle} ${invoice?.id ?? booking.id}`} author={siteConfig.company.legalName.en}>
      <KarvanPage locale={locale} footer={fill(s.footer, { name: siteConfig.company.legalName[locale], licence: siteConfig.company.licence })}>
        <Head ui={ui} locale={locale} title={s.invoiceTitle} reference={invoice?.id ?? booking.id} sub={fill(s.issuedOn, { date: formatDay(locale, invoice?.issueDate ?? booking.createdAt.slice(0, 10)) })} />
        <View style={{ ...ui.row, gap: 16, marginBottom: 14 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <ui.Label>{s.billTo}</ui.Label>
            <Latin bold end={ui.rtl}>{billing?.name || customer?.name.en || ""}</Latin>
            {billing ? <Latin size={8.5} end={ui.rtl}>{[billing.address, billing.city, billing.postal].filter(Boolean).join(", ")}</Latin> : null}
            {billing?.country ? <ui.P muted size={8.5}>{countryName(locale, billing.country)}</ui.P> : null}
            {customer?.email ? <Latin size={8.5} end={ui.rtl}>{customer.email}</Latin> : null}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <ui.Label>{s.from}</ui.Label>
            <ui.P>{siteConfig.company.legalName[locale]}</ui.P>
            <ui.P muted size={8.5}>{siteConfig.company.address[locale]}</ui.P>
            <ui.P muted size={8.5}>{fill(s.licence, { licence: siteConfig.company.licence })}</ui.P>
          </View>
        </View>
        <Facts
          ui={ui}
          items={[
            { label: s.booking, value: booking.id, latin: true },
            { label: s.trip, value: tour?.title[locale] ?? "" },
            { label: s.dates, value: formatDayRange(locale, booking.startDate, booking.endDate) },
            { label: s.currency, value: s[`currency_${currency}`] ?? currency },
          ]}
        />
        <View style={{ ...ui.row, paddingBottom: 4, gap: 8 }}>
          {cell(s.item, cols.label, { strong: true })}
          {cell(s.qty, cols.qty, { strong: true })}
          {cell(s.amount, cols.amount, { strong: true, end: true })}
        </View>
        <View style={{ height: 0.75, backgroundColor: INK.text }} />
        {booking.lines.map((line, index) => (
          <View key={`${line.kind}-${index}`} style={{ ...ui.row, borderBottomWidth: 0.5, borderBottomColor: INK.line, paddingVertical: 4, gap: 8 }}>
            {cell(line.label[locale], cols.label)}
            {cell(formatNumber(locale, line.quantity), cols.qty, { muted: true })}
            {cell(line.kind === "discount" ? `−${plain(shown[index] as string).replace(/^[-−]/, "")}` : plain(shown[index] as string), cols.amount, { end: true })}
          </View>
        ))}
        <View style={{ marginTop: 8, gap: 0.5 }}>
          <ui.Line label={s.total} value={totals.total} strong />
          <ui.Line label={s.paid} value={totals.paid} />
          <ui.Line label={s.due} value={totals.due} strong />
        </View>
        <View style={{ marginTop: 12, gap: 2 }}>
          <ui.H3>{s.paymentsTitle}</ui.H3>
          {payments.length === 0 ? <ui.P muted>{s.noPayments}</ui.P> : null}
          {payments.map((payment) => (
            <View key={payment.id} style={{ ...ui.row, justifyContent: "space-between", width: "100%", paddingVertical: 1.5 }}>
              <ui.P>{paymentLabel(payment, s)}</ui.P>
              <ui.P>{plain(exactMoney(locale, payment.amountCents, currency))}</ui.P>
            </View>
          ))}
        </View>
        {booking.schedule.length > 1 ? (
          <View style={{ marginTop: 10, gap: 2 }}>
            <ui.H3>{s.scheduleTitle}</ui.H3>
            {booking.schedule.map((item, index) => (
              <View key={`${item.kind}-${index}`} style={{ ...ui.row, justifyContent: "space-between", width: "100%", paddingVertical: 1.5 }}>
                <ui.P>{formatDay(locale, item.dueDate)}</ui.P>
                <ui.P>{plain(parts[index] as string)}</ui.P>
              </View>
            ))}
            {lastDue ? <ui.P muted size={8.5}>{fill(s.scheduleNote, { days: formatNumber(locale, BALANCE_DUE_DAYS) })}</ui.P> : null}
          </View>
        ) : null}
        {payments.some((payment) => payment.status === "pending" && payment.method === "bank_transfer") ? <ui.P muted size={8.5}>{fill(s.bankHold, { days: formatNumber(locale, BANK_HOLD_WORKING_DAYS) })}</ui.P> : null}
        <View style={{ marginTop: 10, gap: 1 }}>
          <ui.P muted size={8}>{fill(s.chargedNote, { currency: s[`currency_${currency}`] ?? currency })}</ui.P>
          <ui.P muted size={8}>{s.sampleNote}</ui.P>
        </View>
      </KarvanPage>
    </Document>
  )
}

/** One payment's receipt (P6b's transaction history): what was paid, when, how, toward which trip, and where the trip stands after it. */
function ReceiptDocument({ data, s, locale, paymentId }: { data: Detail; s: Strings; locale: Locale; paymentId: string }) {
  const ui = kit(locale)
  const { booking, tour, customer, payments, money: bookingMoney } = data
  const payment = payments.find((item) => item.id === paymentId)
  if (!payment) throw new Error(`no payment ${paymentId} on ${booking.id}`)
  const currency = booking.currency
  const totals = money(locale, booking, bookingMoney.paidCents, bookingMoney.dueCents)
  return (
    <Document title={`${s.receiptTitle} ${payment.id}`} author={siteConfig.company.legalName.en}>
      <KarvanPage locale={locale} footer={fill(s.footer, { name: siteConfig.company.legalName[locale], licence: siteConfig.company.licence })}>
        <Head ui={ui} locale={locale} title={s.receiptTitle} reference={payment.id.toUpperCase()} sub={fill(s.receiptOn, { date: formatDay(locale, payment.createdAt.slice(0, 10)) })} />
        <View style={{ ...ui.row, gap: 16, marginBottom: 14 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <ui.Label>{s.receivedFrom}</ui.Label>
            <Latin bold end={ui.rtl}>{customer?.name.en ?? ""}</Latin>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <ui.Label>{s.from}</ui.Label>
            <ui.P>{siteConfig.company.legalName[locale]}</ui.P>
            <ui.P muted size={8.5}>{siteConfig.company.address[locale]}</ui.P>
          </View>
        </View>
        <Facts
          ui={ui}
          items={[
            { label: s.booking, value: booking.id, latin: true },
            { label: s.trip, value: tour?.title[locale] ?? "" },
            { label: s.dates, value: formatDayRange(locale, booking.startDate, booking.endDate) },
            { label: s.currency, value: s[`currency_${currency}`] ?? currency },
          ]}
        />
        <View style={{ marginTop: 4, gap: 2 }}>
          <ui.Line label={paymentLabel(payment, s)} value={plain(exactMoney(locale, payment.amountCents, currency))} strong />
        </View>
        <View style={{ marginTop: 12, gap: 0.5 }}>
          <ui.Line label={s.total} value={totals.total} />
          <ui.Line label={s.paid} value={totals.paid} />
          <ui.Line label={s.due} value={totals.due} strong />
        </View>
        <View style={{ marginTop: 10, gap: 1 }}>
          <ui.P muted size={8}>{fill(s.chargedNote, { currency: s[`currency_${currency}`] ?? currency })}</ui.P>
          <ui.P muted size={8}>{s.sampleNote}</ui.P>
        </View>
      </KarvanPage>
    </Document>
  )
}

function TicketDocument({ data, s, locale, qr }: { data: Detail; s: Strings; locale: Locale; qr: { d: string; box: string } }) {
  const ui = kit(locale)
  const { booking, tour, travelers, money: bookingMoney } = data
  const tiers = tour ? refundTiers(tour.freeCancellation) : []
  const paid = bookingMoney.dueCents === 0 ? s.paidInFull : s.partlyPaid
  return (
    <Document title={`${s.ticketTitle} ${booking.id}`} author={siteConfig.company.legalName.en}>
      <KarvanPage locale={locale} footer={fill(s.footer, { name: siteConfig.company.legalName[locale], licence: siteConfig.company.licence })}>
        <Head ui={ui} locale={locale} title={s.ticketTitle} reference={booking.id} />
        {travelers.map((person, index) => (
          <View key={person.id} wrap={false} style={{ ...ui.row, borderWidth: 0.75, borderColor: INK.line, borderRadius: 8, marginBottom: 12 }}>
            <View style={{ flex: 1, padding: 12, gap: 6 }}>
              <ui.Label>{fill(s.ticketOf, { at: formatNumber(locale, index + 1), of: formatNumber(locale, travelers.length) })}</ui.Label>
              <Latin size={14} bold end={ui.rtl}>{person.name.en}</Latin>
              <ui.P>{tour?.title[locale] ?? ""}</ui.P>
              <View style={{ ...ui.row, gap: 18 }}>
                <View style={{ gap: 1 }}>
                  <ui.Label>{s.dates}</ui.Label>
                  <ui.P>{formatDayRange(locale, booking.startDate, booking.endDate)}</ui.P>
                </View>
                <View style={{ gap: 1 }}>
                  <ui.Label>{s.route}</ui.Label>
                  <ui.P>{`${tour?.startCity[locale] ?? ""} – ${tour?.endCity[locale] ?? ""}`}</ui.P>
                </View>
              </View>
              <ui.P muted size={8.5}>{paid}</ui.P>
            </View>
            <View style={{ width: 118, padding: 12, gap: 6, alignItems: "center", justifyContent: "center", backgroundColor: INK.soft, borderStyle: "dashed", ...(ui.rtl ? { borderRightWidth: 1, borderRightColor: INK.line } : { borderLeftWidth: 1, borderLeftColor: INK.line }) }}>
              <Qr qr={qr} size={78} />
              <Mono size={9.5}>{booking.id}</Mono>
            </View>
          </View>
        ))}
        <View style={{ marginTop: 4, gap: 2 }}>
          <ui.H3>{s.ticketNoteTitle}</ui.H3>
          <ui.P muted>{s.ticketNote}</ui.P>
          {tiers.map((tier) => (
            <ui.Bullet key={tier.fromDays}>{tier.toDays === null ? fill(s.tierFrom, { days: formatNumber(locale, tier.fromDays), pct: formatNumber(locale, tier.refundPct) }) : tier.fromDays === 0 ? fill(s.tierLast, { days: formatNumber(locale, tier.toDays + 1), pct: formatNumber(locale, tier.refundPct) }) : fill(s.tierBetween, { from: formatNumber(locale, tier.fromDays), to: formatNumber(locale, tier.toDays), pct: formatNumber(locale, tier.refundPct) })}</ui.Bullet>
          ))}
        </View>
      </KarvanPage>
    </Document>
  )
}

/** The travelers as a visa officer reads them: name, nationality, date of birth and the passport's last four, never more (P6a). */
function PassportTable({ ui, data, s, locale }: { ui: Kit; data: Detail; s: Strings; locale: Locale }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <ui.H2>{s.travelersTitle}</ui.H2>
      {data.travelers.map((person) => (
        <View key={person.id} wrap={false} style={{ ...ui.row, justifyContent: "space-between", alignItems: "center", gap: 8, borderBottomWidth: 0.5, borderBottomColor: INK.line, paddingVertical: 4.5 }}>
          <View style={{ flex: 1.4 }}>
            <Latin bold end={ui.rtl}>{person.name.en}</Latin>
          </View>
          <View style={{ flex: 1 }}>
            <ui.P size={8.5}>{`${s.nationality}: ${countryName(locale, person.nationality)}`}</ui.P>
          </View>
          <View style={{ flex: 1 }}>
            <ui.P size={8.5}>{`${s.born}: ${formatDay(locale, person.dateOfBirth)}`}</ui.P>
          </View>
          <View style={{ ...ui.row, gap: 4, alignItems: "center" }}>
            <ui.P muted size={8}>{s.passportShort}</ui.P>
            <Latin size={8.5}>{person.passport.masked.replace(/•/g, "*")}</Latin>
          </View>
        </View>
      ))}
    </View>
  )
}

/** A visa support letter (§9.3, new in P6a): who, which trip, when, and plainly that it isn't a visa. */
function VisaLetterDocument({ data, s, locale }: { data: Detail; s: Strings; locale: Locale }) {
  const ui = kit(locale)
  const { booking, tour, assignee, money: bookingMoney } = data
  const company = siteConfig.company.legalName[locale]
  return (
    <Document title={`${s.visaTitle} ${booking.id}`} author={siteConfig.company.legalName.en}>
      <KarvanPage locale={locale} footer={fill(s.footer, { name: company, licence: siteConfig.company.licence })}>
        <Head ui={ui} locale={locale} title={s.visaTitle} reference={booking.id} sub={fill(s.issuedOn, { date: formatDay(locale, demoToday()) })} />
        <View style={{ gap: 6, marginBottom: 14 }}>
          <ui.H3>{s.visaTo}</ui.H3>
          <ui.P>{fill(s.visaBody, { company, ref: booking.id, title: tour?.title[locale] ?? "", start: formatDay(locale, booking.startDate, "long"), end: formatDay(locale, booking.endDate, "long"), from: tour?.startCity[locale] ?? "", to: tour?.endCity[locale] ?? "" })}</ui.P>
          <ui.P>{bookingMoney.dueCents === 0 ? s.visaPaidFull : s.visaPaidPart}</ui.P>
        </View>
        <PassportTable ui={ui} data={data} s={s} locale={locale} />
        <View style={{ gap: 3, padding: 10, backgroundColor: INK.soft, borderRadius: 6, marginBottom: 14 }}>
          <ui.P size={9}>{s.visaNotVisa}</ui.P>
        </View>
        <View style={{ gap: 2 }}>
          <ui.P muted size={8.5}>{fill(s.visaSigned, { company })}</ui.P>
          <ui.P>{assignee?.name[locale] ?? company}</ui.P>
          {assignee ? <ui.P muted size={8.5}>{assignee.title[locale]}</ui.P> : null}
          <Latin size={8.5} end={ui.rtl}>{`${assignee?.email ?? siteConfig.company.email}  ·  ${siteConfig.company.phone}`}</Latin>
          <ui.P muted size={8.5}>{siteConfig.company.address[locale]}</ui.P>
        </View>
      </KarvanPage>
    </Document>
  )
}

/** The insurance on a booking as a certificate (§9.3, new in P6a): the level bought, who's covered, when, and the cover in the extra's own words. */
function InsuranceDocument({ data, s, locale, extra }: { data: Detail; s: Strings; locale: Locale; extra: { name: string; description: string } }) {
  const ui = kit(locale)
  const { booking, tour } = data
  const company = siteConfig.company.legalName[locale]
  return (
    <Document title={`${s.insuranceTitle} ${booking.id}`} author={siteConfig.company.legalName.en}>
      <KarvanPage locale={locale} footer={fill(s.footer, { name: company, licence: siteConfig.company.licence })}>
        <Head ui={ui} locale={locale} title={s.insuranceTitle} reference={`${booking.id}-INS`} sub={fill(s.issuedOn, { date: formatDay(locale, booking.createdAt.slice(0, 10)) })} />
        <Facts
          ui={ui}
          items={[
            { label: s.insuranceLevel, value: extra.name },
            { label: s.insurancePeriod, value: formatDayRange(locale, booking.startDate, booking.endDate) },
            { label: s.trip, value: tour?.title[locale] ?? "" },
            { label: s.booking, value: booking.id, latin: true },
          ]}
        />
        <View style={{ marginBottom: 14, gap: 4 }}>
          <ui.H2>{s.insuranceWhat}</ui.H2>
          <ui.P>{extra.description}</ui.P>
        </View>
        <PassportTable ui={ui} data={data} s={s} locale={locale} />
        <View style={{ gap: 3, padding: 10, backgroundColor: INK.soft, borderRadius: 6 }}>
          <ui.P size={9}>{fill(s.insuranceNote, { ref: booking.id })}</ui.P>
          <ui.P muted size={8.5}>{s.insuranceClaim}</ui.P>
        </View>
      </KarvanPage>
    </Document>
  )
}

/** The whole cost of a document sits behind this call. It reads the book, the strings and the fonts now, and not before. */
export async function downloadBookingDocument(reference: string, kind: "voucher" | "invoice" | "ticket" | "visa" | "insurance" | "receipt", locale: Locale, paymentId?: string) {
  const [data, strings] = await Promise.all([bookingsApi.detail(reference), fetch(`/api/shell/${locale}/documents`).then((response) => (response.ok ? (response.json() as Promise<{ documents: Strings }>) : Promise.reject(new Error(String(response.status)))))])
  if (!data) throw new Error(`no booking ${reference}`)
  const s = strings.documents
  const trackUrl = `${window.location.origin}${locale === "fa" ? "/fa" : ""}/track-booking?ref=${reference}`
  // A receipt's file is named by the payment, never by anything typed (no passport, no name).
  if (kind === "receipt") return downloadPdf(<ReceiptDocument data={data} s={s} locale={locale} paymentId={paymentId ?? ""} />, `karvan-receipt-${(paymentId ?? reference).toLowerCase()}.pdf`)
  if (kind === "invoice") return downloadPdf(<InvoiceDocument data={data} s={s} locale={locale} />, `karvan-invoice-${data.invoice?.id ?? reference}.pdf`)
  if (kind === "visa") return downloadPdf(<VisaLetterDocument data={data} s={s} locale={locale} />, `karvan-visa-letter-${reference}.pdf`)
  if (kind === "insurance") {
    const line = data.booking.lines.find((item) => item.kind === "extra" && item.extraId?.startsWith("ext-insurance-"))
    const extra = line?.extraId ? (await extrasApi.list()).items.find((item) => item.id === line.extraId) : undefined
    if (!line || !extra) throw new Error(`no insurance on ${reference}`)
    return downloadPdf(<InsuranceDocument data={data} s={s} locale={locale} extra={{ name: extra.name[locale], description: extra.description[locale] }} />, `karvan-insurance-${reference}.pdf`)
  }
  const qr = await qrPath(trackUrl)
  if (kind === "ticket") return downloadPdf(<TicketDocument data={data} s={s} locale={locale} qr={qr} />, `karvan-ticket-${reference}.pdf`)
  const photo = data.tour ? await photoForPdf(data.tour.photoIds[0] as string, 1080, 16 / 5) : null
  return downloadPdf(<VoucherDocument data={data} s={s} locale={locale} photo={photo} qr={qr} />, `karvan-voucher-${reference}.pdf`)
}
