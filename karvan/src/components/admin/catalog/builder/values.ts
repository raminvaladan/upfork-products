import type { BuilderBase, CatalogTour } from "@/lib/api/catalog-ops"
import { addDays, addMonths, nowMs, type ISODate } from "@/lib/clock"
import { toLatinDigits } from "@/lib/digits"
import type { TourInput } from "@/lib/api/catalog-ops"
import { HOUSE_RULES, type PriceRules } from "@/lib/pricing"
import type { ItineraryDay, TourBody, TourCore } from "@/lib/schemas/catalog"
import { sanitizeRich } from "@/lib/site/rich-text"

/**
 * The tour builder's form (P7c, row 54), as P7b's wizard is: one shape for new, duplicate and edit, flat enough for `diffValues` to word each
 * change. Every text a traveler reads is kept in both languages side by side. Nothing here imports zod (P2a.5): the checks are plain functions,
 * the resolver runs them per step.
 */

type Pair = { en: string; fa: string }
export type DayValues = {
  key: string
  title: Pair
  /** The rich text as HTML, a small safe subset (`sanitizeRich`). */
  html: Pair
  stops: { name: Pair; lat: number; lng: number }[]
  meals: ("breakfast" | "lunch" | "dinner")[]
  stayId: string
  activities: Pair
  extraIds: string[]
  photoId: string
}
export type PhotoValues = { id: string; focal: [number, number]; alt: Pair }
export type BuilderValues = {
  title: Pair
  slug: string
  summary: Pair
  destinationIds: string[]
  styles: string[]
  groupType: string
  activityLevel: number
  accommodation: string
  languages: string[]
  startCity: Pair
  endCity: Pair
  maxPerBooking: number
  ageMin: number
  signature: boolean
  includesFlights: boolean
  includesGuide: boolean
  designerId: string
  designerNote: Pair
  photos: PhotoValues[]
  videoUrl: string
  days: DayValues[]
  base: string
  single: string
  childPct: string
  infantPct: string
  discountPct: string
  groups: { min: string; pct: string }[]
  bands: { low: string; shoulder: string; high: string }
  seasons: { id: string; from: string; to: string; pct: string }[]
  depositPct: string
  /** What a traveler can add to this tour: the extras the checkout offers (a night before and after come with any tour with a night). */
  extras: string[]
  seasonMonths: number[]
  minGroup: number
  maxGroup: number
  plan: { on: boolean; weekdays: number[]; from: string; to: string; every: number; guideId: string }
  inclusions: Pair[]
  exclusions: Pair[]
  health: Pair
  packing: Pair[]
  customs: Pair[]
  connectivity: Pair
  freeCancellation: boolean
  instantConfirmation: boolean
  seoTitle: Pair
  seoDescription: Pair
  publish: "draft" | "publish" | "schedule"
  publishDay: string
  publishTime: string
}

export const STEP_IDS = ["basics", "media", "itinerary", "pricing", "departures", "content", "seo", "review"] as const
export type StepId = (typeof STEP_IDS)[number]

const empty = (): Pair => ({ en: "", fa: "" })
const pairOf = (text: { en: string; fa: string } | undefined | null): Pair => ({ en: text?.en ?? "", fa: text?.fa ?? "" })
let keyCounter = 0
/** A day card's own key, so it keeps its state while the days move (L-N221). Made in an event or once per form. */
export const dayKey = () => `d${(keyCounter += 1).toString(36)}${nowMs().toString(36).slice(-4)}`

/** Lower-case Latin words joined by hyphens, from a tour's English name. */
export const slugify = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "")

/** Plain words from the editor's HTML, for everything that reads a day as text (cards, the PDF, search). */
export const plainOf = (html: string) =>
  html
    .replace(/<\/(p|li|h[1-6])>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n\n")
    .trim()

const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
/** A day's plain text as the editor's first HTML: one paragraph a line. */
export const htmlOf = (text: string) =>
  text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
    .join("")

const money = (cents: number) => (cents / 100).toFixed(0)
const lines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)

