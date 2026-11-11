import { siteConfig } from "@/config/site"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { BALANCE_DUE_DAYS, refundTiers } from "@/lib/pricing"
import { clusterByDistance, dedupeRoute, fitProjection, routePath } from "@/lib/site/map-geometry"
import type { TourDay } from "@/lib/site/tour-page"

import {
  Brand,
  Document,
  downloadPdf,
  PdfImage,
  INK,
  kit,
  KarvanPage,
  Path,
  photoForPdf,
  Svg,
  Text,
  View,
  type Kit,
} from "./kit"
import { Circle } from "@react-pdf/renderer"

/** Words the document needs, resolved by the page, so no strings file loads with it. */
export type ItineraryPdfStrings = {
  brandLine: string
  subtitle: string
  route: string
  dayByDay: string
  dayLabel: (day: number) => string
  overnight: string
  noStay: string
  meals: string
  noMeals: string
  mealNames: Record<"breakfast" | "lunch" | "dinner", string>
  included: string
  excluded: string
  terms: string
  deposit: string
  balance: string
  refundFrom: (days: number, pct: number) => string
  refundNone: (days: number) => string
  contact: string
  footer: string
}

export type ItineraryPdfData = {
  locale: Locale
  slug: string
  title: string
  summary: string
  coverPhotoId: string
  facts: { label: string; value: string }[]
  days: readonly TourDay[]
  inclusions: readonly string[]
  exclusions: readonly string[]
  freeCancellation: boolean
  /** The tour's own deposit share (`rulesOf(tour).depositPct`), what its checkout asks for. */
  depositPct: number
  strings: ItineraryPdfStrings
}

function RouteFigure({
  days,
  width,
  height,
  locale,
}: {
  days: readonly TourDay[]
  width: number
  height: number
  locale: Locale
}) {
  const stops = days.flatMap((day) => day.stops)
  const route = dedupeRoute(stops)
  if (route.length === 0) return null
  const project = fitProjection(route, width, height, 22)
  const path = routePath(route.map(project))
  const firsts = days.flatMap((day) => (day.stops[0] ? [{ point: project(day.stops[0]), day: day.day }] : []))
  // Days spent in one place share a pin: two numbers on one spot read as neither. The list beside it names every day.
  const marks = clusterByDistance(firsts, (first) => first.point, 15).flatMap((cluster) => cluster.items.slice(0, 1))
  return (
    <View style={{ width, height, backgroundColor: INK.soft, borderRadius: 6, overflow: "hidden" }}>
      <Svg viewBox={`0 0 ${width} ${height}`} width={width} height={height}>
        <Path d={path} stroke={INK.primary} strokeWidth={1.6} fill="none" strokeLinecap="round" />
        {marks.map((mark) => (
          <Circle key={mark.day} cx={mark.point.x} cy={mark.point.y} r={6.5} fill={INK.primary} />
        ))}
      </Svg>
      {marks.map((mark) => (
        <Text
          key={mark.day}
          style={{
            position: "absolute",
            left: mark.point.x - 8,
            top: mark.point.y - 5,
            width: 16,
            textAlign: "center",
            fontSize: 7,
            fontWeight: 700,
            color: INK.white,
          }}
        >
          {formatNumber(locale, mark.day)}
        </Text>
      ))}
    </View>
  )
}

function Day({
  day,
  photo,
  ui,
  strings,
  locale,
}: {
  day: TourDay
  photo: string | null
  ui: Kit
  strings: ItineraryPdfStrings
  locale: Locale
}) {
  const meals = day.meals.length
    ? day.meals.map((meal) => strings.mealNames[meal]).join(locale === "fa" ? "، " : ", ")
    : strings.noMeals
  return (
    <View
      wrap={false}
      style={{ ...ui.row, gap: 10, paddingVertical: 9, borderBottomWidth: 0.5, borderBottomColor: INK.line }}
    >
      {photo ? (
        <PdfImage src={photo} style={{ width: 84, height: 63, borderRadius: 4, objectFit: "cover" }} />
      ) : (
        <View style={{ width: 84, height: 63, borderRadius: 4, backgroundColor: INK.soft }} />
      )}
      <View style={{ flex: 1, ...ui.alignStart }}>
        <ui.Label>{strings.dayLabel(day.day)}</ui.Label>
        <ui.H3>{day.title}</ui.H3>
        <ui.P>{day.body}</ui.P>
        <View style={{ ...ui.row, gap: 12, marginTop: 3 }}>
          <ui.P muted size={8}>{`${strings.meals}: ${meals}`}</ui.P>
          <ui.P muted size={8}>{day.stay ? `${strings.overnight}: ${day.stay}` : strings.noStay}</ui.P>
        </View>
      </View>
    </View>
  )
}

