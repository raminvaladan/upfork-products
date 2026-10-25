"use client"

import { useMemo, useRef, useState } from "react"
import { ImageUp, Palette, Pause, Play, RotateCcw, SlidersHorizontal, Trash2, Upload } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Card } from "@/components/system/page"
import { LogoMark } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useSettings, DEFAULT_SETTINGS, type DateStyle, type OrgSettings } from "@/lib/settings"
import { makeFormatter, useFormat } from "@/lib/format"
import { useClock, useData, useDb, useNow, type Speed } from "@/lib/data/store"
import { useUi } from "@/lib/ui-store"
import { useShell } from "@/lib/shell-store"
import { PRESETS } from "@/lib/theme"
import { nextId } from "@/lib/api"
import { logSettingChange } from "@/lib/api-network"
import { atLocal, dayStart, zoneOffset } from "@/lib/data/time"
import type { Numbering } from "@/lib/domain/ids"
import type { ServiceLevel } from "@/lib/domain/types"
import { Gated, SettingRow, Segmented, useSettingsAccess, useSettingsCrumbs } from "./shared"

const TIME_ZONES: Array<{ id: string; label: string }> = [
  { id: "America/New_York", label: "Eastern — New York" },
  { id: "America/Chicago", label: "Central — Chicago" },
  { id: "America/Denver", label: "Mountain — Denver" },
  { id: "America/Los_Angeles", label: "Pacific — Los Angeles" },
  { id: "Europe/London", label: "London" },
  { id: "Europe/Berlin", label: "Central Europe — Berlin" },
  { id: "UTC", label: "Coordinated Universal Time" },
]
const LOCALES: Array<{ id: OrgSettings["locale"]; label: string }> = [
  { id: "en-US", label: "English (United States)" },
  { id: "en-GB", label: "English (United Kingdom)" },
]
const CURRENCIES: Array<{ id: OrgSettings["currency"]; label: string }> = [
  { id: "USD", label: "US dollar" },
  { id: "EUR", label: "Euro" },
  { id: "GBP", label: "Pound sterling" },
  { id: "CAD", label: "Canadian dollar" },
]
const DATE_STYLES: DateStyle[] = ["MMM d, yyyy", "d MMM yyyy", "MM/dd/yyyy", "dd/MM/yyyy", "yyyy-MM-dd"]
const SERVICE: Record<ServiceLevel, string> = { same_day: "Same-day", next_day: "Next-day", standard: "Standard", scheduled: "Scheduled" }
const NUMBERING: Array<{ key: keyof Numbering; label: string; yearly: boolean }> = [
  { key: "order", label: "Orders", yearly: false },
  { key: "shipment", label: "Shipments", yearly: false },
  { key: "route", label: "Routes", yearly: true },
  { key: "po", label: "Purchase orders", yearly: true },
  { key: "transfer", label: "Transfers", yearly: true },
  { key: "adjustment", label: "Adjustments", yearly: true },
]
const LOGO_MAX = 256 * 1024

const utcLabel = (ms: number) => {
  const m = Math.round(ms / 60_000)
  const sign = m < 0 ? "−" : "+"
  const a = Math.abs(m)
  return `UTC${sign}${String(Math.floor(a / 60)).padStart(2, "0")}:${String(a % 60).padStart(2, "0")}`
}

export function GeneralSettings() {
  useSettingsCrumbs("general")
  return (
    <div className="grid gap-[var(--gutter)] xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex min-w-0 flex-col gap-[var(--gutter)]">
        <div className="xl:hidden">
          <LivePreview />
        </div>
        <CompanyCard />
        <RegionalCard />
        <NumberingCard />
        <RulesCard />
        <BrandingCard />
        <DemoDataCard />
        <ResetSettingsCard />
      </div>
      <aside className="hidden xl:block">
        <div className="sticky top-4">
          <LivePreview />
        </div>
      </aside>
    </div>
  )
}

/** A text setting that edits live and writes one activity row when the field loses focus. */
function TextSetting({ id, field, label, value, onChange, type = "text", disabled, className }: { id: string; field: string; label?: string; value: string; onChange: (v: string) => void; type?: string; disabled?: boolean; className?: string }) {
  const before = useRef(value)
  return (
    <Input
      id={id}
      type={type}
      value={value}
      disabled={disabled}
      aria-label={label}
      onFocus={() => (before.current = value)}
      onChange={(e) => onChange(e.target.value)}
      onBlur={() => logSettingChange(field, before.current, value)}
      className={cn("h-9 w-full sm:w-72 max-sm:h-11", className)}
    />
  )
}

