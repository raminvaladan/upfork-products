"use client"

import { useLocale, useTranslations } from "next-intl"
import { useRouter } from "@/lib/i18n/navigation"
import { useEffect, useMemo, useRef, useState } from "react"
import { useForm, useWatch, type FieldErrors, type Resolver } from "react-hook-form"
import { toast } from "sonner"

import { useConsoleFormat } from "@/components/admin/dashboard/format"
import { PageHeader } from "@/components/admin/page-header"
import { clearDraft, readDraft, SavedLine, saveDraftNow, useAutosave } from "@/components/forms/autosave"
import { DiffReview, diffValues, type Change } from "@/components/forms/diff-review"
import { Wizard, type WizardStep } from "@/components/forms/wizard"
import { KarvanImage } from "@/components/media/karvan-image"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { hrefFor, routeById } from "@/config/routes"
import { catalogOpsApi, type BuilderBase, type CatalogTour } from "@/lib/api/catalog-ops"
import { useApiQuery } from "@/lib/api/hooks"
import { formatNumber, formatTimeAgo } from "@/lib/format"
import { separator, type Locale } from "@/lib/i18n/locales"
import { seatPrice } from "@/lib/pricing"
import { useNow } from "@/lib/clock-react"

import { CatalogNotFound, newDraftId, useCatalogProblem, useStaffId } from "../shared"
import { builderKey } from "./keys"
import { ItineraryStep } from "./step-itinerary"
import { MediaStep, useLibrary } from "./step-media"
import { BasicsStep, ContentStep, DeparturesStep, PricingStep, ReviewStep, SeoStep } from "./steps"
import { centsOf, checklist, newValues, ready, rulesFrom, scheduleInstant, slugify, STEP_IDS, stepProblems, toInput, valuesOf, type BuilderValues, type StepId } from "./values"


const STEP_FIELDS: Record<StepId, readonly string[]> = {
  basics: ["title", "slug", "summary", "destinationIds", "styles", "languages", "startCity", "endCity", "maxPerBooking"],
  media: ["photos", "videoUrl"],
  itinerary: ["days"],
  pricing: ["base", "single", "childPct", "infantPct", "discountPct", "depositPct", "bands", "groups", "seasons"],
  departures: ["seasonMonths", "minGroup", "maxGroup", "plan"],
  content: ["inclusions", "exclusions"],
  seo: ["seoTitle", "seoDescription"],
  review: ["publishDay", "publishTime"],
}

/** Row 54: new (`mode` new, `from` for a copy) and edit, one form. */
export function TourBuilderPage({ mode, id }: { mode: "new" | "edit"; id: string | null }) {
  const t = useTranslations("adminBuilder")
  const base = useApiQuery(["catalog", "builderBase"], () => catalogOpsApi.builderBase(), { staleTime: 60_000 })
  const source = useApiQuery(["catalog", "tour", id], () => catalogOpsApi.tour(id as string), { enabled: Boolean(id) })
  const locale = useLocale() as Locale
  const ready$ = base.data && (!id || source.data !== undefined)
  // The heading stays the same while the tour loads; its name, a line of its own held at its height, doesn't push the page (0.028 at 390).
  const title = mode === "edit" ? t("editTitle") : t("newTitle")
  return (
    <div className="console-page tb-page" data-tour-builder={mode} data-builder-id={id ?? undefined}>
      <PageHeader
        eyebrow={
          mode === "edit" ? (
            <span className="block truncate" dir="auto" data-edit-name="">
              {source.data ? source.data.tour.title[locale] : " "}
            </span>
          ) : undefined
        }
        title={title}
        description={mode === "edit" ? t("editDescription") : t("newDescription")}
      />
      {base.isError || source.isError ? (
        <div className="dt-state" role="alert" data-builder-state="error">
          <p className="text-sm font-semibold">{t("errorTitle")}</p>
          <p className="max-w-sm text-[0.8125rem] text-muted-foreground">{t("errorBody")}</p>
          <Button size="sm" variant="outline" onClick={() => void Promise.all([base.refetch(), source.refetch()])} data-builder-retry="">
            {t("retry")}
          </Button>
        </div>
      ) : !ready$ ? (
        <div className="grid gap-3" aria-hidden="true" data-builder-state="pending">
          <Skeleton className="h-11 w-full" />
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_19rem]">
            <Skeleton className="h-[36rem] w-full" />
            <Skeleton className="h-80 w-full" />
          </div>
        </div>
      ) : id && !source.data ? (
        <CatalogNotFound kind="tour" id={id} />
      ) : (
        <BuilderForm key={`${mode}-${id ?? "new"}`} base={base.data as BuilderBase} source={source.data ?? null} mode={mode} />
      )}
    </div>
  )
}