/** The branded itinerary of §8.3, built on the kit. A real document: photo, route from the real coordinates, every day, what's included and the terms, in either language. */
function ItineraryDocument({
  data,
  cover,
  photos,
}: {
  data: ItineraryPdfData
  cover: string | null
  photos: (string | null)[]
}) {
  const { locale, strings } = data
  const ui = kit(locale)
  const tiers = refundTiers(data.freeCancellation)
  return (
    <Document
      title={`${data.title} · ${siteConfig.name[locale]}`}
      author={siteConfig.company.legalName[locale]}
      subject={strings.subtitle}
      language={locale}
    >
      <KarvanPage locale={locale} footer={strings.footer}>
        <View style={{ ...ui.row, justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <Brand locale={locale} />
          <Text style={{ flex: 1, fontSize: 8, color: INK.muted, textAlign: ui.rtl ? "left" : "right", direction: ui.rtl ? "rtl" : "ltr" }}>{strings.brandLine}</Text>
        </View>
        {cover ? (
          <PdfImage
            src={cover}
            style={{ width: "100%", height: 190, borderRadius: 8, objectFit: "cover", marginBottom: 14 }}
          />
        ) : null}
        <ui.Label>{strings.subtitle}</ui.Label>
        <View style={{ marginTop: 3, marginBottom: 6 }}>
          <ui.H1>{data.title}</ui.H1>
        </View>
        <ui.P>{data.summary}</ui.P>
        <View style={{ ...ui.row, gap: 8, marginTop: 12, marginBottom: 14 }}>
          {data.facts.map((fact) => (
            <View
              key={fact.label}
              style={{ flex: 1, backgroundColor: INK.soft, borderRadius: 5, padding: 7, ...ui.alignStart }}
            >
              <ui.Label>{fact.label}</ui.Label>
              <ui.P size={9}>{fact.value}</ui.P>
            </View>
          ))}
        </View>
        <ui.H2>{strings.route}</ui.H2>
        <View style={{ ...ui.row, gap: 12 }}>
          <RouteFigure days={data.days} width={250} height={250} locale={locale} />
          <View style={{ flex: 1, ...ui.alignStart }}>
            {data.days.map((day) => (
              <ui.P key={day.day} size={8.5}>{`${formatNumber(locale, day.day)}. ${day.title}`}</ui.P>
            ))}
          </View>
        </View>
      </KarvanPage>
      <KarvanPage locale={locale} footer={strings.footer}>
        <ui.H2>{strings.dayByDay}</ui.H2>
        {data.days.map((day, index) => (
          <Day key={day.day} day={day} photo={photos[index] ?? null} ui={ui} strings={strings} locale={locale} />
        ))}
        <View wrap={false} style={{ ...ui.row, gap: 16, marginTop: 14 }}>
          <View style={{ flex: 1 }}>
            <ui.H2>{strings.included}</ui.H2>
            {data.inclusions.map((item) => (
              <ui.Bullet key={item}>{item}</ui.Bullet>
            ))}
          </View>
          <View style={{ flex: 1 }}>
            <ui.H2>{strings.excluded}</ui.H2>
            {data.exclusions.map((item) => (
              <ui.Bullet key={item} tone={INK.accent}>
                {item}
              </ui.Bullet>
            ))}
          </View>
        </View>
        <View wrap={false} style={{ marginTop: 14, padding: 10, backgroundColor: INK.soft, borderRadius: 6 }}>
          <ui.H2>{strings.terms}</ui.H2>
          <ui.Bullet>{strings.deposit.replace("{pct}", formatNumber(locale, data.depositPct))}</ui.Bullet>
          <ui.Bullet>{strings.balance.replace("{days}", formatNumber(locale, BALANCE_DUE_DAYS))}</ui.Bullet>
          {tiers.map((tier) => (
            <ui.Bullet key={tier.fromDays}>
              {tier.refundPct > 0
                ? strings.refundFrom(tier.fromDays, tier.refundPct)
                : strings.refundNone((tier.toDays ?? 0) + 1)}
            </ui.Bullet>
          ))}
          <ui.P muted size={8}>
            {strings.contact}
          </ui.P>
        </View>
      </KarvanPage>
    </Document>
  )
}

export async function downloadItinerary(data: ItineraryPdfData) {
  const [cover, ...photos] = await Promise.all([
    photoForPdf(data.coverPhotoId, 1080, 500 / 190),
    ...data.days.map((day) => photoForPdf(day.photoId, 256, 4 / 3)),
  ])
  await downloadPdf(
    <ItineraryDocument data={data} cover={cover ?? null} photos={photos} />,
    `${siteConfig.name.en.toLowerCase()}-${data.slug}-${data.locale}.pdf`,
  )
}