function CompanyCard() {
  const s = useSettings()
  const { canWrite } = useSettingsAccess()
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.supportEmail)
  return (
    <Card title="Company" description="How your workspace introduces itself on tracking pages, labels and emails.">
      <fieldset disabled={!canWrite} className="divide-y divide-dashed">
        <SettingRow label="Company name" description="Shown in the header, on tracking pages and in notifications." htmlFor="company">
          <TextSetting id="company" field="Company name" value={s.companyName} onChange={(v) => s.set({ companyName: v })} disabled={!canWrite} />
        </SettingRow>
        <SettingRow label="Legal name" description="Printed on invoices and PDF documents." htmlFor="legal">
          <TextSetting id="legal" field="Legal name" value={s.legalName} onChange={(v) => s.set({ legalName: v })} disabled={!canWrite} />
        </SettingRow>
        <SettingRow label="Support email" description={emailOk ? "Customers reply here from delivery notifications." : "Enter a valid email address, like support@company.com."} htmlFor="support">
          <TextSetting id="support" field="Support email" type="email" value={s.supportEmail} onChange={(v) => s.set({ supportEmail: v })} disabled={!canWrite} className={cn(!emailOk && "border-critical-line")} />
        </SettingRow>
      </fieldset>
    </Card>
  )
}