/** The form's values for a new tour: one destination's worth of sensible defaults, nothing pretending to be a real trip yet. */
export function newValues(base: BuilderBase, staffId: string): BuilderValues {
  const designer = base.designers.find((item) => item.id === staffId)?.id ?? base.designers[0]?.id ?? staffId
  return {
    title: empty(),
    slug: "",
    summary: empty(),
    destinationIds: [],
    styles: [],
    groupType: "small_group",
    activityLevel: 2,
    accommodation: "comfort",
    languages: ["en"],
    startCity: empty(),
    endCity: empty(),
    maxPerBooking: 8,
    ageMin: 8,
    signature: false,
    includesFlights: false,
    includesGuide: true,
    designerId: designer,
    designerNote: empty(),
    photos: [],
    videoUrl: "",
    days: [],
    base: "",
    single: "",
    childPct: String(HOUSE_RULES.childPct),
    infantPct: String(HOUSE_RULES.infantPct),
    discountPct: "0",
    groups: [],
    bands: { low: String(HOUSE_RULES.bands.low), shoulder: String(HOUSE_RULES.bands.shoulder), high: String(HOUSE_RULES.bands.high) },
    seasons: [],
    depositPct: String(HOUSE_RULES.depositPct),
    extras: [],
    seasonMonths: [3, 4, 5, 9, 10, 11],
    minGroup: 4,
    maxGroup: 16,
    plan: { on: true, weekdays: [6], from: addDays(base.today, 30), to: addMonths(base.today, 9), every: 2, guideId: "" },
    inclusions: [],
    exclusions: [],
    health: empty(),
    packing: [],
    customs: [],
    connectivity: empty(),
    freeCancellation: true,
    instantConfirmation: true,
    seoTitle: empty(),
    seoDescription: empty(),
    publish: "draft",
    publishDay: addDays(base.today, 1),
    publishTime: "09:00",
  }
}

/** An existing tour's values (edit, or duplicate with a new address). */
export function valuesOf(source: CatalogTour, base: BuilderBase): BuilderValues {
  const { tour } = source
  const body = source.body as TourBody
  const rules = tour.pricing ?? HOUSE_RULES
  const media = tour.media ?? {}
  return {
    ...newValues(base, tour.designerId),
    title: pairOf(tour.title),
    slug: tour.slug,
    summary: pairOf(tour.summary),
    destinationIds: [...tour.destinationIds],
    styles: [...tour.styles],
    groupType: tour.groupType,
    activityLevel: tour.activityLevel,
    accommodation: tour.accommodation,
    languages: [...tour.guideLanguages],
    startCity: pairOf(tour.startCity),
    endCity: pairOf(tour.endCity),
    maxPerBooking: tour.maxPerBooking ?? 8,
    ageMin: tour.ageMin,
    signature: tour.signature,
    includesFlights: tour.includesFlights,
    includesGuide: tour.includesGuide,
    designerId: tour.designerId,
    designerNote: pairOf(body.designerNote),
    photos: tour.photoIds.map((id) => ({ id, focal: (media[id]?.focal as [number, number] | undefined) ?? [-1, -1], alt: pairOf(media[id]?.alt) })),
    videoUrl: tour.videoUrl ?? "",
    days: body.itinerary.map((day) => ({
      key: `day-${day.day}`,
      title: pairOf(day.title),
      html: day.html ? pairOf(day.html) : { en: htmlOf(day.body.en), fa: htmlOf(day.body.fa) },
      stops: day.stops.map((stop) => ({ name: pairOf(stop.name), lat: stop.coords.lat, lng: stop.coords.lng })),
      meals: [...day.meals],
      stayId: day.stayId ?? "",
      activities: { en: (day.activities ?? []).map((item) => item.en).join("\n"), fa: (day.activities ?? []).map((item) => item.fa).join("\n") },
      extraIds: [...day.optionalExtraIds],
      photoId: day.photoId,
    })),
    base: money(tour.basePriceCents),
    single: money(tour.singleSupplementCents),
    childPct: String(rules.childPct),
    infantPct: String(rules.infantPct),
    discountPct: String(rules.discountPct),
    groups: rules.groups.map((rule) => ({ min: String(rule.min), pct: String(rule.pct) })),
    bands: { low: String(rules.bands.low), shoulder: String(rules.bands.shoulder), high: String(rules.bands.high) },
    seasons: rules.seasons.map((season) => ({ id: season.id, from: season.from, to: season.to, pct: String(season.pct) })),
    depositPct: String(rules.depositPct),
    extras: [...tour.extraIds],
    seasonMonths: [...tour.seasonMonths],
    minGroup: tour.minGroup,
    maxGroup: tour.maxGroup,
    plan: { ...newValues(base, tour.designerId).plan, on: false, weekdays: [tour.departureWeekday] },
    inclusions: body.inclusions.map(pairOf),
    exclusions: body.exclusions.map(pairOf),
    health: pairOf(body.know.health),
    packing: body.know.packing.map(pairOf),
    customs: body.know.customs.map(pairOf),
    connectivity: pairOf(body.know.connectivity),
    freeCancellation: tour.freeCancellation,
    instantConfirmation: tour.instantConfirmation,
    seoTitle: pairOf(body.seo.title),
    seoDescription: pairOf(body.seo.description),
  }
}

