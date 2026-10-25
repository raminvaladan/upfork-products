"use client"

import Link from "next/link"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Check, Search, UserX, Warehouse as WarehouseIcon } from "lucide-react"
import { Page, PageHeader, useCrumbs } from "@/components/system/page"
import { FormPage, Field, useDraft, type FormSection, type ReadinessItem } from "@/components/system/form-page"
import { StatusBadge } from "@/components/system/status-badge"
import { EmptyState, InlineAlert } from "@/components/system/states"
import { UserAvatar } from "@/components/shell/user-menu"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan, useSettings } from "@/lib/settings"
import { DOC_LABEL } from "@/lib/data/selectors/ops"
import { docStatus, HOS } from "@/lib/domain/thresholds"
import { WAREHOUSE_SITES, type WarehouseCode } from "@/lib/data/network"
import { LANGUAGES } from "@/lib/data/seed/catalog"
import { hashString } from "@/lib/data/seed/rng"
import { nextDriverId, saveDriver } from "@/lib/api-fleet"
import { canonical } from "@/lib/domain/ids"
import { DAY, HOUR, atLocal, dayStart } from "@/lib/data/time"
import type { ComplianceDocument, DocKind, Driver } from "@/lib/domain/types"
import type { DriverStatus } from "@/lib/domain/status"
import { cn } from "@/lib/utils"
import { DateField, expiryText } from "@/features/fleet/shared"

const CLASSES = ["Class D", "CDL Class B", "CDL Class A", "Class D + e-bike cert."]
const WEEK = [1, 2, 3, 4, 5, 6, 0]
const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const TIMES = Array.from({ length: 37 }, (_, i) => 4 * 60 + i * 30)
const LEAVE_REASONS = ["Vacation (approved)", "Family leave", "Sick leave", "Training", "Personal leave"]
const DOC_YEARS: Partial<Record<DocKind, number>> = { license: 4, medical: 2, hazmat: 2 }

interface DocDraft {
  number: string
  issuedAt: number | null
  expiresAt: number | null
}

interface Draft {
  name: string
  phone: string
  email: string
  languages: string[]
  licenseClass: string
  hazmat: boolean
  docs: Partial<Record<DocKind, DocDraft>>
  home: WarehouseCode
  shiftStart: number
  shiftEnd: number
  days: number[]
  leave: boolean
  leaveFrom: number | null
  leaveTo: number | null
  leaveReason: string
}

const needsMedical = (cls: string) => cls.startsWith("CDL")

export function DriverForm({ id: raw }: { id?: string }) {
  return <DriverFormInner key={raw ?? "new"} id={raw} />
}