function ThemedSelect<T extends string>({ id, value, options, onChange, disabled, label, width = "sm:w-72" }: { id?: string; value: T; options: Array<{ value: T; label: React.ReactNode }>; onChange: (v: T) => void; disabled?: boolean; label: string; width?: string }) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as T)} disabled={disabled}>
      <SelectTrigger id={id} aria-label={label} className={cn("w-full max-sm:h-11", width)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function RegionalCard() {
  const s = useSettings()
  const now = useNow(60_000)
  const { canWrite } = useSettingsAccess()
  const change = <K extends keyof OrgSettings>(key: K, field: string, value: OrgSettings[K], show: (v: OrgSettings[K]) => string = String) => {
    if (s[key] === value) return
    logSettingChange(field, show(s[key]), show(value))
    s.set({ [key]: value } as Partial<OrgSettings>)
  }
  const sample = (ds: DateStyle) => makeFormatter({ ...s, dateStyle: ds }).date(now)
  return (
    <Card title="Regional formats and units" description="Applied to every date, time, amount, distance and weight in the app as soon as you change them.">
      <fieldset disabled={!canWrite} className="divide-y divide-dashed">
        <SettingRow label="Time zone" description="Times on screen use this zone. Routes still run on the network's local day." htmlFor="tz">
          <ThemedSelect
            id="tz"
            label="Time zone"
            value={s.timeZone}
            disabled={!canWrite}
            onChange={(v) => change("timeZone", "Time zone", v)}
            options={TIME_ZONES.map((z) => ({
              value: z.id,
              label: (
                <span className="flex w-full items-center justify-between gap-3">
                  {z.label} <span className="num text-[12px] text-muted-foreground">{utcLabel(zoneOffset(now, z.id))}</span>
                </span>
              ),
            }))}
          />
        </SettingRow>
        <SettingRow label="Language and region" description="Number grouping, decimal marks and month names." htmlFor="locale">
          <ThemedSelect id="locale" label="Language and region" value={s.locale} disabled={!canWrite} onChange={(v) => change("locale", "Locale", v)} options={LOCALES.map((l) => ({ value: l.id, label: l.label }))} />
        </SettingRow>
        <SettingRow label="Currency" description="Order totals, revenue, inventory value and invoices." htmlFor="currency">
          <ThemedSelect
            id="currency"
            label="Currency"
            value={s.currency}
            disabled={!canWrite}
            onChange={(v) => change("currency", "Currency", v)}
            options={CURRENCIES.map((c) => ({ value: c.id, label: <span className="flex items-center gap-2"><span className="num w-9 text-muted-foreground">{c.id}</span> {c.label}</span> }))}
          />
        </SettingRow>
        <SettingRow label="Date format" htmlFor="datestyle">
          <ThemedSelect id="datestyle" label="Date format" value={s.dateStyle} disabled={!canWrite} onChange={(v) => change("dateStyle", "Date format", v, (x) => sample(x as DateStyle))} options={DATE_STYLES.map((d) => ({ value: d, label: <span className="num">{sample(d)}</span> }))} />
        </SettingRow>
        <SettingRow label="Clock">
          <Segmented label="Clock" value={s.hour12 ? "12" : "24"} disabled={!canWrite} onChange={(v) => change("hour12", "Clock", v === "12", (x) => (x ? "12-hour" : "24-hour"))} options={[{ value: "12", label: "12-hour" }, { value: "24", label: "24-hour" }]} />
        </SettingRow>
        <SettingRow label="Distance" description="Route lengths, mileage and odometers.">
          <Segmented label="Distance unit" value={s.distanceUnit} disabled={!canWrite} onChange={(v) => change("distanceUnit", "Distance unit", v)} options={[{ value: "mi", label: "Miles" }, { value: "km", label: "Kilometres" }]} />
        </SettingRow>
        <SettingRow label="Weight" description="Package weights and vehicle capacity.">
          <Segmented label="Weight unit" value={s.weightUnit} disabled={!canWrite} onChange={(v) => change("weightUnit", "Weight unit", v)} options={[{ value: "lb", label: "Pounds" }, { value: "kg", label: "Kilograms" }]} />
        </SettingRow>
        <SettingRow label="Dimensions" description="Package and pallet dimensions on labels.">
          <Segmented label="Dimension unit" value={s.dimensionUnit} disabled={!canWrite} onChange={(v) => change("dimensionUnit", "Dimension unit", v)} options={[{ value: "in", label: "Inches" }, { value: "cm", label: "Centimetres" }]} />
        </SettingRow>
      </fieldset>
    </Card>
  )
}

function NumberingCard() {
  const s = useSettings()
  const db = useDb()
  const now = useNow(60_000)
  const { canWrite } = useSettingsAccess()
  const [draft, setDraft] = useState<Numbering>(s.numbering)
  const before = useRef<Numbering>(s.numbering)
  const year = new Date(now).getFullYear()
  const existing: Record<keyof Numbering, string[]> = useMemo(
    () => ({ order: db.orders.map((x) => x.id), shipment: db.shipments.map((x) => x.id), route: db.routes.map((x) => x.id), po: db.pos.map((x) => x.id), transfer: db.transfers.map((x) => x.id), adjustment: db.adjustments.map((x) => x.id) }),
    [db],
  )
  const valid = (p: string) => /^[A-Z]{2,5}$/.test(p)
  return (
    <Card title="Numbering" description="Prefixes for records created from now on. Existing IDs never change, so links and printed labels keep working.">
      <fieldset disabled={!canWrite} className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        {NUMBERING.map((n) => {
          const value = draft[n.key]
          const ok = valid(value)
          const prefix = `${ok ? value : s.numbering[n.key]}-${n.yearly ? `${year}-` : ""}`
          const example = nextId(prefix, existing[n.key], 90001)
          return (
            <div key={n.key} className="space-y-1.5">
              <label htmlFor={`num-${n.key}`} className="text-[13px] font-medium">
                {n.label}
              </label>
              <div className="flex items-center gap-2">
                <Input
                  id={`num-${n.key}`}
                  value={value}
                  maxLength={5}
                  aria-invalid={!ok || undefined}
                  aria-describedby={`num-${n.key}-hint`}
                  onFocus={() => (before.current = s.numbering)}
                  onChange={(e) => {
                    const v = e.target.value.toUpperCase().replace(/[^A-Z]/g, "")
                    setDraft((d) => ({ ...d, [n.key]: v }))
                    if (valid(v)) s.set({ numbering: { ...s.numbering, [n.key]: v } })
                  }}
                  onBlur={() => {
                    if (!ok) setDraft((d) => ({ ...d, [n.key]: s.numbering[n.key] }))
                    else logSettingChange(`${n.label} prefix`, before.current[n.key], value)
                  }}
                  className="num h-9 w-24 uppercase max-sm:h-11"
                />
                <span className="text-[12px] text-muted-foreground">Next</span>
                <span className="num truncate rounded-md bg-surface-sunken px-2 py-1 text-[12.5px]">{example}</span>
              </div>
              <p id={`num-${n.key}-hint`} className={cn("text-[12px]", ok ? "text-faint-foreground" : "font-medium text-critical-fg")}>
                {ok ? (n.yearly ? "Prefix, year and a running number." : "Prefix and a running number.") : "Use 2–5 letters, A–Z."}
              </p>
            </div>
          )
        })}
      </fieldset>
    </Card>
  )
}

function RulesCard() {
  const s = useSettings()
  const { canWrite } = useSettingsAccess()
  return (
    <Card title="Defaults and rules" description="What new records start with, and the checks the team works to.">
      <fieldset disabled={!canWrite} className="divide-y divide-dashed">
        <SettingRow label="Default service level" description="Preselected on new orders and client accounts." htmlFor="service">
          <ThemedSelect
            id="service"
            label="Default service level"
            value={s.defaultService}
            disabled={!canWrite}
            onChange={(v) => {
              logSettingChange("Default service level", SERVICE[s.defaultService], SERVICE[v])
              s.set({ defaultService: v })
            }}
            options={(Object.keys(SERVICE) as ServiceLevel[]).map((k) => ({ value: k, label: SERVICE[k] }))}
          />
        </SettingRow>
        <SettingRow label="Confirm API orders automatically" description="Orders from the API skip review when stock is available." htmlFor="autoconfirm">
          <Switch
            id="autoconfirm"
            checked={s.autoConfirmApi}
            disabled={!canWrite}
            onCheckedChange={(v) => {
              logSettingChange("Auto-confirm API orders", s.autoConfirmApi ? "On" : "Off", v ? "On" : "Off")
              s.set({ autoConfirmApi: v })
            }}
          />
        </SettingRow>
        <SettingRow label="Require evidence on large adjustments" description="Write-offs above the approval threshold need a photo and an approver." htmlFor="evidence">
          <Switch
            id="evidence"
            checked={s.requireAdjustmentEvidence}
            disabled={!canWrite}
            onCheckedChange={(v) => {
              logSettingChange("Adjustment evidence", s.requireAdjustmentEvidence ? "Required" : "Optional", v ? "Required" : "Optional")
              s.set({ requireAdjustmentEvidence: v })
            }}
          />
        </SettingRow>
      </fieldset>
    </Card>
  )
}

/** The company logo if one was uploaded, otherwise the Wayline mark. */
export function BrandMark({ size = 24, withName = true, name }: { size?: number; withName?: boolean; name?: string }) {
  const logo = useSettings((s) => s.logo)
  const company = useSettings((s) => s.companyName)
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt={`${company} logo`} style={{ height: size }} className="w-auto max-w-[120px] object-contain" />
      ) : (
        <LogoMark size={size} />
      )}
      {withName && (!logo || name) && <span className="truncate text-[13px] font-semibold tracking-[-0.01em]">{name ?? company}</span>}
    </span>
  )
}