const int = (text: string) => {
  const plain = toLatinDigits(String(text)).trim().replace(/[٪%]/g, "").replace("−", "-")
  return /^-?\d+$/.test(plain) ? Number(plain) : Number.NaN
}
export const centsOf = (text: string) => {
  const plain = toLatinDigits(String(text)).replace(/[٬,\s$]/g, "").replace("٫", ".")
  return /^\d+(\.\d{1,2})?$/.test(plain) ? Math.round(Number(plain) * 100) : Number.NaN
}

/** The tour's price rules from the form, or null while one doesn't parse. */
export function rulesFrom(values: Pick<BuilderValues, "childPct" | "infantPct" | "discountPct" | "groups" | "bands" | "seasons" | "depositPct">): PriceRules | null {
  const rules: PriceRules = {
    childPct: int(values.childPct),
    infantPct: int(values.infantPct),
    discountPct: int(values.discountPct || "0"),
    groups: values.groups.map((rule) => ({ min: int(rule.min), pct: int(rule.pct) })),
    bands: { low: int(values.bands.low), shoulder: int(values.bands.shoulder), high: int(values.bands.high) },
    seasons: values.seasons.map((season) => ({ id: season.id, from: season.from, to: season.to, pct: int(season.pct) })),
    depositPct: int(values.depositPct),
  }
  const numbers = [rules.childPct, rules.infantPct, rules.discountPct, rules.depositPct, rules.bands.low, rules.bands.shoulder, rules.bands.high, ...rules.groups.flatMap((rule) => [rule.min, rule.pct]), ...rules.seasons.map((season) => season.pct)]
  return numbers.every(Number.isFinite) ? rules : null
}

const pairText = (pair: Pair): Pair => ({ en: pair.en.trim(), fa: pair.fa.trim() || pair.en.trim() })

/** The book's tour from the form: what `createTour` and `updateTour` write. */
export function toInput(values: BuilderValues, base: BuilderBase, source: CatalogTour | null): TourInput {
  const rules = rulesFrom(values) ?? HOUSE_RULES
  const home = base.destinations.find((item) => item.id === values.destinationIds[0])
  const photos = values.photos.map((photo) => photo.id)
  const media: NonNullable<TourCore["media"]> = {}
  for (const photo of values.photos) {
    const own = photo.focal[0] >= 0 || photo.alt.en.trim() || photo.alt.fa.trim()
    if (own) media[photo.id] = { ...(photo.focal[0] >= 0 ? { focal: photo.focal } : {}), ...(photo.alt.en.trim() || photo.alt.fa.trim() ? { alt: pairText(photo.alt) } : {}) }
  }
  const itinerary: ItineraryDay[] = values.days.map((day, index) => ({
    day: index + 1,
    title: pairText(day.title),
    body: { en: plainOf(day.html.en), fa: plainOf(day.html.fa) || plainOf(day.html.en) },
    html: { en: sanitizeRich(day.html.en), fa: sanitizeRich(day.html.fa || day.html.en) },
    stops: day.stops.length ? day.stops.map((stop) => ({ name: pairText(stop.name), coords: { lat: stop.lat, lng: stop.lng } })) : home ? [{ name: pairText(home.name), coords: home.coords }] : [],
    meals: day.meals,
    stayId: day.stayId || null,
    photoId: day.photoId || photos[0] || "",
    optionalExtraIds: day.extraIds,
    activities: lines(day.activities.en).map((en, position) => ({ en, fa: lines(day.activities.fa)[position] ?? en })),
  }))
  const previous = source?.tour
  const extraIds = [...new Set([...values.extras, ...values.days.flatMap((day) => day.extraIds)])].filter((id) => id !== "ext-night-before" && id !== "ext-night-after")
  const firstWeekday = values.plan.weekdays[0]
  const core: TourInput["core"] = {
    slug: values.slug,
    title: pairText(values.title),
    summary: pairText(values.summary),
    destinationIds: values.destinationIds,
    startCity: pairText(values.startCity),
    endCity: pairText(values.endCity),
    styles: values.styles as TourCore["styles"],
    durationDays: Math.max(1, values.days.length),
    groupType: values.groupType as TourCore["groupType"],
    minGroup: values.minGroup,
    maxGroup: values.maxGroup,
    ageMin: values.ageMin,
    activityLevel: values.activityLevel,
    accommodation: values.accommodation as TourCore["accommodation"],
    guideLanguages: values.languages,
    includesFlights: values.includesFlights,
    includesGuide: values.includesGuide,
    mealsIncluded: itinerary.reduce((sum, day) => sum + day.meals.length, 0),
    instantConfirmation: values.instantConfirmation,
    freeCancellation: values.freeCancellation,
    signature: values.signature,
    basePriceCents: centsOf(values.base),
    singleSupplementCents: Number.isFinite(centsOf(values.single)) ? centsOf(values.single) : 0,
    seasonMonths: [...values.seasonMonths].sort((a, b) => a - b),
    departureWeekday: firstWeekday ?? previous?.departureWeekday ?? 6,
    photoIds: photos,
    extraIds,
    designerId: values.designerId,
    pricing: rules,
    media,
    videoUrl: values.videoUrl.trim() || undefined,
    maxPerBooking: values.maxPerBooking,
  }
  const previousBody = source?.body as TourBody | null | undefined
  const body: TourBody = {
    highlights: previousBody?.highlights?.length
      ? previousBody.highlights
      : itinerary.slice(0, 5).map((day) => ({ text: day.title, photoId: day.photoId })),
    designerNote: pairText(values.designerNote),
    itinerary,
    inclusions: values.inclusions.map(pairText),
    exclusions: values.exclusions.map(pairText),
    questions: previousBody?.questions ?? [],
    know: { health: pairText(values.health), packing: values.packing.map(pairText), customs: values.customs.map(pairText), connectivity: pairText(values.connectivity) },
    seo: { title: pairText(values.seoTitle.en ? values.seoTitle : values.title), description: pairText(values.seoDescription.en ? values.seoDescription : values.summary) },
  }
  return { core, body }
}

