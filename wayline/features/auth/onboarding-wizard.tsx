"use client"

import { useRouter } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"
import { ArrowLeft, ArrowRight, Building2, Check, CircleCheckBig, Download, FileSpreadsheet, Map as MapIcon, Truck, Upload, Warehouse as WarehouseIcon, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { useSettings, type OrgSettings } from "@/lib/settings"
import { WAREHOUSE_SITES } from "@/lib/data/network"
import { VEHICLES } from "@/lib/data/seed/catalog"
import { AuthHeading, CONTROL, FieldError, TextField } from "./auth-ui"

const STEPS = [
  { id: "company", label: "Company", icon: Building2 },
  { id: "warehouses", label: "Warehouses", icon: WarehouseIcon },
  { id: "fleet", label: "Fleet", icon: Truck },
  { id: "done", label: "Done", icon: CircleCheckBig },
] as const

const ZONES = [
  ["America/New_York", "Eastern time (New York)"],
  ["America/Chicago", "Central time (Chicago)"],
  ["America/Denver", "Mountain time (Denver)"],
  ["America/Los_Angeles", "Pacific time (Los Angeles)"],
  ["Europe/London", "UK time (London)"],
] as const

const TYPE_LABEL: Record<string, string> = { truck: "Box trucks", van: "Cargo vans", reefer: "Reefer trucks", bike: "Cargo bikes" }

interface Company {
  companyName: string
  legalName: string
  timeZone: string
  locale: OrgSettings["locale"]
  currency: OrgSettings["currency"]
  distanceUnit: OrgSettings["distanceUnit"]
  weightUnit: OrgSettings["weightUnit"]
}

interface SiteRow {
  code: string
  name: string
  city: string
  docks: number
  positions: number
  enabled: boolean
}

interface FleetRow {
  id: string
  type: string
  plate: string
  home: string
  ok: boolean
}

const STORE = "wayline:onboarding"

/** company → warehouses → fleet import → done. Applies the company settings when it finishes. */
export function OnboardingWizard() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [company, setCompany] = useState<Company>({ companyName: "", legalName: "", timeZone: "America/New_York", locale: "en-US", currency: "USD", distanceUnit: "mi", weightUnit: "lb" })
  const [sites, setSites] = useState<SiteRow[]>(() => WAREHOUSE_SITES.map((w) => ({ code: w.code, name: w.name, city: `${w.city}, ${w.state}`, docks: w.docks, positions: w.positions, enabled: true })))
  const [fleetMode, setFleetMode] = useState<"sample" | "csv" | "later">("sample")
  const [csv, setCsv] = useState<{ file: string; rows: FleetRow[] } | null>(null)
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})
  const heading = useRef<HTMLDivElement>(null)

  // Restore a half-finished setup in this tab; prefill from the sign-up form.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORE)
      if (saved) {
        const s = JSON.parse(saved)
        if (s.company) setCompany(s.company)
        if (s.sites) setSites(s.sites)
        if (typeof s.step === "number") setStep(Math.min(s.step, 2))
        return
      }
      const signup = sessionStorage.getItem("wayline:auth:signup")
      if (signup) {
        const c = JSON.parse(signup).company as string | undefined
        if (c) setCompany((x) => ({ ...x, companyName: c, legalName: `${c} LLC` }))
      }
    } catch {}
  }, [])
  useEffect(() => {
    try {
      sessionStorage.setItem(STORE, JSON.stringify({ step, company, sites }))
    } catch {}
  }, [step, company, sites])

  const go = (to: number) => {
    setStep(to)
    requestAnimationFrame(() => heading.current?.querySelector("h1")?.focus())
  }

  const sample = useMemo(() => VEHICLES.map(([id, type, , , , , , home]) => ({ id, type, plate: "", home, ok: true })), [])
  const fleet = fleetMode === "sample" ? sample : fleetMode === "csv" ? csv?.rows.filter((r) => r.ok) ?? [] : []
  const enabledSites = sites.filter((s) => s.enabled)

  const next = () => {
    if (step === 0) {
      const e = { companyName: company.companyName.trim() ? undefined : "Enter your company's name.", legalName: company.legalName.trim() ? undefined : "Enter the legal name used on invoices." }
      setErrors(e)
      if (e.companyName || e.legalName) return document.getElementById(e.companyName ? "ob-company" : "ob-legal")?.focus()
    }
    if (step === 1) {
      const e = { sites: enabledSites.length ? undefined : "Keep at least one warehouse — routes start from it." }
      setErrors(e)
      if (e.sites) return
    }
    if (step === 2) {
      const e = { fleet: fleetMode === "csv" && !csv?.rows.some((r) => r.ok) ? "Choose a CSV with at least one valid vehicle, or use the sample fleet." : undefined }
      setErrors(e)
      if (e.fleet) return
    }
    go(step + 1)
  }

  const finish = () => {
    useSettings.getState().set({
      companyName: company.companyName.trim(),
      legalName: company.legalName.trim(),
      timeZone: company.timeZone,
      locale: company.locale,
      currency: company.currency,
      distanceUnit: company.distanceUnit,
      weightUnit: company.weightUnit,
    })
    try {
      sessionStorage.removeItem(STORE)
    } catch {}
    toast.success("Workspace ready", { description: `${company.companyName.trim()} is set up. Formats and units apply everywhere.` })
    router.push("/live-map")
  }

  return (
    <div data-wide>
      <Stepper step={step} onJump={(i) => i < step && go(i)} />
      <div ref={heading} className="mt-7">
        {step === 0 && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              next()
            }}
            noValidate
          >
            <AuthHeading overline="Step 1 of 3" title="Tell us about your company" description="These drive formatting across the app: times, money, distances and weights." />
            <div className="grid gap-4 sm:grid-cols-6">
              <TextField id="ob-company" label="Company name" value={company.companyName} onChange={(e) => setCompany({ ...company, companyName: e.target.value })} error={errors.companyName} autoComplete="organization" className="sm:col-span-6" />
              <TextField id="ob-legal" label="Legal name" value={company.legalName} onChange={(e) => setCompany({ ...company, legalName: e.target.value })} error={errors.legalName} hint="Shown on invoices and shipping labels." className="sm:col-span-6" />
              <SelectField id="ob-tz" label="Time zone" value={company.timeZone} onChange={(v) => setCompany({ ...company, timeZone: v })} options={ZONES.map(([v, l]) => ({ value: v, label: l }))} className="sm:col-span-6" />
              <SelectField id="ob-locale" label="Date and number format" value={company.locale} onChange={(v) => setCompany({ ...company, locale: v as Company["locale"] })} options={[{ value: "en-US", label: "United States (Oct 25, 2026 · 1,240.50)" }, { value: "en-GB", label: "United Kingdom (25 Oct 2026 · 1,240.50)" }]} className="sm:col-span-6" />
              <SelectField id="ob-currency" label="Currency" value={company.currency} onChange={(v) => setCompany({ ...company, currency: v as Company["currency"] })} options={(["USD", "CAD", "EUR", "GBP"] as const).map((c) => ({ value: c, label: c }))} className="sm:col-span-2" />
              <Segmented label="Distance" value={company.distanceUnit} onChange={(v) => setCompany({ ...company, distanceUnit: v })} options={[{ value: "mi", label: "Miles" }, { value: "km", label: "Kilometres" }]} />
              <Segmented label="Weight" value={company.weightUnit} onChange={(v) => setCompany({ ...company, weightUnit: v })} options={[{ value: "lb", label: "Pounds" }, { value: "kg", label: "Kilograms" }]} />
            </div>
            <Nav onNext={next} />
          </form>
        )}

        {step === 1 && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              next()
            }}
            noValidate
          >
            <AuthHeading overline="Step 2 of 3" title="Your warehouses" description="We pre-filled the demo network. Switch off the sites you don't run and rename the rest." />
            <ul className="space-y-2.5" aria-describedby={errors.sites ? "ob-sites-err" : undefined}>
              {sites.map((s, i) => (
                <li key={s.code} className={cn("rounded-[var(--radius)] border bg-surface p-3.5 shadow-card transition-opacity", !s.enabled && "opacity-60")}>
                  <div className="flex items-center gap-3">
                    <Switch id={`ob-site-${s.code}`} checked={s.enabled} onCheckedChange={(v) => setSites(sites.map((x, j) => (j === i ? { ...x, enabled: v } : x)))} aria-label={`Include ${s.name}`} />
                    <div className="min-w-0 flex-1">
                      <Label htmlFor={`ob-name-${s.code}`} className="sr-only">
                        Name for {s.code}
                      </Label>
                      <Input id={`ob-name-${s.code}`} value={s.name} disabled={!s.enabled} onChange={(e) => setSites(sites.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} className="h-9 rounded-[10px] font-medium" />
                    </div>
                    <span className="num hidden shrink-0 text-[12px] text-muted-foreground sm:block">{s.code}</span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 items-center gap-2 ps-12 text-[12.5px] sm:grid-cols-3">
                    <p className="col-span-2 min-w-0 truncate text-muted-foreground sm:col-span-1">{s.city}</p>
                    <label className="flex items-center gap-1.5 text-muted-foreground">
                      Docks
                      <Input type="number" inputMode="numeric" min={1} max={60} value={s.docks} disabled={!s.enabled} onChange={(e) => setSites(sites.map((x, j) => (j === i ? { ...x, docks: Math.max(1, Number(e.target.value) || 1) } : x)))} className="num h-8 w-16 rounded-[8px] px-2 text-[12.5px]" />
                    </label>
                    <p className="text-end text-muted-foreground">
                      <span className="num text-foreground">{s.positions.toLocaleString("en-US")}</span> pallet positions
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            {errors.sites && (
              <div className="mt-3">
                <FieldError id="ob-sites-err">{errors.sites}</FieldError>
              </div>
            )}
            <p className="mt-3 text-[12.5px] text-muted-foreground">
              <span className="num font-medium text-foreground">{enabledSites.length}</span> of {sites.length} sites ·{" "}
              <span className="num">{enabledSites.reduce((a, s) => a + s.docks, 0)}</span> dock doors. Add more later in Warehouses.
            </p>
            <Nav onBack={() => go(0)} onNext={next} />
          </form>
        )}

        {step === 2 && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              next()
            }}
            noValidate
          >
            <AuthHeading overline="Step 3 of 3" title="Bring in your fleet" description="Import vehicles from a spreadsheet, start with the sample fleet, or skip and add them later." />
            <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Fleet source">
              {(
                [
                  ["sample", "Sample fleet", `${sample.length} vehicles`],
                  ["csv", "Import CSV", "From your fleet list"],
                  ["later", "Skip for now", "Add vehicles later"],
                ] as const
              ).map(([v, label, sub]) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={fleetMode === v}
                  onClick={() => setFleetMode(v)}
                  className={cn("min-h-11 rounded-[12px] border bg-surface px-3 py-2.5 text-start transition-colors hover:border-border-strong", fleetMode === v && "border-signal-ink bg-accent ring-1 ring-signal-ink")}
                >
                  <span className="block text-[13.5px] font-semibold">{label}</span>
                  <span className="block text-[12px] text-muted-foreground">{sub}</span>
                </button>
              ))}
            </div>
            <div className="mt-4">
              {fleetMode === "sample" && <FleetSummary rows={sample} />}
              {fleetMode === "csv" && <CsvImport value={csv} onChange={setCsv} />}
              {fleetMode === "later" && <p className="rounded-[var(--radius)] border border-dashed p-4 text-[13px] text-muted-foreground">No vehicles yet. Fleet → Add vehicle, or import a CSV from the Vehicles page whenever you&apos;re ready.</p>}
              {errors.fleet && (
                <div className="mt-3">
                  <FieldError id="ob-fleet-err">{errors.fleet}</FieldError>
                </div>
              )}
            </div>
            <Nav onBack={() => go(1)} onNext={next} nextLabel="Finish setup" />
          </form>
        )}

        {step === 3 && (
          <div>
            <AuthHeading overline="All set" title="Your network is ready" description="Here's what we set up. You can change any of it in Settings." />
            <dl className="divide-y divide-dashed rounded-[var(--radius)] border bg-surface px-4 shadow-card">
              {[
                ["Company", `${company.companyName} · ${company.legalName}`],
                ["Time zone", ZONES.find(([v]) => v === company.timeZone)?.[1] ?? company.timeZone],
                ["Formats", `${company.locale} · ${company.currency} · ${company.distanceUnit} · ${company.weightUnit}`],
                ["Warehouses", `${enabledSites.length} sites · ${enabledSites.map((s) => s.name).join(", ")}`],
                ["Fleet", fleet.length ? `${fleet.length} vehicles` : "None yet"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-start justify-between gap-4 py-2.5 text-[13px]">
                  <dt className="shrink-0 text-muted-foreground">{k}</dt>
                  <dd className="min-w-0 text-end font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 grid gap-2">
              <Button className={cn(CONTROL, "w-full")} onClick={finish}>
                <MapIcon /> Open the live map
              </Button>
              <Button variant="ghost" className={cn(CONTROL, "w-full")} onClick={() => go(2)}>
                <ArrowLeft className="rtl:-scale-x-100" /> Back
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function Stepper({ step, onJump }: { step: number; onJump: (i: number) => void }) {
  return (
    <nav aria-label="Setup progress">
      <div className="mb-3 flex items-center justify-between text-[12.5px] text-muted-foreground">
        <span>Set up your workspace</span>
        <span className="num">{Math.round((step / (STEPS.length - 1)) * 100)}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-surface-sunken hairline" role="progressbar" aria-valuemin={0} aria-valuemax={STEPS.length - 1} aria-valuenow={step} aria-label="Setup progress">
        <div className="h-full rounded-full bg-signal transition-[width] duration-500 ease-[var(--ease)]" style={{ width: `${(step / (STEPS.length - 1)) * 100}%` }} />
      </div>
      <ol className="mt-3 grid grid-cols-4 gap-1">
        {STEPS.map((s, i) => {
          const done = i < step
          const cur = i === step
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => onJump(i)}
                disabled={!done}
                aria-current={cur ? "step" : undefined}
                className={cn("flex min-h-11 w-full items-center gap-2 rounded-[10px] px-1.5 text-start text-[12.5px] sm:px-2", done ? "text-foreground hover:bg-accent" : cur ? "font-semibold text-foreground" : "text-faint-foreground", "disabled:cursor-default")}
              >
                <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border", done ? "border-success-line bg-success-line text-white" : cur ? "border-signal-ink bg-signal text-on-signal" : "border-border-strong")}>
                  {done ? <Check className="size-3.5" strokeWidth={3} /> : <s.icon className="size-3.5" />}
                </span>
                <span className="hidden truncate sm:inline">{s.label}</span>
                <span className="sr-only sm:hidden">{s.label}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

function Nav({ onBack, onNext, nextLabel = "Continue" }: { onBack?: () => void; onNext: () => void; nextLabel?: string }) {
  return (
    <div className="mt-7 flex items-center gap-2">
      {onBack && (
        <Button type="button" variant="outline" className={CONTROL} onClick={onBack}>
          <ArrowLeft className="rtl:-scale-x-100" /> Back
        </Button>
      )}
      <Button type="submit" className={cn(CONTROL, "ms-auto min-w-36")} onClick={(e) => (e.preventDefault(), onNext())}>
        {nextLabel} <ArrowRight className="rtl:-scale-x-100" />
      </Button>
    </div>
  )
}

function SelectField({ id, label, value, onChange, options, className }: { id: string; label: string; value: string; onChange: (v: string) => void; options: Array<{ value: string; label: string }>; className?: string }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id} className="text-[13px]">
        {label}
      </Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className={cn(CONTROL, "w-full")}>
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
    </div>
  )
}

function Segmented<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: Array<{ value: T; label: string }> }) {
  return (
    <div className="space-y-1.5 sm:col-span-2">
      <p className="text-[13px] leading-none font-medium" id={`seg-${label}`}>
        {label}
      </p>
      <div role="radiogroup" aria-labelledby={`seg-${label}`} className="grid h-11 grid-cols-2 gap-1 rounded-[10px] border bg-surface-sunken p-1 sm:h-10">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onChange(o.value)}
            className={cn("rounded-[7px] text-[13px] font-medium transition-colors", value === o.value ? "bg-surface text-foreground shadow-card hairline" : "text-muted-foreground hover:text-foreground")}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function FleetSummary({ rows }: { rows: Array<{ type: string; home: string }> }) {
  const byType = rows.reduce<Record<string, number>>((a, r) => ((a[r.type] = (a[r.type] ?? 0) + 1), a), {})
  return (
    <div className="rounded-[var(--radius)] border bg-surface p-4 shadow-card">
      <p className="text-[13px] font-semibold">
        <span className="num">{rows.length}</span> vehicles across {new Set(rows.map((r) => r.home)).size} warehouses
      </p>
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Object.entries(byType).map(([t, n]) => (
          <li key={t} className="rounded-[10px] bg-surface-sunken px-3 py-2">
            <p className="num text-[18px] font-semibold">{n}</p>
            <p className="text-[12px] text-muted-foreground">{TYPE_LABEL[t] ?? t}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}

const TEMPLATE = "vehicle_id,type,plate,home_warehouse\nTRK-401,truck,48213-PC,WH-NY-B\nVAN-402,van,XN482K,WH-NJ-N\nRFR-403,reefer,55120-PC,WH-NY-Q\n"

function parseCsv(text: string): FleetRow[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  if (!lines.length) return []
  const head = lines[0].toLowerCase().split(",").map((h) => h.trim())
  const hasHeader = head.some((h) => /vehicle|type|plate|home/.test(h))
  const col = (name: RegExp, fallback: number) => {
    const i = head.findIndex((h) => name.test(h))
    return hasHeader && i >= 0 ? i : fallback
  }
  const ci = { id: col(/vehicle|id/, 0), type: col(/type/, 1), plate: col(/plate/, 2), home: col(/home|warehouse|depot/, 3) }
  return lines.slice(hasHeader ? 1 : 0).map((l) => {
    const c = l.split(",").map((x) => x.trim().replace(/^"|"$/g, ""))
    const type = (c[ci.type] ?? "").toLowerCase()
    const row = { id: (c[ci.id] ?? "").toUpperCase(), type, plate: c[ci.plate] ?? "", home: (c[ci.home] ?? "").toUpperCase() }
    return { ...row, ok: !!row.id && ["truck", "van", "reefer", "bike"].includes(type) }
  })
}

function CsvImport({ value, onChange }: { value: { file: string; rows: FleetRow[] } | null; onChange: (v: { file: string; rows: FleetRow[] } | null) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const read = async (file: File | undefined) => {
    if (!file) return
    if (!/\.csv$/i.test(file.name) && file.type !== "text/csv") {
      toast.error("That isn't a CSV file", { description: "Export your fleet list as .csv and try again." })
      return
    }
    const rows = parseCsv(await file.text())
    onChange({ file: file.name, rows })
  }
  const template = () => {
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob([TEMPLATE], { type: "text/csv;charset=utf-8" }))
    a.download = "wayline-fleet-template.csv"
    a.click()
    URL.revokeObjectURL(a.href)
  }
  if (value) {
    const ok = value.rows.filter((r) => r.ok)
    const bad = value.rows.length - ok.length
    return (
      <div className="rounded-[var(--radius)] border bg-surface shadow-card">
        <div className="flex items-center gap-3 border-b px-4 py-3">
          <FileSpreadsheet className="size-5 shrink-0 text-signal-ink" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium">{value.file}</p>
            <p className="text-[12px] text-muted-foreground">
              <span className="num">{ok.length}</span> ready{bad ? <> · <span className="num text-warning-fg">{bad}</span> skipped (missing ID or unknown type)</> : null}
            </p>
          </div>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove file" onClick={() => onChange(null)}>
            <X />
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[360px] text-[12.5px]">
            <thead>
              <tr className="bg-surface-sunken text-muted-foreground">
                {["Vehicle", "Type", "Plate", "Home"].map((h) => (
                  <th key={h} className="px-4 py-1.5 text-start font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {value.rows.slice(0, 5).map((r, i) => (
                <tr key={i} className={cn("border-t", !r.ok && "text-faint-foreground line-through")}>
                  <td className="num px-4 py-1.5">{r.id || "—"}</td>
                  <td className="px-4 py-1.5">{r.type || "—"}</td>
                  <td className="num px-4 py-1.5">{r.plate || "—"}</td>
                  <td className="num px-4 py-1.5">{r.home || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {value.rows.length > 5 && <p className="border-t px-4 py-2 text-[12px] text-muted-foreground">and {value.rows.length - 5} more rows</p>}
      </div>
    )
  }
  return (
    <div>
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => (e.preventDefault(), setOver(true))}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          read(e.dataTransfer.files[0])
        }}
        className={cn("flex w-full flex-col items-center gap-2 rounded-[var(--radius)] border-2 border-dashed px-6 py-8 text-center transition-colors hover:border-border-strong", over && "border-signal-ink bg-accent")}
      >
        <Upload className="size-5 text-muted-foreground" />
        <span className="text-[13.5px] font-medium">Drop a CSV here, or choose a file</span>
        <span className="text-[12px] text-muted-foreground">Columns: vehicle_id, type (truck, van, reefer, bike), plate, home_warehouse</span>
      </button>
      <input ref={input} type="file" accept=".csv,text/csv" className="sr-only" aria-label="Fleet CSV file" onChange={(e) => read(e.target.files?.[0])} />
      <Button type="button" variant="link" className="mt-1 h-auto px-0 text-[12.5px]" onClick={template}>
        <Download /> Download the template
      </Button>
    </div>
  )
}