function BrandingCard() {
  const s = useSettings()
  const preset = useUi((x) => x.preset)
  const setUi = useUi((x) => x.setUi)
  const setCustomizer = useShell((x) => x.setCustomizer)
  const { canWrite, reason } = useSettingsAccess()
  const fileRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const load = (file: File | undefined) => {
    if (!file) return
    if (!/^image\/(png|svg\+xml|jpeg|webp)$/.test(file.type)) {
      toast.error("That file isn't a logo we can use", { description: "Upload a PNG, SVG, JPG or WebP image." })
      return
    }
    if (file.size > LOGO_MAX) {
      toast.error("Logo is too large", { description: `Keep it under 256 KB — this one is ${Math.round(file.size / 1024)} KB.` })
      return
    }
    const r = new FileReader()
    r.onload = () => {
      logSettingChange("Logo", s.logo ? "Custom logo" : "Wayline mark", file.name)
      s.set({ logo: String(r.result) })
      toast.success("Logo updated", { description: "Stored in this browser and used on tracking pages, labels and PDFs." })
    }
    r.readAsDataURL(file)
  }
  const pick = (id: (typeof PRESETS)[number]["id"]) => {
    const from = PRESETS.find((p) => p.id === preset)?.label ?? preset
    const to = PRESETS.find((p) => p.id === id)!.label
    logSettingChange("Accent", from, to)
    setUi({ preset: id })
    s.set({ accent: id })
  }
  return (
    <Card title="Branding" description="Your logo and accent colour on customer-facing pages, labels and documents.">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-5">
          <div>
            <p className="text-[13px] font-medium">Logo</p>
            <p className="text-[12.5px] text-muted-foreground">PNG, SVG, JPG or WebP up to 256 KB. Kept in this browser.</p>
            <div
              onDragOver={(e) => {
                if (!canWrite) return
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragging(false)
                if (canWrite) load(e.dataTransfer.files[0])
              }}
              className={cn("mt-2 flex items-center gap-4 rounded-[12px] border border-dashed p-4 transition-colors", dragging && "border-signal-ink bg-[color-mix(in_oklch,var(--signal)_8%,transparent)]")}
            >
              <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border bg-surface-sunken">
                {s.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.logo} alt="Uploaded logo" className="max-h-10 max-w-12 object-contain" />
                ) : (
                  <ImageUp className="size-5 text-faint-foreground" />
                )}
              </span>
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <input ref={fileRef} type="file" accept="image/png,image/svg+xml,image/jpeg,image/webp" className="sr-only" aria-label="Upload logo" onChange={(e) => (load(e.target.files?.[0]), (e.target.value = ""))} />
                <Gated allowed={canWrite} reason={reason}>
                  <Button variant="outline" size="sm" className="max-sm:h-10" disabled={!canWrite} onClick={() => fileRef.current?.click()}>
                    <Upload /> {s.logo ? "Replace" : "Upload logo"}
                  </Button>
                </Gated>
                {s.logo && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-critical-fg max-sm:h-10"
                    disabled={!canWrite}
                    onClick={() => {
                      logSettingChange("Logo", "Custom logo", "Wayline mark")
                      s.set({ logo: null })
                    }}
                  >
                    <Trash2 /> Remove
                  </Button>
                )}
                <p className="w-full text-[12px] text-faint-foreground">or drop an image here</p>
              </div>
            </div>
          </div>
          <div>
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[13px] font-medium">Accent</p>
                <p className="text-[12.5px] text-muted-foreground">Primary actions, live states and focus rings.</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setCustomizer(true)}>
                <SlidersHorizontal /> Theme customizer
              </Button>
            </div>
            <div role="radiogroup" aria-label="Accent preset" className="mt-2 grid grid-cols-4 gap-2">
              {PRESETS.map((p) => (
                <Tooltip key={p.id}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={preset === p.id}
                      disabled={!canWrite}
                      onClick={() => pick(p.id)}
                      className={cn("flex flex-col items-center gap-1.5 rounded-[10px] border p-2 text-[11.5px] transition-colors hover:border-border-strong disabled:cursor-not-allowed disabled:opacity-60 max-sm:min-h-11", preset === p.id && "border-signal-ink bg-accent font-medium")}
                    >
                      <span className="size-6 rounded-full ring-1 ring-black/5" style={{ background: p.swatch }} />
                      {p.label}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>{canWrite ? p.description : reason}</TooltipContent>
                </Tooltip>
              ))}
            </div>
          </div>
        </div>
        <BrandPreviews />
      </div>
    </Card>
  )
}