function BuilderForm({ base, source, mode }: { base: BuilderBase; source: CatalogTour | null; mode: "new" | "edit" }) {
  const t = useTranslations("adminBuilder")
  const ts = useTranslations("adminBuilder.steps")
  const locale = useLocale() as Locale
  const router = useRouter()
  const staffId = useStaffId()
  const problem = useCatalogProblem()
  const editing = mode === "edit" ? source : null
  const selfId = editing?.tour.id ?? null
  const key = builderKey(selfId)
  const initial = useMemo(() => (source ? valuesOf(source, base) : newValues(base, staffId)), [source, base, staffId])
  // A draft found on opening is offered back, never applied silently (P7a's autosave).
  const [offer, setOffer] = useState(() => {
    const draft = readDraft(key)
    return draft && JSON.stringify(draft.values) !== JSON.stringify(initial) ? draft : null
  })
  const resolver: Resolver<BuilderValues> = async (values) => {
    const problems = STEP_IDS.flatMap((step) => stepProblems(step, values, base, selfId))
    if (problems.length === 0) return { values, errors: {} }
    const errors: Record<string, unknown> = {}
    for (const item of problems) {
      const parts = item.path.split(".")
      let at = errors
      parts.forEach((part, index) => {
        if (index === parts.length - 1) at[part] = { type: item.code, message: item.values ? `${item.code}|${JSON.stringify(item.values)}` : item.code }
        else at = (at[part] ??= {}) as Record<string, unknown>
      })
    }
    return { values: {}, errors: errors as FieldErrors<BuilderValues> }
  }
  const form = useForm<BuilderValues>({ defaultValues: initial, mode: "onTouched", resolver })
  const autosave = useAutosave(form, key)
  const values = useWatch({ control: form.control }) as BuilderValues
  const library = useLibrary(true)
  const libraryAlt = (photoId: string) => Boolean(library.data?.find((photo) => photo.id === photoId)?.alt.fa)
  const [step, setStep] = useState(0)
  const [slugEdited, setSlugEdited] = useState(mode === "edit")
  const [changes, setChanges] = useState<Change[] | null>(null)
  const [saving, setSaving] = useState(false)
  const [previewing, setPreviewing] = useState(false)
  const draftId = useRef<string | null>(null)
  // The slug follows the English name until someone types their own.
  const titleEn = values.title?.en ?? ""
  useEffect(() => {
    if (!slugEdited && titleEn) form.setValue("slug", slugify(titleEn), { shouldDirty: true })
  }, [titleEn, slugEdited, form])

  const planned = useApiQuery(
    ["catalog", "planCount", JSON.stringify(values.plan), JSON.stringify(values.seasonMonths)],
    () => (values.plan.on && values.plan.weekdays.length && values.plan.to >= values.plan.from ? catalogOpsApi.planDates({ tourId: selfId ?? "tr-new", rule: { weekdays: values.plan.weekdays, from: values.plan.from, to: values.plan.to, every: values.plan.every as 1 }, capacity: values.maxGroup, guideId: null, priceCents: null, draft: { id: selfId ?? "tr-new", code: editing?.tour.code ?? 99, seasonMonths: values.seasonMonths } }) : Promise.resolve([])),
    { placeholderData: (previous) => previous },
  )
  const plannedNew = (planned.data ?? []).filter((item) => item.state === "new").length
  const items = checklist(values, plannedNew, editing?.departures.length ?? 0, libraryAlt)
  const open = (id: StepId) => setStep(STEP_IDS.indexOf(id))

  const planOf = (input: BuilderValues) => (input.plan.on && input.plan.weekdays.length ? { rule: { weekdays: input.plan.weekdays, from: input.plan.from, to: input.plan.to, every: input.plan.every as 1 | 2 | 3 | 4 }, capacity: input.maxGroup, guideId: input.plan.guideId || null, priceCents: null } : null)

  const write = async (input: BuilderValues) => {
    const tour = toInput(input, base, source)
    if (editing) {
      const done = await catalogOpsApi.update(editing.tour.id, tour, planOf(input), staffId)
      if (input.publish === "publish" && editing.state !== "published") await catalogOpsApi.setStatus([editing.tour.id], "publish", staffId)
      if (input.publish === "schedule") await catalogOpsApi.schedule(editing.tour.id, scheduleInstant(input.publishDay, input.publishTime), staffId)
      clearDraft(key)
      toast.success(t("saved", { count: done.repriced, made: done.made }))
      router.push(hrefFor(routeById("admin.tours.detail"), { params: { id: editing.tour.id } }) as never)
      return
    }
    const publish = input.publish === "schedule" ? { action: "schedule" as const, at: scheduleInstant(input.publishDay, input.publishTime) } : { action: input.publish }
    const made = await catalogOpsApi.create({ ...tour, draftId: (draftId.current ??= newDraftId()) }, planOf(input), publish, staffId)
    clearDraft(key)
    toast.success(t(`created.${input.publish}`, { name: made.title[locale] }))
    router.push(hrefFor(routeById("admin.tours.detail"), { params: { id: made.id } }) as never)
  }

  const submit = async (input: BuilderValues) => {
    if (input.publish !== "draft" && !ready(items)) {
      open("review")
      toast.error(t("notReady"))
      return
    }
    if (editing) {
      const labels = (path: string) => t.has(`diff.${path.split(".")[0]}` as "diff.title") ? t(`diff.${path.split(".")[0]}` as "diff.title") : path
      const found = diffValues(flatOf(initial), flatOf(input), labels, (_, value) => (value === null || value === undefined ? "" : Array.isArray(value) ? value.join(", ") : typeof value === "boolean" ? (value ? "✓" : "✗") : String(value)))
      if (found.length === 0 && input.publish === "draft") {
        toast.info(t("nothingChanged"))
        return
      }
      setChanges(found)
      return
    }
    try {
      setSaving(true)
      await write(input)
    } catch (error) {
      problem(error)
    } finally {
      setSaving(false)
    }
  }

  const preview = () => {
    setPreviewing(true)
    // What's on screen now, not what the autosave last wrote: the preview tab reads this draft (DECISIONS P7c.6).
    saveDraftNow(key, form.getValues())
    window.open(hrefFor(routeById("admin.tours.preview"), { params: { id: selfId ?? "new" }, locale }), "_blank", "noopener")
    window.setTimeout(() => setPreviewing(false), 600)
  }

  const steps: WizardStep<BuilderValues>[] = STEP_IDS.map((id) => ({
    id,
    title: ts(id),
    description: t(`hints.${id}`),
    fields: STEP_FIELDS[id] as never,
    render: () =>
      id === "basics" ? (
        <BasicsStep form={form} base={base} slugEdited={slugEdited} onSlugEdited={() => setSlugEdited(true)} />
      ) : id === "media" ? (
        <MediaStep form={form} base={base} />
      ) : id === "itinerary" ? (
        <ItineraryStep form={form} base={base} />
      ) : id === "pricing" ? (
        <PricingStep form={form} base={base} source={editing} />
      ) : id === "departures" ? (
        <DeparturesStep form={form} base={base} source={editing} code={editing?.tour.code ?? 99} />
      ) : id === "content" ? (
        <ContentStep form={form} base={base} />
      ) : id === "seo" ? (
        <SeoStep form={form} source={editing} />
      ) : (
        <ReviewStep form={form} base={base} items={items} onOpen={open} onPreview={preview} previewing={previewing} />
      ),
  }))

  return (
    <>
      {offer ? <DraftOffer savedAt={offer.savedAt} onRestore={() => { form.reset(offer.values as BuilderValues, { keepDefaultValues: true }); setOffer(null); setSlugEdited(true) }} onDiscard={() => { clearDraft(key); setOffer(null) }} /> : null}
      <Wizard
        form={form}
        steps={steps}
        step={step}
        onStep={setStep}
        open={mode === "edit"}
        onSubmit={submit}
        onInvalid={(errors) => {
          const first = STEP_IDS.find((id) => STEP_FIELDS[id].some((field) => (errors as Record<string, unknown>)[field.split(".")[0] as string]))
          if (first) {
            open(first)
            toast.error(t("fixStep", { step: ts(first) }))
          }
        }}
        submitLabel={mode === "edit" ? t("submitEdit") : t(`submit.${values.publish}`)}
        aside={<SidePreview values={values} base={base} items={items} source={editing} onOpen={open} />}
        foot={<SavedLine state={autosave} />}
      />
      <DiffReview
        open={changes !== null}
        onOpenChange={(next) => !next && setChanges(null)}
        changes={changes ?? []}
        saving={saving}
        onConfirm={async () => {
          try {
            setSaving(true)
            await write(form.getValues())
            setChanges(null)
          } catch (error) {
            problem(error)
          } finally {
            setSaving(false)
          }
        }}
      />
    </>
  )
}