// ---- Checks per step, and the publish checklist --------------------------------------------------------------------------------------------

export type Problem = { path: string; code: string; values?: Record<string, number> }

const hasBoth = (pair: Pair) => pair.en.trim().length > 0 && pair.fa.trim().length > 0

/** What stops a step from moving on: the hard rules. What a tour needs to go on sale is the checklist's (below). */
export function stepProblems(step: StepId, values: BuilderValues, base: BuilderBase, selfId: string | null): Problem[] {
  const out: Problem[] = []
  const need = (ok: boolean, path: string, code = "required", extra?: Record<string, number>) => {
    if (!ok) out.push({ path, code, ...(extra ? { values: extra } : {}) })
  }
  if (step === "basics") {
    need(values.title.en.trim().length >= 3, "title.en", "min", { count: 3 })
    need(values.title.fa.trim().length >= 2, "title.fa", "min", { count: 2 })
    if (!values.slug) need(false, "slug")
    else if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(values.slug)) need(false, "slug", "slug")
    else need(!base.slugs.some((item) => item.slug === values.slug && item.id !== selfId), "slug", "slugTaken")
    need(values.destinationIds.length > 0, "destinationIds")
    need(values.styles.length > 0 && values.styles.length <= 3, "styles", values.styles.length > 3 ? "max" : "required", values.styles.length > 3 ? { count: 3 } : undefined)
    need(values.languages.length > 0, "languages")
    // Each language's field carries its own problem: a check on the pair would stay on the field that was blurred first.
    for (const pair of ["startCity", "endCity"] as const) {
      need(values[pair].en.trim().length > 0, `${pair}.en`)
      need(values[pair].fa.trim().length > 0, `${pair}.fa`)
    }
    need(values.maxPerBooking >= 1 && values.maxPerBooking <= 12, "maxPerBooking", "range", { min: 1, max: 12 })
  }
  if (step === "media") {
    need(values.photos.length >= 1, "photos", "cover")
    if (values.videoUrl.trim()) need(/^https:\/\/(www\.)?(youtube\.com|youtu\.be|vimeo\.com)\//.test(values.videoUrl.trim()), "videoUrl", "video")
  }
  if (step === "itinerary") {
    need(values.days.length >= 1 && values.days.length <= 16, "days", "days")
    values.days.forEach((day, index) => need(day.title.en.trim().length > 0, `days.${index}.title.en`))
  }
  if (step === "pricing") {
    const cents = centsOf(values.base)
    need(Number.isFinite(cents) && cents >= 10_000 && cents <= 10_000_000, "base", "price")
    if (values.single.trim()) need(Number.isFinite(centsOf(values.single)), "single", "invalid")
    const pct = (text: string, path: string, min: number, max: number) => {
      const value = int(text)
      need(Number.isFinite(value) && value >= min && value <= max, path, "range", { min, max })
    }
    pct(values.childPct, "childPct", 0, 100)
    pct(values.infantPct, "infantPct", 0, 100)
    pct(values.discountPct || "0", "discountPct", 0, 50)
    pct(values.depositPct, "depositPct", 10, 100)
    pct(values.bands.low, "bands.low", -30, 50)
    pct(values.bands.shoulder, "bands.shoulder", -30, 50)
    pct(values.bands.high, "bands.high", -30, 50)
    values.groups.forEach((rule, index) => {
      pct(rule.min, `groups.${index}.min`, 2, 24)
      pct(rule.pct, `groups.${index}.pct`, 1, 30)
    })
    values.seasons.forEach((season, index) => {
      pct(season.pct, `seasons.${index}.pct`, -30, 50)
      need(Boolean(season.from && season.to && season.to >= season.from), `seasons.${index}.to`, "order")
    })
  }
  if (step === "departures") {
    need(values.seasonMonths.length > 0, "seasonMonths")
    need(values.minGroup >= 1 && values.minGroup <= values.maxGroup, "minGroup", "range", { min: 1, max: values.maxGroup })
    need(values.maxGroup >= 8 && values.maxGroup <= 24, "maxGroup", "range", { min: 8, max: 24 })
    if (values.plan.on) {
      need(values.plan.weekdays.length > 0, "plan.weekdays")
      need(Boolean(values.plan.from && values.plan.to && values.plan.to >= values.plan.from), "plan.to", "order")
    }
  }
  if (step === "review" && values.publish === "schedule") {
    need(/^\d{4}-\d{2}-\d{2}$/.test(values.publishDay) && values.publishDay >= base.today, "publishDay", "future")
    need(/^\d{2}:\d{2}$/.test(values.publishTime), "publishTime", "invalid")
  }
  return out
}