function BrandPreviews() {
  const s = useSettings()
  const f = useFormat()
  const now = useNow(60_000)
  return (
    <div className="space-y-3" aria-label="Branding previews">
      <p className="micro text-faint-foreground">Previews</p>
      {/* Tracking page header */}
      <div className="overflow-hidden rounded-[12px] border">
        <div className="flex items-center justify-between gap-3 border-b bg-surface px-3 py-2.5">
          <BrandMark size={22} />
          <span className="text-[11.5px] text-muted-foreground">Track a delivery</span>
        </div>
        <div className="bg-surface-sunken px-3 py-3">
          <p className="micro text-faint-foreground">Arriving today</p>
          <p className="num mt-0.5 text-[18px] font-semibold">{f.window(atLocal(dayStart(now, s.timeZone), 14 * 60, s.timeZone), atLocal(dayStart(now, s.timeZone), 16 * 60, s.timeZone))}</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface">
            <div className="h-full w-2/3 rounded-full bg-signal" />
          </div>
        </div>
        <p className="border-t bg-surface px-3 py-1.5 text-[11px] text-muted-foreground">Tracking page header</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {/* Shipping label */}
        <div className="overflow-hidden rounded-[12px] border">
          <div className="space-y-1.5 bg-white p-2.5 text-[#181c16]">
            <div className="flex items-center justify-between gap-1">
              <BrandMark size={16} withName={false} />
              <span className="h-2 w-6 rounded-full bg-signal" />
            </div>
            <p className="text-[8.5px] leading-tight font-semibold uppercase tracking-wide">Ship to</p>
            <p className="text-[9.5px] leading-tight">412 W 23rd St, New York, NY 10011</p>
            <svg viewBox="0 0 100 18" className="h-5 w-full" aria-hidden>
              {Array.from({ length: 34 }, (_, i) => (
                <rect key={i} x={i * 3} y={0} width={[1, 2, 1, 1, 2][i % 5]} height={18} fill="#181c16" />
              ))}
            </svg>
            <p className="num text-center text-[9px]">WYL-7K4P-92QD</p>
          </div>
          <p className="border-t bg-surface px-2.5 py-1.5 text-[11px] text-muted-foreground">Label</p>
        </div>
        {/* PDF header */}
        <div className="overflow-hidden rounded-[12px] border">
          <div className="bg-white p-2.5 text-[#181c16]">
            <div className="flex items-start justify-between gap-2 border-b border-black/10 pb-1.5">
              <BrandMark size={16} withName={false} />
              <span className="text-end text-[8px] leading-tight text-black/55">Invoice</span>
            </div>
            <p className="mt-1.5 truncate text-[9.5px] font-semibold">{s.legalName}</p>
            <p className="truncate text-[8.5px] text-black/55">{s.supportEmail}</p>
            <div className="mt-2 h-1 w-full rounded-full bg-signal" />
            <div className="mt-2 space-y-1">
              <div className="h-1 w-full rounded bg-black/10" />
              <div className="h-1 w-4/5 rounded bg-black/10" />
              <div className="h-1 w-3/5 rounded bg-black/10" />
            </div>
          </div>
          <p className="border-t bg-surface px-2.5 py-1.5 text-[11px] text-muted-foreground">PDF header</p>
        </div>
      </div>
    </div>
  )
}