/** The edit's diff over a flat shape (P7b's rule): one line per field a person would name, arrays as their readable parts. */
function flatOf(values: BuilderValues) {
  return {
    title: `${values.title.en} / ${values.title.fa}`,
    slug: values.slug,
    summary: `${values.summary.en} / ${values.summary.fa}`,
    destinationIds: values.destinationIds,
    styles: values.styles,
    groupType: values.groupType,
    activityLevel: values.activityLevel,
    accommodation: values.accommodation,
    languages: values.languages,
    startCity: `${values.startCity.en} / ${values.startCity.fa}`,
    endCity: `${values.endCity.en} / ${values.endCity.fa}`,
    maxPerBooking: values.maxPerBooking,
    ageMin: values.ageMin,
    signature: values.signature,
    photos: values.photos.map((photo) => photo.id),
    focal: values.photos.map((photo) => (photo.focal[0] >= 0 ? `${photo.id}@${photo.focal.join(",")}` : "")).filter(Boolean),
    alt: values.photos.map((photo) => `${photo.alt.en}${photo.alt.fa ? ` / ${photo.alt.fa}` : ""}`).filter((text) => text.trim()),
    videoUrl: values.videoUrl,
    days: values.days.map((day) => day.title.en),
    dayText: values.days.map((day) => `${day.html.en.length}:${day.html.fa.length}`),
    stops: values.days.map((day) => day.stops.map((stop) => stop.name.en).join(" → ")),
    meals: values.days.map((day) => day.meals.length),
    nights: values.days.map((day) => day.stayId || "—"),
    base: values.base,
    single: values.single,
    childPct: values.childPct,
    infantPct: values.infantPct,
    discountPct: values.discountPct,
    groups: values.groups.map((rule) => `${rule.min}+ ${rule.pct}%`),
    bands: `${values.bands.low} / ${values.bands.shoulder} / ${values.bands.high}`,
    seasons: values.seasons.map((season) => `${season.from}…${season.to} ${season.pct}%`),
    depositPct: values.depositPct,
    extras: values.extras,
    seasonMonths: values.seasonMonths,
    minGroup: values.minGroup,
    maxGroup: values.maxGroup,
    plan: values.plan.on ? `${values.plan.weekdays.join(",")} ${values.plan.from}…${values.plan.to} /${values.plan.every}` : "",
    inclusions: values.inclusions.map((item) => item.en),
    exclusions: values.exclusions.map((item) => item.en),
    health: values.health.en,
    packing: values.packing.map((item) => item.en),
    customs: values.customs.map((item) => item.en),
    connectivity: values.connectivity.en,
    freeCancellation: values.freeCancellation,
    instantConfirmation: values.instantConfirmation,
    seoTitle: `${values.seoTitle.en} / ${values.seoTitle.fa}`,
    seoDescription: `${values.seoDescription.en} / ${values.seoDescription.fa}`,
    publish: values.publish === "draft" ? "" : values.publish === "schedule" ? `${values.publishDay} ${values.publishTime}` : "publish",
  }
}

