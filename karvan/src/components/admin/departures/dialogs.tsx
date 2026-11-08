"use client"

import { Trash2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { OpsSelect } from "@/components/admin/bookings/actions"
import { useOpsWrite, useStaffId } from "@/components/admin/bookings/shared"
import { useConsoleFormat } from "@/components/admin/dashboard/format"
import { StatusChip } from "@/components/data-table/columns"
import { DateField } from "@/components/site/checkout/date-field"
import { TextField } from "@/components/site/checkout/fields"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { MAX_RECURRENCE_DATES, type RecurrenceRule } from "@/lib/admin/recurrence"
import { useApiQuery } from "@/lib/api/hooks"
import { opsApi } from "@/lib/api/ops"
import { useToday } from "@/lib/clock-react"
import { addMonths, type ISODate } from "@/lib/clock"
import { toLatinDigits } from "@/lib/digits"
import type { Locale } from "@/lib/i18n/locales"
import type { FieldProblem } from "@/lib/site/checkout"
import { cn } from "@/lib/utils"

type Tours = { id: string; title: { en: string; fa: string } }[]

/** A small delay before asking the book for a preview, so typing a date doesn't ask for every key. */
function useSettled<T>(value: T, ms = 250) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms)
    return () => clearTimeout(timer)
  }, [value, ms])
  return settled
}

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0] as const
const parseCount = (text: string) => {
  const plain = toLatinDigits(text.trim())
  return /^\d{1,2}$/.test(plain) ? Number(plain) : null
}

/**
 * Bulk-create (§10.5): a rule ("every Monday, April to October"), and before anything is made, the dates it gives, each with what will happen
 * to it: made, already there, in a blackout, outside the tour's season, or in the past. The preview and the writing run the same `planDepartures`.
 */