/** The checklist of §10.7 step 8: each item says what's missing and which step mends it. Required ones block publishing; the rest advise. */
export type CheckItem = { id: string; step: StepId; ok: boolean; required: boolean; count?: number }

export function checklist(values: BuilderValues, plannedDates: number, existingDates: number, libraryAlt: (id: string) => boolean): CheckItem[] {
  const altMissing = values.photos.filter((photo) => !(photo.alt.en.trim() && photo.alt.fa.trim()) && !libraryAlt(photo.id)).length
  const daysWithoutWords = values.days.filter((day) => !plainOf(day.html.en) || !plainOf(day.html.fa) || !day.title.fa.trim()).length
  const seoTitle = values.seoTitle.en || values.title.en
  const seoDescription = values.seoDescription.en || values.summary.en
  return [
    { id: "names", step: "basics", ok: hasBoth(values.title) && hasBoth(values.summary), required: true },
    { id: "photos", step: "media", ok: values.photos.length >= 5, required: true, count: values.photos.length },
    { id: "alt", step: "media", ok: values.photos.length > 0 && altMissing === 0, required: false, count: altMissing },
    { id: "days", step: "itinerary", ok: values.days.length > 0 && daysWithoutWords === 0, required: true, count: daysWithoutWords },
    { id: "stays", step: "itinerary", ok: values.days.slice(0, -1).every((day) => day.stayId), required: false, count: values.days.slice(0, -1).filter((day) => !day.stayId).length },
    { id: "price", step: "pricing", ok: Number.isFinite(centsOf(values.base)) && centsOf(values.base) >= 10_000, required: true },
    { id: "dates", step: "departures", ok: existingDates + plannedDates > 0, required: true, count: existingDates + plannedDates },
    { id: "inclusions", step: "content", ok: values.inclusions.length >= 3 && values.exclusions.length >= 2, required: true },
    { id: "know", step: "content", ok: hasBoth(values.health) && values.packing.length >= 3, required: false },
    { id: "seo", step: "seo", ok: seoTitle.length > 0 && seoTitle.length <= 60 && seoDescription.length >= 70 && seoDescription.length <= 160, required: false },
  ]
}

export const ready = (items: readonly CheckItem[]) => items.every((item) => item.ok || !item.required)

/** The moment a schedule names, on the operator's clock: the demo's days and times are Türkiye's, UTC+3 all year (P2a.2). */
export const scheduleInstant = (day: string, time: string) => new Date(`${day}T${time}:00.000+03:00`).toISOString()

export type { ISODate }