function DraftOffer({ savedAt, onRestore, onDiscard }: { savedAt: number; onRestore: () => void; onDiscard: () => void }) {
  const t = useTranslations("adminBuilder.draft")
  const locale = useLocale() as Locale
  const now = useNow()
  return (
    <div className="tb-draft" role="status" data-draft-offer="">
      <p className="min-w-0 flex-1 text-[0.8125rem]">{t("found", { when: now ? formatTimeAgo(locale, new Date(savedAt).toISOString(), now) : t("earlier") })}</p>
      <div className="flex gap-2">
        <Button type="button" size="sm" onClick={onRestore} data-draft-restore="">
          {t("restore")}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onDiscard} data-draft-discard="">
          {t("discard")}
        </Button>
      </div>
    </div>
  )
}

/** The side preview (§10.7): the tour as a card would show it, its price from the next date, and how far it is from publishing. */
function SidePreview({ values, base, items, source, onOpen }: { values: BuilderValues; base: BuilderBase; items: ReturnType<typeof checklist>; source: CatalogTour | null; onOpen: (step: StepId) => void }) {
  const t = useTranslations("adminBuilder.side")
  const tf = useTranslations("adminCatalog.styles")
  const locale = useLocale() as Locale
  const f = useConsoleFormat()
  const cover = values.photos[0]
  const home = base.destinations.find((item) => item.id === values.destinationIds[0])
  const rules = rulesFrom(values)
  const cents = centsOf(values.base)
  const next = source?.departures[0]
  const from = rules && Number.isFinite(cents) ? seatPrice(cents, rules, next?.startDate ?? base.today, next?.band ?? "shoulder") : null
  const done = items.filter((item) => item.ok).length
  const firstMissing = items.find((item) => !item.ok && item.required) ?? items.find((item) => !item.ok)
  return (
    <div className="tb-side" data-side-preview="">
      <div className="tb-side-card">
        {cover ? <KarvanImage id={cover.id} alt="" sizes="19rem" ratio="4 / 3" focal={cover.focal[0] >= 0 ? cover.focal : undefined} /> : <div className="tb-side-blank" aria-hidden="true" />}
        <div className="grid gap-1 p-3">
          <p className="text-xs text-muted-foreground" dir="auto">
            {home ? home.name[locale] : t("noPlace")}
            {/* "·" beside Persian digits reads as a zero (LESSONS P5a.2): `separator` gives the Persian comma. */}
            {values.days.length ? `${separator(locale)}${t("days", { count: values.days.length, shown: formatNumber(locale, values.days.length) })}` : ""}
          </p>
          <p className="font-semibold leading-snug" dir="auto" data-side-title="">
            {values.title[locale] || values.title.en || t("untitled")}
          </p>
          <p className="text-xs text-muted-foreground">{values.styles.map((style) => tf(style as "adventure")).join(locale === "fa" ? "، " : ", ") || t("noStyle")}</p>
          <p className="text-sm" data-side-price={from ?? ""}>
            {from !== null ? t("from", { price: f.money(from) }) : t("noPrice")}
          </p>
        </div>
      </div>
      <div className="tb-side-progress" aria-live="polite">
        <p className="text-[0.8125rem] font-medium">{t("ready", { done: formatNumber(locale, done), count: formatNumber(locale, items.length) })}</p>
        <progress className="tb-meter" value={done} max={items.length} aria-label={t("readyLabel")} />
        {firstMissing ? (
          <button type="button" className="tb-link" onClick={() => onOpen(firstMissing.step)} data-side-next={firstMissing.step}>
            {t("next", { item: t(`short.${firstMissing.id}` as "short.names") })}
          </button>
        ) : null}
      </div>
      {source ? (
        <IntentLink href={hrefFor(routeById("admin.tours.detail"), { params: { id: source.tour.id } }) as never} className="tb-link">
          {t("overview")}
        </IntentLink>
      ) : null}
    </div>
  )
}