function DriverFormInner({ id: raw }: { id?: string }) {
  const id = raw ? canonical(raw) : undefined
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const router = useRouter()
  const tz = useSettings((s) => s.timeZone)
  const canWrite = useCan("Drivers", id ? "write" : "create")
  const existing = id ? db.drivers.find((d) => d.id === id) : undefined
  useCrumbs(id ? [{ label: "Drivers", href: "/drivers" }, { label: id, href: `/drivers/${id}`, copy: id }, { label: "Edit" }] : [{ label: "Drivers", href: "/drivers" }, { label: "Add driver" }])

  const defaultDoc = (kind: DocKind): DocDraft => {
    const today = dayStart(now, tz)
    return { number: "", issuedAt: atLocal(today, 9 * 60, tz), expiresAt: atLocal(dayStart(today + (DOC_YEARS[kind] ?? 1) * 365 * DAY + 12 * HOUR, tz), 17 * 60, tz) }
  }

  const [initial] = useState<Draft>(() => {
    if (existing)
      return {
        name: existing.name,
        phone: existing.phone,
        email: existing.email,
        languages: existing.languages,
        licenseClass: existing.licenseClass,
        hazmat: existing.docs.some((d) => d.kind === "hazmat"),
        docs: Object.fromEntries(existing.docs.map((d) => [d.kind, { number: d.number, issuedAt: d.issuedAt, expiresAt: d.expiresAt }])),
        home: existing.home,
        shiftStart: existing.shift.start,
        shiftEnd: existing.shift.end,
        days: existing.shift.days,
        leave: !!existing.leave && existing.leave.to > now,
        leaveFrom: existing.leave?.from ?? null,
        leaveTo: existing.leave?.to ?? null,
        leaveReason: existing.leave?.reason ?? LEAVE_REASONS[0],
      }
    return {
      name: "",
      phone: "",
      email: "",
      languages: ["English"],
      licenseClass: "CDL Class B",
      hazmat: false,
      docs: { license: defaultDoc("license"), medical: defaultDoc("medical") },
      home: "WH-NY-B",
      shiftStart: 7 * 60,
      shiftEnd: 15 * 60 + 30,
      days: [1, 2, 3, 4, 5],
      leave: false,
      leaveFrom: null,
      leaveTo: null,
      leaveReason: LEAVE_REASONS[0],
    }
  })

  const [draft, setDraft] = useState<Draft>(initial)
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial)
  const { savedAt, load, clear } = useDraft<Draft>(`driver:${id ?? "new"}`, draft, dirty)
  const [restorable, setRestorable] = useState<Draft | null>(() => {
    const saved = load()
    return saved && JSON.stringify(saved) !== JSON.stringify(initial) ? saved : null
  })

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }))
  const setDoc = (kind: DocKind, patch: Partial<DocDraft>) => setDraft((d) => ({ ...d, docs: { ...d.docs, [kind]: { ...(d.docs[kind] ?? defaultDoc(kind)), ...patch } } }))

  const kinds: DocKind[] = ["license", ...(needsMedical(draft.licenseClass) ? (["medical"] as DocKind[]) : []), ...(draft.hazmat ? (["hazmat"] as DocKind[]) : [])]
  const name = draft.name.trim().replace(/\s+/g, " ")
  const email = draft.email.trim().toLowerCase()
  const phoneDigits = draft.phone.replace(/\D/g, "")
  const emailTaken = db.drivers.some((d) => d.email.toLowerCase() === email && d.id !== id)
  const shiftLen = draft.shiftEnd - draft.shiftStart

  const errors: Record<string, string | undefined> = {
    name: name.split(" ").length < 2 || name.length < 4 ? "Enter first and last name." : undefined,
    phone: phoneDigits.length < 10 || phoneDigits.length > 11 ? "Enter a 10-digit phone number." : undefined,
    email: !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? "Enter a valid email address." : emailTaken ? "Another driver already uses this email." : undefined,
    languages: draft.languages.length === 0 ? "Pick at least one language." : undefined,
    shift: shiftLen <= 0 ? "The shift must end after it starts." : shiftLen > 14 * 60 ? `Duty windows can't exceed 14 h (driving is capped at ${HOS.dayHours} h).` : shiftLen < 4 * 60 ? "Shifts are at least 4 h." : undefined,
    days: draft.days.length === 0 ? "Pick at least one working day." : draft.days.length > 6 ? "Drivers need at least one day off a week." : undefined,
    leave: !draft.leave ? undefined : !draft.leaveFrom || !draft.leaveTo ? "Pick the first and last day of leave." : draft.leaveTo <= draft.leaveFrom ? "Leave must end after it starts." : undefined,
  }
  for (const k of kinds) {
    const d = draft.docs[k]
    errors[`doc-${k}`] = !d || d.number.trim().length < 4 ? `Enter the ${DOC_LABEL[k].toLowerCase()} number.` : !d.expiresAt ? `Pick the ${DOC_LABEL[k].toLowerCase()} expiry.` : undefined
  }
  const SECTION_OF: Record<string, string> = { name: "identity", phone: "identity", email: "identity", languages: "identity", shift: "shift", days: "shift", leave: "leave" }
  const errorList = Object.entries(errors)
    .filter(([, v]) => v)
    .map(([k, message]) => ({ section: k.startsWith("doc-") ? "licence" : SECTION_OF[k] ?? "identity", message: message! }))
  const err = (k: string) => (tried ? errors[k] : undefined)

  const docStates = kinds.map((k) => ({ kind: k, status: draft.docs[k]?.expiresAt ? docStatus(draft.docs[k]!.expiresAt!, now) : null }))
  const docsComplete = kinds.every((k) => !errors[`doc-${k}`])
  const anyExpired = docStates.some((d) => d.status === "expired")
  const identityOk = !errors.name && !errors.phone && !errors.email && !errors.languages
  const shiftOk = !errors.shift && !errors.days
  const leaveNow = draft.leave && draft.leaveFrom !== null && draft.leaveTo !== null && draft.leaveFrom <= now && draft.leaveTo > now
  const previewStatus: DriverStatus = anyExpired ? "blocked" : leaveNow ? "on_leave" : "on_duty"
  const previewId = id ?? nextDriverId()

  const readiness: ReadinessItem[] = [
    { ok: identityOk, label: "Identity complete", hint: "Name, phone, email and languages." },
    { ok: !errors["doc-license"], label: "Licence on file", hint: draft.licenseClass },
    ...(needsMedical(draft.licenseClass) ? [{ ok: !errors["doc-medical"], label: "Medical card on file", hint: "Required for commercial licences." }] : []),
    { ok: shiftOk, label: "Shift pattern set", hint: shiftOk ? `${f.duration(shiftLen)} · ${draft.days.length} days a week` : "Start, end and working days." },
    { ok: docsComplete && !anyExpired && !leaveNow, label: "Ready for dispatch", hint: anyExpired ? "An expired document will block them." : leaveNow ? "On leave today." : "Dispatchable in their next shift." },
  ]

  const submit = async () => {
    if (!canWrite) {
      toast.error("Your role can't save drivers", { description: "Ask an admin or operations manager for access." })
      return
    }
    setTried(true)
    if (errorList.length) {
      document.getElementById("main")?.scrollTo({ top: 0, behavior: "smooth" })
      return
    }
    const docs: ComplianceDocument[] = kinds.map((k) => {
      const d = draft.docs[k]!
      const prev = existing?.docs.find((x) => x.kind === k)
      const number = d.number.trim().toUpperCase()
      return prev && prev.number === number && prev.expiresAt === d.expiresAt ? prev : { id: `${previewId}-${k.slice(0, 3).toUpperCase()}-${Date.now().toString(36).slice(-4).toUpperCase()}`, kind: k, number, issuedAt: d.issuedAt ?? now, expiresAt: d.expiresAt! }
    })
    const driver: Omit<Driver, "id"> & { id?: string } = {
      id,
      name,
      phone: draft.phone.trim(),
      email,
      home: draft.home,
      licenseClass: draft.licenseClass,
      hiredAt: existing?.hiredAt ?? now,
      shift: { start: draft.shiftStart, end: draft.shiftEnd, days: draft.days.slice().sort() },
      leave: draft.leave && draft.leaveFrom && draft.leaveTo ? { from: draft.leaveFrom, to: draft.leaveTo, reason: draft.leaveReason } : null,
      docs,
      rating: existing?.rating ?? 0,
      hue: existing?.hue ?? hashString(name) % 360,
      languages: draft.languages,
    }
    setBusy(true)
    try {
      const saved = await saveDriver(driver)
      clear()
      router.push(`/drivers/${saved}`)
    } catch {
      setBusy(false)
    }
  }

  if (id && !existing)
    return (
      <Page>
        <EmptyState
          icon={UserX}
          title={`Driver ${id} doesn't exist`}
          description="They may have been added in another browser, or the link has a typo."
          action={
            <Button asChild>
              <Link href={`/drivers?drivers_q=${encodeURIComponent(raw ?? "")}`}>
                <Search /> Search drivers
              </Link>
            </Button>
          }
        />
      </Page>
    )

  const sections: FormSection[] = [
    {
      id: "identity",
      title: "Identity",
      description: "How dispatch and customers reach them.",
      complete: identityOk,
      children: (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="d-name" label="Full name" required error={err("name")} className="sm:col-span-2">
              <Input id="d-name" value={draft.name} onChange={(e) => set("name", e.target.value)} autoComplete="off" aria-invalid={!!err("name")} />
            </Field>
            <Field id="d-phone" label="Mobile" required error={err("phone")} description="Used for calls and the driver app sign-in.">
              <Input id="d-phone" type="tel" inputMode="tel" value={draft.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+1 (000) 000-0000" className="num" aria-invalid={!!err("phone")} autoComplete="off" />
            </Field>
            <Field id="d-email" label="Work email" required error={err("email")}>
              <Input id="d-email" type="email" value={draft.email} onChange={(e) => set("email", e.target.value)} placeholder="name@wayline.example" aria-invalid={!!err("email")} autoComplete="off" />
            </Field>
          </div>
          <fieldset>
            <legend className="mb-1.5 text-[13px] font-medium">Languages</legend>
            <div className="flex flex-wrap gap-1.5">
              {LANGUAGES.map((l) => {
                const on = draft.languages.includes(l)
                return (
                  <button key={l} type="button" aria-pressed={on} onClick={() => set("languages", on ? draft.languages.filter((x) => x !== l) : [...draft.languages, l])} className={cn("flex h-9 items-center gap-1.5 rounded-full border px-3 text-[12.5px] transition-colors hover:bg-accent", on && "border-signal-ink bg-signal text-on-signal hover:bg-signal")}>
                    {on && <Check className="size-3.5" />}
                    {l}
                  </button>
                )
              })}
            </div>
            {err("languages") && <p className="mt-1.5 text-[12px] font-medium text-critical-fg">{err("languages")}</p>}
          </fieldset>
        </>
      ),
    },
    {
      id: "licence",
      title: "Licence & documents",
      description: "An expired licence or medical card blocks dispatch automatically.",
      complete: docsComplete && !anyExpired,
      children: (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="d-class" label="Licence class" required description={needsMedical(draft.licenseClass) ? "Commercial licence: a DOT medical card is required." : "Vans and cargo bikes only."}>
              <Select value={draft.licenseClass} onValueChange={(v) => setDraft((d) => ({ ...d, licenseClass: v, docs: needsMedical(v) && !d.docs.medical ? { ...d.docs, medical: defaultDoc("medical") } : d.docs }))}>
                <SelectTrigger id="d-class" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CLASSES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <div className="flex items-center justify-between gap-3 rounded-[12px] border px-3.5 py-2.5 sm:mt-6">
              <label htmlFor="d-hazmat" className="text-[13px]">
                <span className="font-medium">Hazmat endorsement</span>
                <span className="block text-[12px] text-muted-foreground">For reefer and chemical loads</span>
              </label>
              <Switch id="d-hazmat" checked={draft.hazmat} onCheckedChange={(c) => setDraft((d) => ({ ...d, hazmat: c, docs: c && !d.docs.hazmat ? { ...d.docs, hazmat: defaultDoc("hazmat") } : d.docs }))} />
            </div>
          </div>
          <ul className="space-y-3">
            {kinds.map((k) => {
              const d = draft.docs[k] ?? defaultDoc(k)
              const st = d.expiresAt ? docStatus(d.expiresAt, now) : null
              return (
                <li key={k} className={cn("rounded-[12px] border p-3.5", st === "expired" && "border-critical-line/35 bg-critical-bg", st === "expiring" && "border-warning-line/35")}>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[13.5px] font-semibold">{DOC_LABEL[k]}</p>
                    {st && <StatusBadge vocab="doc" status={st} label={st === "valid" ? "Valid" : expiryText(f, d.expiresAt!, now)} />}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field id={`ddoc-${k}-no`} label="Number" required error={err(`doc-${k}`)}>
                      <Input id={`ddoc-${k}-no`} value={d.number} onChange={(e) => setDoc(k, { number: e.target.value.toUpperCase() })} placeholder={`${k.slice(0, 3).toUpperCase()}-000000`} className="num uppercase" aria-invalid={!!err(`doc-${k}`)} autoComplete="off" />
                    </Field>
                    <Field id={`ddoc-${k}-iss`} label="Issued">
                      <DateField id={`ddoc-${k}-iss`} value={d.issuedAt} onChange={(ms) => setDoc(k, { issuedAt: ms })} minutes={9 * 60} max={now} />
                    </Field>
                    <Field id={`ddoc-${k}-exp`} label="Expires" required>
                      <DateField id={`ddoc-${k}-exp`} value={d.expiresAt} onChange={(ms) => setDoc(k, { expiresAt: ms })} />
                    </Field>
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      ),
    },
    {
      id: "shift",
      title: "Home & shift",
      description: "Where they start and when they're available for dispatch.",
      complete: shiftOk,
      children: (
        <>
          <fieldset>
            <legend className="mb-1.5 text-[13px] font-medium">Home warehouse</legend>
            <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Home warehouse">
              {WAREHOUSE_SITES.map((w) => (
                <button
                  key={w.code}
                  type="button"
                  role="radio"
                  aria-checked={draft.home === w.code}
                  onClick={() => set("home", w.code)}
                  className={cn("flex min-h-[52px] items-center gap-3 rounded-[12px] border px-3 py-2.5 text-start transition-colors hover:bg-accent", draft.home === w.code && "border-signal-ink bg-[color-mix(in_oklch,var(--signal)_12%,var(--surface))] hover:bg-[color-mix(in_oklch,var(--signal)_16%,var(--surface))]")}
                >
                  <WarehouseIcon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0">
                    <span className="block text-[13px] font-medium">{w.name}</span>
                    <span className="num block truncate text-[12px] text-muted-foreground">
                      {w.code} · {w.city}, {w.state}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="d-start" label="Shift starts" required>
              <TimeSelect id="d-start" value={draft.shiftStart} onChange={(v) => set("shiftStart", v)} />
            </Field>
            <Field id="d-end" label="Shift ends" required error={err("shift")}>
              <TimeSelect id="d-end" value={draft.shiftEnd} onChange={(v) => set("shiftEnd", v)} />
            </Field>
            <div className="space-y-1.5">
              <p className="text-[13px] font-medium">Length</p>
              <p className={cn("num flex h-9 items-center rounded-[10px] bg-surface-sunken px-3 text-[13px]", shiftLen > 11 * 60 && shiftLen <= 14 * 60 && "text-warning-fg")}>{shiftLen > 0 ? f.duration(shiftLen) : "—"}</p>
            </div>
          </div>
          {shiftLen > HOS.dayHours * 60 && shiftLen <= 14 * 60 && <p className="text-[12px] text-warning-fg">Longer than {HOS.dayHours} h: plan breaks so driving stays within the daily limit.</p>}
          <fieldset>
            <legend className="mb-1.5 text-[13px] font-medium">Working days</legend>
            <div className="grid grid-cols-7 gap-1.5">
              {WEEK.map((wd) => {
                const on = draft.days.includes(wd)
                return (
                  <button key={wd} type="button" aria-pressed={on} onClick={() => set("days", on ? draft.days.filter((x) => x !== wd) : [...draft.days, wd])} className={cn("h-10 rounded-[10px] border text-[12.5px] font-medium transition-colors hover:bg-accent", on && "border-signal-ink bg-signal text-on-signal hover:bg-signal")}>
                    {WEEKDAY[wd]}
                  </button>
                )
              })}
            </div>
            {err("days") && <p className="mt-1.5 text-[12px] font-medium text-critical-fg">{err("days")}</p>}
          </fieldset>
        </>
      ),
    },
    {
      id: "leave",
      title: "Leave",
      description: "Drivers on leave are hidden from dispatch for those days.",
      complete: !errors.leave,
      children: (
        <>
          <div className="flex items-start justify-between gap-3 rounded-[12px] border p-3.5">
            <label htmlFor="d-leave">
              <span className="block text-[13px] font-medium">Leave booked</span>
              <span className="block text-[12px] text-muted-foreground">Shows on the roster and blocks assignment on those days.</span>
            </label>
            <Switch id="d-leave" checked={draft.leave} onCheckedChange={(c) => setDraft((d) => ({ ...d, leave: c, leaveFrom: c && !d.leaveFrom ? atLocal(dayStart(now + 7 * DAY, tz), 0, tz) : d.leaveFrom, leaveTo: c && !d.leaveTo ? atLocal(dayStart(now + 12 * DAY, tz), 0, tz) : d.leaveTo }))} />
          </div>
          {draft.leave && (
            <div className="grid gap-4 sm:grid-cols-3">
              <Field id="d-lfrom" label="First day" required>
                <DateField id="d-lfrom" value={draft.leaveFrom} onChange={(ms) => set("leaveFrom", dayStart(ms, tz))} minutes={0} />
              </Field>
              <Field id="d-lto" label="Back on" required error={err("leave")}>
                <DateField id="d-lto" value={draft.leaveTo} onChange={(ms) => set("leaveTo", dayStart(ms, tz))} minutes={0} invalid={!!err("leave")} />
              </Field>
              <Field id="d-lreason" label="Reason">
                <Select value={draft.leaveReason} onValueChange={(v) => set("leaveReason", v)}>
                  <SelectTrigger id="d-lreason" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LEAVE_REASONS.map((r) => (
                      <SelectItem key={r} value={r}>
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
          )}
        </>
      ),
    },
  ]

  return (
    <Page>
      <PageHeader id={id} title={existing ? `Edit ${existing.name}` : "Add driver"} description={existing ? "Changes apply to the roster, planner and dispatch board at once." : "Add a driver so the planner can dispatch them in their shift."} />
      {!canWrite && <InlineAlert tone="warning" title="Read only">Your role can view drivers but can&apos;t save changes.</InlineAlert>}
      {restorable && (
        <InlineAlert
          tone="info"
          title="You have an unsaved draft"
          action={
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => (clear(), setRestorable(null))}>
                Discard
              </Button>
              <Button size="sm" onClick={() => (setDraft(restorable), setRestorable(null))}>
                Restore
              </Button>
            </div>
          }
        >
          Pick up where you left off in this browser.
        </InlineAlert>
      )}
      <FormPage
        sections={sections}
        errors={tried ? errorList : []}
        readiness={readiness}
        submitLabel={busy ? "Saving…" : existing ? "Save changes" : "Add driver"}
        submitting={busy}
        onSubmit={submit}
        draftSavedAt={dirty ? savedAt : null}
        secondary={
          <Button variant="ghost" className="w-full" asChild>
            <Link href={existing ? `/drivers/${existing.id}` : "/drivers"}>Cancel</Link>
          </Button>
        }
        summary={
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <UserAvatar name={name || "New driver"} hue={existing?.hue ?? hashString(name || "x") % 360} size={44} />
              <div className="min-w-0">
                <p className="truncate font-semibold">{name || "New driver"}</p>
                <p className="num text-[12.5px] text-muted-foreground">{previewId}</p>
              </div>
            </div>
            <StatusBadge vocab="driver" status={previewStatus} label={previewStatus === "on_duty" ? "Available" : undefined} />
            <dl className="divide-y divide-dashed text-[13px]">
              {[
                ["Licence", draft.licenseClass],
                ["Home", WAREHOUSE_SITES.find((w) => w.code === draft.home)?.name ?? "—"],
                ["Shift", shiftOk ? f.window(atLocal(dayStart(now, tz), draft.shiftStart, tz), atLocal(dayStart(now, tz), draft.shiftEnd, tz)) : "—"],
                ["Days", draft.days.length ? WEEK.filter((d) => draft.days.includes(d)).map((d) => WEEKDAY[d]).join(" ") : "—"],
                ["Languages", draft.languages.join(", ") || "—"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 py-1.5">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="text-end">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap gap-1.5">{docStates.map((d) => (d.status ? <StatusBadge key={d.kind} vocab="doc" status={d.status} label={DOC_LABEL[d.kind]} /> : null))}</div>
            {!id && <p className="text-[12px] text-faint-foreground">The ID is assigned when you save.</p>}
          </div>
        }
      />
    </Page>
  )
}

function TimeSelect({ id, value, onChange }: { id: string; value: number; onChange: (v: number) => void }) {
  const f = useFormat()
  const db = useDb()
  const base = dayStart(db.anchor, db.tz)
  return (
    <Select value={String(value)} onValueChange={(v) => onChange(Number(v))}>
      <SelectTrigger id={id} className="num w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-72">
        {TIMES.map((m) => (
          <SelectItem key={m} value={String(m)} className="num">
            {f.time(atLocal(base, m, db.tz))}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