function DemoDataCard() {
  const f = useFormat()
  const now = useNow(1000)
  const speed = useClock((c) => c.speed)
  const paused = useClock((c) => c.paused)
  const pinned = useClock((c) => c.pinned)
  const setSpeed = useClock((c) => c.setSpeed)
  const setPaused = useClock((c) => c.setPaused)
  const reset = useData((d) => d.reset)
  const changes = useData((d) => d.mutations.length)
  return (
    <Card title="Demo data" description="The demo runs a living operation in this browser. Your changes are kept here until you reset them.">
      <div className="divide-y divide-dashed">
        <SettingRow
          label="Simulation time"
          description={
            pinned
              ? "Pinned: outside 07:30–20:00 network time, or when NEXT_PUBLIC_DEMO_NOW is set, the demo starts at a fixed moment so there's always an operation to look at."
              : "Following real time — the network is inside its operating hours (07:30–20:00)."
          }
        >
          <span className="flex items-center gap-2">
            <span className={cn("size-2 rounded-full", paused ? "bg-neutral-line" : "bg-success-line motion-safe:animate-pulse")} aria-hidden />
            <span className="num text-[13px] font-medium">{f.dateTime(now)}</span>
            <span className="text-[12px] text-muted-foreground">{paused ? "Paused" : pinned ? "Pinned" : "Live"}</span>
          </span>
        </SettingRow>
        <SettingRow label="Simulation speed" description="Vehicles, ETAs and dock appointments move this many times faster than real time.">
          <Segmented label="Simulation speed" value={String(speed) as "1" | "5" | "20"} onChange={(v) => setSpeed(Number(v) as Speed)} options={[{ value: "1", label: "1×" }, { value: "5", label: "5×" }, { value: "20", label: "20×" }]} />
          <Button variant="outline" size="sm" className="max-sm:h-10" onClick={() => setPaused(!paused)} aria-label={paused ? "Resume simulation" : "Pause simulation"}>
            {paused ? <Play /> : <Pause />} {paused ? "Resume" : "Pause"}
          </Button>
        </SettingRow>
        <SettingRow label="Reset demo data" description={changes ? `You've made ${f.number(changes)} change${changes === 1 ? "" : "s"} in this browser. Resetting restores the original story.` : "No changes yet — the data is exactly as shipped."}>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" className="max-sm:h-10" disabled={!changes}>
                <RotateCcw /> Reset demo data
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Reset the demo data?</AlertDialogTitle>
                <AlertDialogDescription>
                  Every order, route, receipt and setting change you made in this browser is cleared and the seed story comes back. Appearance and organisation settings stay as they are.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep my changes</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={() => {
                    reset()
                    toast.success("Demo data reset", { description: "Every change you made was cleared." })
                  }}
                >
                  Reset data
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </SettingRow>
      </div>
    </Card>
  )
}

