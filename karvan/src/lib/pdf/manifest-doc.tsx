import type { ReactNode } from "react"

import type { Room } from "@/lib/admin/rooming"
import type { Manifest } from "@/lib/api/ops"
import { formatDay, formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"

import { Brand, Document, downloadPdf, INK, KarvanPage, kit, Text, View, type Kit } from "./kit"

/**
 * The manifest and its rooming list as a PDF (§10.5), from the site's PDF kit (P4b, P5a). Persian lines carry both `direction` and `textAlign`
 * (LESSONS P4b.1, P4b.13); names, references and passport digits are Latin runs of their own, as a passport and a hotel read them; columns of
 * words fill their cell rather than shrink to it (P5a.21). The words come from the page, already in its language.
 */
export type ManifestStrings = Record<
  | "title"
  | "rooming"
  | "departure"
  | "guide"
  | "seats"
  | "checkIn"
  | "checkOut"
  | "name"
  | "booking"
  | "nationality"
  | "passport"
  | "expiry"
  | "needs"
  | "room"
  | "type"
  | "guests"
  | "medical"
  | "access"
  | "nameToCome"
  | "cot"
  | "sample"
  | "rooms",
  string
> & { diet: Record<string, string>; roomType: Record<string, string>; kind: Record<string, string> }

function Cell({ ui, width, children, latin, end, bold }: { ui: Kit; width: number; children: ReactNode; latin?: boolean; end?: boolean; bold?: boolean }) {
  const rtl = ui.rtl && !latin
  return (
    <Text style={{ width: `${width}%`, paddingHorizontal: 3, fontFamily: "Vazirmatn", fontSize: 8, fontWeight: bold ? 700 : 400, lineHeight: ui.rtl ? 1.6 : 1.4, color: INK.text, direction: rtl ? "rtl" : "ltr", textAlign: end ? (ui.rtl ? "left" : "right") : ui.rtl ? "right" : "left" }}>
      {children}
    </Text>
  )
}

function Row({ ui, head, children }: { ui: Kit; head?: boolean; children: ReactNode }) {
  return <View style={{ ...ui.row, paddingVertical: 4, borderBottomWidth: 0.5, borderBottomColor: INK.line, backgroundColor: head ? INK.soft : undefined }}>{children}</View>
}

function ManifestDocument({ data, rooms, locale, s }: { data: Manifest; rooms: Room[]; locale: Locale; s: ManifestStrings }) {
  const ui = kit(locale)
  const travelers = data.rows.flatMap((row) => row.travelers.map((traveler) => ({ traveler, bookingId: row.booking.id })))
  const day = (iso: string) => formatDay(locale, iso, "medium")
  const facts = [
    [s.departure, data.departure.id],
    [s.guide, data.guide?.name.en ?? "—"],
    [s.seats, formatNumber(locale, data.departure.sold + data.departure.held)],
    [s.checkIn, day(data.departure.startDate)],
    [s.checkOut, day(data.departure.endDate)],
  ] as const
  const head = (title: string) => (
    <View style={{ gap: 6, marginBottom: 14 }}>
      <View style={{ ...ui.row, justifyContent: "space-between", alignItems: "center" }}>
        <Brand locale={locale} />
        <ui.Label>{s.sample}</ui.Label>
      </View>
      <ui.H1>{title}</ui.H1>
      <ui.H3>{data.tour?.title[locale] ?? ""}</ui.H3>
      <View style={{ ...ui.row, flexWrap: "wrap", gap: 14 }}>
        {facts.map(([label, value]) => (
          <View key={label} style={{ gap: 1 }}>
            <ui.Label>{label}</ui.Label>
            <Text style={{ fontFamily: "Vazirmatn", fontSize: 9, color: INK.text, direction: "ltr", textAlign: ui.rtl ? "right" : "left" }}>{value}</Text>
          </View>
        ))}
      </View>
    </View>
  )
  return (
    <Document title={`${s.title} ${data.departure.id}`}>
      <KarvanPage locale={locale} footer={s.sample}>
        {head(s.title)}
        <Row ui={ui} head>
          <Cell ui={ui} width={27} bold>
            {s.name}
          </Cell>
          <Cell ui={ui} width={14} bold>
            {s.booking}
          </Cell>
          <Cell ui={ui} width={9} bold>
            {s.nationality}
          </Cell>
          <Cell ui={ui} width={12} bold>
            {s.passport}
          </Cell>
          <Cell ui={ui} width={13} bold>
            {s.expiry}
          </Cell>
          <Cell ui={ui} width={25} bold>
            {s.needs}
          </Cell>
        </Row>
        {travelers.map(({ traveler, bookingId }) => (
          <Row key={traveler.id} ui={ui}>
            <Cell ui={ui} width={27} latin>
              {traveler.name.en}
            </Cell>
            <Cell ui={ui} width={14} latin>
              {bookingId}
            </Cell>
            <Cell ui={ui} width={9} latin>
              {traveler.nationality.toUpperCase()}
            </Cell>
            <Cell ui={ui} width={12} latin>
              {traveler.passport.masked}
            </Cell>
            <Cell ui={ui} width={13}>
              {day(traveler.passport.expiry)}
            </Cell>
            <Cell ui={ui} width={25}>
              {[...traveler.dietary.map((diet) => s.diet[diet] ?? diet), traveler.medicalFlag ? s.medical : null, traveler.accessibilityFlag ? s.access : null].filter(Boolean).join(locale === "fa" ? "، " : ", ") || "—"}
            </Cell>
          </Row>
        ))}
      </KarvanPage>
      <KarvanPage locale={locale} footer={s.sample}>
        {head(s.rooming)}
        <ui.P muted size={8.5}>{`${s.rooms}: ${formatNumber(locale, rooms.length)}`}</ui.P>
        <Row ui={ui} head>
          <Cell ui={ui} width={10} bold>
            {s.room}
          </Cell>
          <Cell ui={ui} width={20} bold>
            {s.type}
          </Cell>
          <Cell ui={ui} width={52} bold>
            {s.guests}
          </Cell>
          <Cell ui={ui} width={18} bold>
            {s.booking}
          </Cell>
        </Row>
        {rooms.map((room) => (
          <Row key={room.number} ui={ui}>
            <Cell ui={ui} width={10}>
              {formatNumber(locale, room.number)}
            </Cell>
            <Cell ui={ui} width={20}>
              {`${s.roomType[room.type] ?? room.type}${room.cot ? ` + ${s.cot}` : ""}`}
            </Cell>
            <View style={{ width: "52%", gap: 1 }}>
              {room.guests.map((guest, index) => (
                <Text key={index} style={{ paddingHorizontal: 3, fontFamily: "Vazirmatn", fontSize: 8, color: guest.name ? INK.text : INK.muted, direction: guest.name ? "ltr" : ui.rtl ? "rtl" : "ltr", textAlign: ui.rtl ? "right" : "left" }}>
                  {guest.name ? `${guest.name} (${s.kind[guest.kind] ?? guest.kind})` : s.nameToCome}
                </Text>
              ))}
            </View>
            <Cell ui={ui} width={18} latin>
              {room.bookingId}
            </Cell>
          </Row>
        ))}
      </KarvanPage>
    </Document>
  )
}

export async function downloadManifest(data: Manifest, rooms: Room[], locale: Locale, strings: ManifestStrings) {
  return downloadPdf(<ManifestDocument data={data} rooms={rooms} locale={locale} s={strings} />, `karvan-manifest-${data.departure.id}.pdf`)
}