export function BulkCreateDialog({ tours, onClose }: { tours: Tours; onClose: () => void }) {
  const t = useTranslations("adminDepartures.create")
  const locale = useLocale() as Locale
  const f = useConsoleFormat()
  const today = useToday()
  const staffId = useStaffId()
  const year = Number(today.slice(0, 4)) + (today.slice(5) > "04-01" ? 1 : 0)
  const [tourId, setTourId] = useState<string | null>(tours[0]?.id ?? null)
  const [weekdays, setWeekdays] = useState<number[]>([1])
  const [from, setFrom] = useState<ISODate | null>(`${year}-04-01`)
  const [to, setTo] = useState<ISODate | null>(`${year}-10-31`)
  const [every, setEvery] = useState<RecurrenceRule["every"]>(1)
  const [capacity, setCapacity] = useState("")
  const [problems, setProblems] = useState<{ capacity?: FieldProblem; range?: FieldProblem }>({})
  const rule = useSettled({ tourId, weekdays, from, to, every })
  const valid = Boolean(rule.tourId && rule.from && rule.to && rule.from <= rule.to && rule.weekdays.length > 0)
  const input = { tourId: rule.tourId as string, rule: { weekdays: rule.weekdays, from: rule.from as ISODate, to: rule.to as ISODate, every: rule.every }, capacity: capacity.trim() ? parseCount(capacity) : null, guideId: null, priceCents: null }
  const plan = useApiQuery(["ops", "planDepartures", JSON.stringify(input)], () => opsApi.planDepartures(input), { enabled: valid, placeholderData: (previous) => previous })
  const create = useOpsWrite(() => opsApi.createDepartures(input, staffId), (result) => {
    toast.success(t("done", { count: result.created.length }), { description: result.skipped.length > 0 ? t("doneSkipped", { count: result.skipped.length }) : undefined })
    onClose()
  })
  const made = plan.data?.filter((item) => item.state === "new").length ?? 0
  const submit = () => {
    const cap = capacity.trim() ? parseCount(capacity) : null
    const next = { capacity: capacity.trim() && (cap === null || cap < 8 || cap > 24) ? { code: "capacity" } : undefined, range: !valid ? { code: "range" } : undefined }
    setProblems(next)
    if (next.capacity || next.range || made === 0) return
    void create.run(undefined)
  }
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-3xl" data-bulk-create="">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("body")}</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="ops-create"
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <div className="grid content-start gap-4">
            <OpsSelect id="create-tour" label={t("tour")} value={tourId} onValue={setTourId} options={tours.map((tour) => ({ value: tour.id, label: tour.title[locale] }))} />
            <fieldset className="grid gap-2">
              <legend className="checkout-label">{t("weekdays")}</legend>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("weekdays")}>
                {WEEKDAYS.map((day) => (
                  <button key={day} type="button" className="ops-day-toggle" aria-pressed={weekdays.includes(day)} onClick={() => setWeekdays((list) => (list.includes(day) ? list.filter((item) => item !== day) : [...list, day]))} data-weekday={day}>
                    {t(`day.${day}`)}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <DateField id="create-from" label={t("from")} value={from} onValue={setFrom} placeholder={t("datePlaceholder")} from={today} to={addMonths(today, 24)} defaultDay={from ?? today} problem={problems.range} errorScope="admin.form.errors" />
              <DateField id="create-to" label={t("to")} value={to} onValue={setTo} placeholder={t("datePlaceholder")} from={today} to={addMonths(today, 24)} defaultDay={to ?? today} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <OpsSelect id="create-every" label={t("every")} value={String(every)} onValue={(value) => setEvery(Number(value) as RecurrenceRule["every"])} options={([1, 2, 3, 4] as const).map((value) => ({ value: String(value), label: t("everyN", { count: value }) }))} />
              <TextField id="create-capacity" label={t("capacity")} value={capacity} onValue={setCapacity} optional={t("optional")} hint={t("capacityHint")} inputMode="numeric" ltr placeholder="16" problem={problems.capacity} errorScope="admin.form.errors" />
            </div>
            <p className="text-xs text-muted-foreground">{t("rule", { max: MAX_RECURRENCE_DATES })}</p>
          </div>
          <section className="ops-preview" aria-label={t("preview")} aria-live="polite" data-recurrence-preview={plan.data ? plan.data.length : ""}>
            <p className="text-sm font-semibold">{plan.data ? t("previewCount", { made, count: plan.data.length }) : t("preview")}</p>
            {!valid ? (
              <p className="text-[0.8125rem] text-muted-foreground">{t("previewEmpty")}</p>
            ) : !plan.data ? (
              <Skeleton className="h-48 w-full" />
            ) : plan.data.length === 0 ? (
              <p className="text-[0.8125rem] text-muted-foreground">{t("noDates")}</p>
            ) : (
              <ol className="ops-preview-list" tabIndex={0} aria-label={t("preview")}>
                {plan.data.map((item) => (
                  <li key={item.date} className={cn("ops-preview-row", item.state !== "new" && "is-skipped")} data-plan-date={item.date} data-plan-state={item.state}>
                    <span className="dt-num min-w-0 flex-1">{f.day(item.date, "weekday")}</span>
                    <StatusChip tone={item.state === "new" ? "success" : item.state === "blackout" ? "destructive" : "neutral"}>{t(`state.${item.state}`)}</StatusChip>
                    {item.blackout ? (
                      <span className="basis-full text-xs text-muted-foreground">
                        <bdi dir="auto">{item.blackout.reason[locale]}</bdi>
                      </span>
                    ) : null}
                  </li>
                ))}
              </ol>
            )}
          </section>
          <DialogFooter className="ops-create-foot">
            <Button type="button" variant="ghost" onClick={onClose}>
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={create.isPending || made === 0} data-bulk-submit="">
              {t("submit", { count: made })}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Seasonal pricing (§10.5): the tour's base price and a season's share, for every upcoming date in a window, each before and after. */
export function SeasonDialog({ tours, onClose }: { tours: Tours; onClose: () => void }) {
  const t = useTranslations("adminDepartures.season")
  const locale = useLocale() as Locale
  const f = useConsoleFormat()
  const today = useToday()
  const staffId = useStaffId()
  const [tourId, setTourId] = useState<string | null>(tours[0]?.id ?? null)
  const [from, setFrom] = useState<ISODate | null>(today)
  const [to, setTo] = useState<ISODate | null>(addMonths(today, 3))
  const [pct, setPct] = useState("12")
  const share = /^[-−]?\d{1,2}$/.test(toLatinDigits(pct.trim())) ? Number(toLatinDigits(pct.trim()).replace("−", "-")) : null
  const settled = useSettled({ tourId, from, to, share })
  const valid = Boolean(settled.tourId && settled.from && settled.to && settled.from <= settled.to && settled.share !== null && settled.share >= -30 && settled.share <= 50)
  const input = { tourId: settled.tourId as string, from: settled.from as ISODate, to: settled.to as ISODate, pct: settled.share ?? 0 }
  const plan = useApiQuery(["ops", "planSeason", JSON.stringify(input)], () => opsApi.planSeason(input), { enabled: valid, placeholderData: (previous) => previous })
  const apply = useOpsWrite(() => opsApi.applySeason(input, staffId), (rows) => {
    toast.success(t("done", { count: rows.filter((row) => row.before !== row.after).length }))
    onClose()
  })
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl" data-season-dialog="">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("body")}</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (valid && (plan.data?.length ?? 0) > 0) void apply.run(undefined)
          }}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <OpsSelect id="season-tour" label={t("tour")} value={tourId} onValue={setTourId} options={tours.map((tour) => ({ value: tour.id, label: tour.title[locale] }))} />
            <TextField id="season-pct" label={t("pct")} hint={t("pctHint")} value={pct} onValue={setPct} inputMode="numeric" ltr placeholder="12" problem={share === null || share < -30 || share > 50 ? { code: "pct" } : undefined} errorScope="admin.form.errors" />
            <DateField id="season-from" label={t("from")} value={from} onValue={setFrom} placeholder={t("datePlaceholder")} from={today} to={addMonths(today, 24)} defaultDay={from ?? today} />
            <DateField id="season-to" label={t("to")} value={to} onValue={setTo} placeholder={t("datePlaceholder")} from={today} to={addMonths(today, 24)} defaultDay={to ?? today} />
          </div>
          <section className="ops-preview" aria-label={t("preview")} aria-live="polite" data-season-preview={plan.data?.length ?? ""}>
            <p className="text-sm font-semibold">{plan.data ? t("previewCount", { count: plan.data.length }) : t("preview")}</p>
            {plan.data && plan.data.length === 0 ? <p className="text-[0.8125rem] text-muted-foreground">{t("none")}</p> : null}
            <ol className="ops-preview-list" tabIndex={0} aria-label={t("preview")}>
              {(plan.data ?? []).map((row) => (
                <li key={row.id} className="ops-preview-row" data-season-row={row.id}>
                  <span className="dt-num min-w-0 flex-1">{f.day(row.startDate, "medium")}</span>
                  <span className="dt-num text-xs text-muted-foreground line-through">{f.money(row.before)}</span>
                  <span className="dt-num text-sm font-semibold">{f.money(row.after)}</span>
                </li>
              ))}
            </ol>
          </section>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={!valid || apply.isPending || (plan.data?.length ?? 0) === 0} data-season-submit="">
              {t("submit", { count: plan.data?.length ?? 0 })}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Blackout dates (§10.5): days no new departure goes on, for every tour or one; bulk-create skips them and says why. */
export function BlackoutsDialog({ tours, onClose }: { tours: Tours; onClose: () => void }) {
  const t = useTranslations("adminDepartures.blackouts")
  const locale = useLocale() as Locale
  const f = useConsoleFormat()
  const today = useToday()
  const staffId = useStaffId()
  const list = useApiQuery(["ops", "blackouts"], () => opsApi.blackouts())
  const [scope, setScope] = useState("all")
  const [from, setFrom] = useState<ISODate | null>(null)
  const [to, setTo] = useState<ISODate | null>(null)
  const [reason, setReason] = useState("")
  const [problem, setProblem] = useState<{ from?: FieldProblem; reason?: FieldProblem }>({})
  const add = useOpsWrite(() => opsApi.addBlackout({ tourId: scope === "all" ? null : scope, from: from as ISODate, to: (to ?? from) as ISODate, reason: { en: reason.trim(), fa: reason.trim() } }, staffId), () => {
    toast.success(t("added"))
    setFrom(null)
    setTo(null)
    setReason("")
  })
  const remove = useOpsWrite((id: string) => opsApi.removeBlackout(id, staffId), () => toast.success(t("removed")))
  const tourName = (id: string | null) => (id ? (tours.find((tour) => tour.id === id)?.title[locale] ?? id) : t("allTours"))
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl" data-blackouts-dialog="">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("body")}</DialogDescription>
        </DialogHeader>
        <ul className="grid gap-2" data-blackout-list={list.data?.length ?? ""}>
          {list.isPending ? <Skeleton className="h-16 w-full" /> : null}
          {list.data?.length === 0 ? <p className="text-[0.8125rem] text-muted-foreground">{t("none")}</p> : null}
          {(list.data ?? []).map((item) => (
            <li key={item.id} className="ops-row" data-blackout={item.id}>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">
                  <bdi dir="auto">{item.reason[locale]}</bdi>
                </span>
                <span className="block text-xs text-muted-foreground">
                  <span className="dt-num">
                    {f.day(item.from, "medium")} – {f.day(item.to, "medium")}
                  </span>
                  {locale === "fa" ? "، " : " · "}
                  <bdi dir="auto">{tourName(item.tourId)}</bdi>
                </span>
              </span>
              <Button type="button" size="icon-sm" variant="ghost" aria-label={t("remove", { reason: item.reason[locale] })} onClick={() => void remove.run(item.id)} data-blackout-remove={item.id}>
                <Trash2 aria-hidden="true" className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
        <form
          noValidate
          className="grid gap-3 border-t pt-4"
          onSubmit={(event) => {
            event.preventDefault()
            const next = { from: from ? undefined : { code: "required" }, reason: reason.trim() ? undefined : { code: "required" } }
            setProblem(next)
            if (!next.from && !next.reason) void add.run(undefined)
          }}
          data-blackout-form=""
        >
          <p className="text-sm font-semibold">{t("add")}</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <OpsSelect id="blackout-scope" label={t("scope")} value={scope} onValue={setScope} options={[{ value: "all", label: t("allTours") }, ...tours.map((tour) => ({ value: tour.id, label: tour.title[locale] }))]} />
            <TextField id="blackout-reason" label={t("reason")} value={reason} onValue={setReason} placeholder={t("reasonPlaceholder")} problem={problem.reason} errorScope="admin.form.errors" />
            <DateField id="blackout-from" label={t("from")} value={from} onValue={setFrom} placeholder={t("datePlaceholder")} from={today} to={addMonths(today, 24)} defaultDay={today} problem={problem.from} errorScope="admin.form.errors" />
            <DateField id="blackout-to" label={t("to")} value={to} onValue={setTo} placeholder={t("toPlaceholder")} from={from ?? today} to={addMonths(today, 24)} defaultDay={from ?? today} optional={t("optional")} />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              {t("close")}
            </Button>
            <Button type="submit" disabled={add.isPending} data-blackout-submit="">
              {t("submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