function ResetSettingsCard() {
  const resetSettings = useSettings((s) => s.resetSettings)
  const { canWrite, reason } = useSettingsAccess()
  return (
    <div className="flex flex-col gap-3 rounded-[var(--radius)] border border-dashed p-[var(--card-p)] sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-[13px] font-medium">Restore default settings</p>
        <p className="text-[12.5px] text-muted-foreground">Company, formats, units, numbering, notifications and permissions go back to how the workspace shipped.</p>
      </div>
      <AlertDialog>
        <Gated allowed={canWrite} reason={reason}>
          <AlertDialogTrigger asChild>
            <Button variant="outline" disabled={!canWrite} className="shrink-0 max-sm:h-11">
              <RotateCcw /> Restore defaults
            </Button>
          </AlertDialogTrigger>
        </Gated>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restore default settings?</AlertDialogTitle>
            <AlertDialogDescription>Formats, units, numbering prefixes, notification channels and role permissions return to their defaults. Your demo data and appearance are kept.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const s = useSettings.getState()
                const changed = (Object.keys(DEFAULT_SETTINGS) as Array<keyof typeof DEFAULT_SETTINGS>).filter((k) => JSON.stringify(s[k]) !== JSON.stringify(DEFAULT_SETTINGS[k])).length
                resetSettings()
                logSettingChange("All settings", `${changed} customised`, "Defaults")
                toast.success("Default settings restored", { description: "Every screen now uses the default formats and units." })
              }}
            >
              Restore defaults
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/** Sample values rendered with the current settings, so a unit or format change is visible immediately. */
function LivePreview() {
  const f = useFormat()
  const s = useSettings()
  const db = useDb()
  const now = useNow(1000)
  const eta = atLocal(dayStart(now, s.timeZone), 14 * 60 + 30, s.timeZone)
  const year = new Date(now).getFullYear()
  const nextOrder = useMemo(() => nextId(`${s.numbering.order}-`, db.orders.map((o) => o.id), 90001), [db, s.numbering.order])
  const nextPo = useMemo(() => nextId(`${s.numbering.po}-${year}-`, db.pos.map((o) => o.id), 90001), [db, s.numbering.po, year])
  const rows: Array<[string, string]> = [
    ["Date", f.date(now)],
    ["Date and time", f.dateTime(now)],
    ["Relative", f.when(eta, now)],
    ["Large number", f.number(1284650.5)],
    ["Compact money", f.moneyCompact(222100)],
    ["Percentage", f.percent(0.9642)],
    ["Duration", f.duration(135)],
    ["Speed", f.speed(48)],
    ["Next order", nextOrder],
    ["Next purchase order", nextPo],
  ]
  return (
    <Card title="Live preview" description="Every screen formats values like this." actions={<Palette className="size-4 text-faint-foreground" />}>
      <div className="rounded-[12px] border bg-surface-sunken p-3.5" aria-live="polite">
        <p className="micro text-faint-foreground">Stop 4 of 7 · Delivery</p>
        <p className="num mt-1 text-[15px] leading-snug font-semibold">
          ETA {f.time(eta)} · {f.distance(19_956)} · {f.weight(8.165)} · {f.money(1240)}
        </p>
      </div>
      <dl className="mt-3 divide-y divide-dashed">
        {rows.map(([k, v], i) => (
          <div key={k} className={cn("flex items-baseline justify-between gap-3 py-1.5 text-[12.5px]", i >= 4 && "max-sm:hidden")}>
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="num truncate text-end">{v}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}
