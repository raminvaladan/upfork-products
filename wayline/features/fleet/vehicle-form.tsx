"use client"

import Link from "next/link"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Search, TruckIcon, Warehouse as WarehouseIcon } from "lucide-react"
import { Page, PageHeader, useCrumbs } from "@/components/system/page"
import { FormPage, Field, useDraft, type FormSection, type ReadinessItem } from "@/components/system/form-page"
import { StatusBadge } from "@/components/system/status-badge"
import { EmptyState, InlineAlert } from "@/components/system/states"
import { VehicleGlyph, VEHICLE_TYPE_LABEL } from "@/components/system/vehicle-glyph"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan, useSettings } from "@/lib/settings"
import { DOC_LABEL } from "@/lib/data/selectors/ops"
import { VEHICLE_DOC_KINDS } from "@/lib/data/selectors/fleet"
import { docStatus } from "@/lib/domain/thresholds"
import { WAREHOUSE_SITES, type WarehouseCode } from "@/lib/data/network"
import { nextVehicleId, saveVehicle } from "@/lib/api-fleet"
import { canonical } from "@/lib/domain/ids"
import { DAY, HOUR, atLocal, dayStart, zoned } from "@/lib/data/time"
import type { ComplianceDocument, DocKind, Fuel, Vehicle, VehicleType } from "@/lib/domain/types"
import type { VehicleStatus } from "@/lib/domain/status"
import { cn } from "@/lib/utils"
import { DateField, UnitInput, expiryText } from "./shared"

const KG_PER_LB = 0.45359237
const KM_PER_MI = 1.609344
const TYPES: VehicleType[] = ["truck", "van", "reefer", "bike"]
const FUELS: Fuel[] = ["Diesel", "Gasoline", "CNG", "Electric"]
const DEFAULTS: Record<VehicleType, { model: string; kg: number; m3: number; pallets: number; fuel: Fuel; maxKg: number; maxM3: number; maxPallets: number }> = {
  truck: { model: "26 ft box truck", kg: 4500, m3: 40, pallets: 12, fuel: "Diesel", maxKg: 12000, maxM3: 60, maxPallets: 16 },
  van: { model: "High-roof cargo van", kg: 1600, m3: 13, pallets: 3, fuel: "Gasoline", maxKg: 3500, maxM3: 20, maxPallets: 4 },
  reefer: { model: "18 ft reefer truck", kg: 3200, m3: 26, pallets: 8, fuel: "Diesel", maxKg: 10000, maxM3: 45, maxPallets: 14 },
  bike: { model: "Cargo e-bike", kg: 180, m3: 1.2, pallets: 0, fuel: "Electric", maxKg: 400, maxM3: 3, maxPallets: 0 },
}
const DOC_YEARS: Record<DocKind, number> = { insurance: 1, registration: 1, inspection: 1, hazmat: 2, license: 4, medical: 2 }

interface DocDraft {
  number: string
  issuedAt: number | null
  expiresAt: number | null
}

interface Draft {
  type: VehicleType
  model: string
  plate: string
  year: string
  fuel: Fuel
  capacity: string
  volume: string
  pallets: string
  tempMin: string
  tempMax: string
  home: WarehouseCode
  odometer: string
  outOfService: boolean
  oosReason: string
  docs: Partial<Record<DocKind, DocDraft>>
  notes: string
}

const round = (v: number, d = 0) => Math.round(v * 10 ** d) / 10 ** d

export function VehicleForm({ id: raw }: { id?: string }) {
  const wu = useSettings((s) => s.weightUnit)
  const du = useSettings((s) => s.distanceUnit)
  // Re-mount when the record or the units change, so the draft starts from the right values.
  return <VehicleFormInner key={`${raw ?? "new"}:${wu}:${du}`} id={raw} />
}

function VehicleFormInner({ id: raw }: { id?: string }) {
  const id = raw ? canonical(raw) : undefined
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const router = useRouter()
  const tz = useSettings((s) => s.timeZone)
  const wu = useSettings((s) => s.weightUnit)
  const du = useSettings((s) => s.distanceUnit)
  const canWrite = useCan("Vehicles", id ? "write" : "create")
  const existing = id ? db.vehicles.find((v) => v.id === id) : undefined
  useCrumbs(id ? [{ label: "Vehicles", href: "/fleet" }, { label: id, href: `/fleet/${id}`, copy: id }, { label: "Edit" }] : [{ label: "Vehicles", href: "/fleet" }, { label: "Add vehicle" }])

  const toW = (kg: number) => (wu === "lb" ? kg / KG_PER_LB : kg)
  const fromW = (v: number) => (wu === "lb" ? v * KG_PER_LB : v)
  const toD = (km: number) => (du === "mi" ? km / KM_PER_MI : km)
  const fromD = (v: number) => (du === "mi" ? v * KM_PER_MI : v)
  const defaultDoc = (kind: DocKind): DocDraft => {
    const today = dayStart(now, tz)
    return { number: "", issuedAt: atLocal(today, 9 * 60, tz), expiresAt: atLocal(dayStart(today + DOC_YEARS[kind] * 365 * DAY + 12 * HOUR, tz), 17 * 60, tz) }
  }

  const [initial] = useState<Draft>(() => {
    if (existing)
      return {
        type: existing.type,
        model: existing.model,
        plate: existing.plate,
        year: String(existing.year),
        fuel: existing.fuel,
        capacity: String(round(toW(existing.capacityKg))),
        volume: String(existing.capacityM3),
        pallets: String(existing.pallets),
        tempMin: existing.tempRange ? String(existing.tempRange[0]) : "1",
        tempMax: existing.tempRange ? String(existing.tempRange[1]) : "4",
        home: existing.home,
        odometer: String(round(toD(existing.odometerKm))),
        outOfService: !!existing.outOfService,
        oosReason: existing.outOfService?.reason ?? "",
        docs: Object.fromEntries(existing.docs.map((d) => [d.kind, { number: d.number, issuedAt: d.issuedAt, expiresAt: d.expiresAt }])),
        notes: existing.notes,
      }
    const d = DEFAULTS.truck
    return {
      type: "truck",
      model: d.model,
      plate: "",
      year: String(zoned(now, tz).year),
      fuel: d.fuel,
      capacity: String(round(toW(d.kg))),
      volume: String(d.m3),
      pallets: String(d.pallets),
      tempMin: "1",
      tempMax: "4",
      home: "WH-NY-B",
      odometer: "0",
      outOfService: false,
      oosReason: "",
      docs: Object.fromEntries(VEHICLE_DOC_KINDS.truck.map((k) => [k, defaultDoc(k)])),
      notes: "",
    }
  })

  const [draft, setDraft] = useState<Draft>(initial)
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial)
  const { savedAt, load, clear } = useDraft<Draft>(`vehicle:${id ?? "new"}`, draft, dirty)

  const [restorable, setRestorable] = useState<Draft | null>(() => {
    const saved = load()
    return saved && JSON.stringify(saved) !== JSON.stringify(initial) ? saved : null
  })

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }))
  const setDoc = (kind: DocKind, patch: Partial<DocDraft>) => setDraft((d) => ({ ...d, docs: { ...d.docs, [kind]: { ...(d.docs[kind] ?? defaultDoc(kind)), ...patch } } }))
  const pickType = (t: VehicleType) =>
    setDraft((d) => {
      const prev = DEFAULTS[d.type]
      const next = DEFAULTS[t]
      const untouched = (field: string, val: number) => field === "" || Number(field) === round(val, 1) || Number(field) === round(toW(val))
      const docs: Draft["docs"] = {}
      for (const k of VEHICLE_DOC_KINDS[t]) docs[k] = d.docs[k] ?? defaultDoc(k)
      return {
        ...d,
        type: t,
        model: !d.model || d.model === prev.model ? next.model : d.model,
        fuel: t === "bike" ? "Electric" : d.type === "bike" ? next.fuel : d.fuel,
        capacity: untouched(d.capacity, prev.kg) ? String(round(toW(next.kg))) : d.capacity,
        volume: untouched(d.volume, prev.m3) ? String(next.m3) : d.volume,
        pallets: t === "bike" ? "0" : untouched(d.pallets, prev.pallets) ? String(next.pallets) : d.pallets,
        docs,
      }
    })

  // ── Validation ───────────────────────────────────────────────────────────────────────────────────────────
  const cfg = DEFAULTS[draft.type]
  const year = Number(draft.year)
  const thisYear = zoned(now, tz).year
  const kg = fromW(Number(draft.capacity))
  const m3 = Number(draft.volume)
  const pallets = Number(draft.pallets)
  const tMin = Number(draft.tempMin)
  const tMax = Number(draft.tempMax)
  const km = fromD(Number(draft.odometer))
  const plate = draft.plate.trim().toUpperCase()
  const plateTaken = db.vehicles.some((v) => v.plate.toUpperCase() === plate && v.id !== id)
  const requiredDocs = VEHICLE_DOC_KINDS[draft.type]
  const errors: Record<string, string | undefined> = {
    model: draft.model.trim().length < 2 ? "Enter the make and body, e.g. “24 ft box truck”." : undefined,
    plate: !plate ? "Enter the plate as printed." : !/^[A-Z0-9][A-Z0-9 -]{2,9}$/.test(plate) ? "Use 3–10 letters, digits, spaces or hyphens." : plateTaken ? `${plate} is already on ${db.vehicles.find((v) => v.plate.toUpperCase() === plate)?.id}.` : undefined,
    year: !Number.isInteger(year) || year < 1995 || year > thisYear + 1 ? `Enter a model year between 1995 and ${thisYear + 1}.` : undefined,
    fuel: draft.type === "bike" && draft.fuel !== "Electric" ? "Cargo bikes are electric." : undefined,
    capacity: !(kg > 0) ? "Enter the payload." : kg > cfg.maxKg ? `A ${VEHICLE_TYPE_LABEL[draft.type].toLowerCase()} carries at most ${f.weight(cfg.maxKg)}.` : undefined,
    volume: !(m3 > 0) ? "Enter the cargo volume." : m3 > cfg.maxM3 ? `At most ${cfg.maxM3} m³ for this type.` : undefined,
    pallets: !Number.isInteger(pallets) || pallets < 0 ? "Whole pallets only." : pallets > cfg.maxPallets ? (cfg.maxPallets === 0 ? "Cargo bikes don't take pallets." : `At most ${cfg.maxPallets} pallets for this type.`) : undefined,
    temp:
      draft.type !== "reefer"
        ? undefined
        : Number.isNaN(tMin) || Number.isNaN(tMax) || draft.tempMin === "" || draft.tempMax === ""
          ? "Enter both ends of the range."
          : tMin >= tMax
            ? "The lowest temperature must be below the highest."
            : tMin < -30 || tMax > 15
              ? "Reefer units hold −30 to 15 °C."
              : tMax - tMin < 1
                ? "Leave at least 1 °C between the limits."
                : undefined,
    odometer: !(km >= 0) || draft.odometer === "" ? "Enter the current odometer reading." : existing && km < existing.odometerKm - 1 ? `Odometers don't go backwards — last reading ${f.distance(existing.odometerKm * 1000, 0)}.` : undefined,
    oos: draft.outOfService && draft.oosReason.trim().length < 4 ? "Say why it's off the road (shown to dispatchers)." : undefined,
  }
  for (const k of requiredDocs) {
    const d = draft.docs[k]
    errors[`doc-${k}`] = !d || d.number.trim().length < 4 ? `Enter the ${DOC_LABEL[k].toLowerCase()} number.` : !d.expiresAt ? `Pick the ${DOC_LABEL[k].toLowerCase()} expiry.` : undefined
  }
  const SECTION_OF: Record<string, string> = { model: "identity", plate: "identity", year: "identity", fuel: "identity", capacity: "capacity", volume: "capacity", pallets: "capacity", temp: "capacity", odometer: "home", oos: "home" }
  const errorList = Object.entries(errors)
    .filter(([, v]) => v)
    .map(([k, message]) => ({ section: k.startsWith("doc-") ? "docs" : SECTION_OF[k] ?? "identity", message: message! }))
  const err = (k: string) => (tried ? errors[k] : undefined)

  const docStates = requiredDocs.map((k) => {
    const d = draft.docs[k]
    return { kind: k, status: d?.expiresAt ? docStatus(d.expiresAt, now) : null }
  })
  const docsComplete = requiredDocs.every((k) => !errors[`doc-${k}`])
  const anyExpired = docStates.some((d) => d.status === "expired")
  const identityOk = !errors.model && !errors.plate && !errors.year && !errors.fuel
  const capacityOk = !errors.capacity && !errors.volume && !errors.pallets
  const previewStatus: VehicleStatus = draft.outOfService ? "out_of_service" : anyExpired ? "blocked" : "idle"
  const previewId = id ?? nextVehicleId(draft.type)

  const readiness: ReadinessItem[] = [
    { ok: identityOk, label: "Identity complete", hint: "Model, unique plate and model year." },
    { ok: capacityOk, label: "Capacity set", hint: "Payload, volume and pallets within the type's limits." },
    ...(draft.type === "reefer" ? [{ ok: !errors.temp, label: "Temperature range set", hint: "Used for excursion alerts on the live map." }] : []),
    { ok: !errors.odometer && !errors.oos, label: "Home & odometer", hint: `Parks at ${WAREHOUSE_SITES.find((w) => w.code === draft.home)?.name}.` },
    { ok: docsComplete, label: "Documents on file", hint: requiredDocs.map((k) => DOC_LABEL[k]).join(", ") + "." },
    { ok: docsComplete && !anyExpired && !draft.outOfService, label: "Ready for dispatch", hint: anyExpired ? "An expired document will block it." : draft.outOfService ? "Marked out of service." : "Can take routes as soon as it's saved." },
  ]

  const submit = async () => {
    if (!canWrite) {
      toast.error("Your role can't save vehicles", { description: "Ask an admin or operations manager for access." })
      return
    }
    setTried(true)
    if (errorList.length) {
      document.getElementById("main")?.scrollTo({ top: 0, behavior: "smooth" })
      return
    }
    const docs: ComplianceDocument[] = requiredDocs.map((k) => {
      const d = draft.docs[k]!
      const prev = existing?.docs.find((x) => x.kind === k)
      const same = prev && prev.number === d.number.trim().toUpperCase() && prev.expiresAt === d.expiresAt
      return same ? prev : { id: `${previewId}-${k.slice(0, 3).toUpperCase()}-${Date.now().toString(36).slice(-4).toUpperCase()}`, kind: k, number: d.number.trim().toUpperCase(), issuedAt: d.issuedAt ?? now, expiresAt: d.expiresAt! }
    })
    const vehicle: Omit<Vehicle, "id"> & { id?: string } = {
      id,
      type: draft.type,
      model: draft.model.trim(),
      plate,
      year,
      fuel: draft.fuel,
      capacityKg: Math.round(kg),
      capacityM3: round(m3, 1),
      pallets,
      home: draft.home,
      odometerKm: Math.round(km),
      outOfService: draft.outOfService ? { since: existing?.outOfService?.since ?? now, reason: draft.oosReason.trim() } : null,
      docs,
      tempRange: draft.type === "reefer" ? [tMin, tMax] : null,
      notes: draft.notes.trim(),
    }
    setBusy(true)
    try {
      const saved = await saveVehicle(vehicle)
      clear()
      router.push(`/fleet/${saved}`)
    } catch {
      setBusy(false)
    }
  }

  if (id && !existing)
    return (
      <Page>
        <EmptyState
          icon={TruckIcon}
          title={`Vehicle ${id} doesn't exist`}
          description="It may have been added in another browser, or the link has a typo."
          action={
            <Button asChild>
              <Link href={`/fleet?mode=table&fleet_q=${encodeURIComponent(raw ?? "")}`}>
                <Search /> Search vehicles
              </Link>
            </Button>
          }
        />
      </Page>
    )

  const sections: FormSection[] = [
    {
      id: "identity",
      title: "Identity & type",
      description: "What it is and how dispatchers recognise it.",
      complete: identityOk,
      children: (
        <>
          <fieldset>
            <legend className="mb-1.5 text-[13px] font-medium">Vehicle type</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Vehicle type">
              {TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={draft.type === t}
                  disabled={!!existing}
                  onClick={() => pickType(t)}
                  className={cn(
                    "flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-[12px] border p-3 text-[13px] font-medium transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60",
                    draft.type === t && "border-signal-ink bg-[color-mix(in_oklch,var(--signal)_12%,var(--surface))] hover:bg-[color-mix(in_oklch,var(--signal)_16%,var(--surface))]",
                  )}
                >
                  <VehicleGlyph type={t} className="size-6" />
                  {VEHICLE_TYPE_LABEL[t]}
                </button>
              ))}
            </div>
            {existing && <p className="mt-1.5 text-[12px] text-muted-foreground">The type sets the ID prefix, so it can&apos;t change after the vehicle is added.</p>}
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="v-model" label="Model" required error={err("model")}>
              <Input id="v-model" value={draft.model} onChange={(e) => set("model", e.target.value)} aria-invalid={!!err("model")} />
            </Field>
            <Field id="v-plate" label="Plate" required error={err("plate")} description={draft.home === "WH-NJ-N" ? "New Jersey commercial plate" : "New York commercial plate"}>
              <Input id="v-plate" value={draft.plate} onChange={(e) => set("plate", e.target.value.toUpperCase())} placeholder={draft.home === "WH-NJ-N" ? "XN000K" : "00000-PC"} className="num uppercase" aria-invalid={!!err("plate")} autoComplete="off" />
            </Field>
            <Field id="v-year" label="Model year" required error={err("year")}>
              <Input id="v-year" inputMode="numeric" value={draft.year} onChange={(e) => set("year", e.target.value.replace(/\D/g, "").slice(0, 4))} className="num" aria-invalid={!!err("year")} />
            </Field>
            <Field id="v-fuel" label="Fuel" required error={err("fuel")}>
              <Select value={draft.fuel} onValueChange={(v) => set("fuel", v as Fuel)} disabled={draft.type === "bike"}>
                <SelectTrigger id="v-fuel" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FUELS.map((x) => (
                    <SelectItem key={x} value={x}>
                      {x}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
        </>
      ),
    },
    {
      id: "capacity",
      title: "Capacity",
      description: "Limits the route planner checks loads against.",
      complete: capacityOk && !errors.temp,
      children: (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="v-kg" label="Payload" required error={err("capacity")}>
              <UnitInput id="v-kg" value={draft.capacity} onChange={(v) => set("capacity", v)} unit={wu} invalid={!!err("capacity")} />
            </Field>
            <Field id="v-m3" label="Volume" required error={err("volume")}>
              <UnitInput id="v-m3" value={draft.volume} onChange={(v) => set("volume", v)} unit="m³" invalid={!!err("volume")} />
            </Field>
            <Field id="v-pallets" label="Pallets" error={err("pallets")} description={draft.type === "bike" ? "Parcels only" : undefined}>
              <UnitInput id="v-pallets" value={draft.pallets} onChange={(v) => set("pallets", v)} unit="pallets" decimals={false} disabled={draft.type === "bike"} invalid={!!err("pallets")} />
            </Field>
          </div>
          {draft.type === "reefer" ? (
            <div className="rounded-[12px] border bg-surface-sunken/60 p-3.5">
              <p className="text-[13px] font-medium">Temperature range</p>
              <p className="text-[12px] text-muted-foreground">Readings outside this range for {10} minutes raise a temperature excursion.</p>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <Field id="v-tmin" label="Lowest" required>
                  <UnitInput id="v-tmin" value={draft.tempMin} onChange={(v) => set("tempMin", v)} unit="°C" invalid={!!err("temp")} />
                </Field>
                <Field id="v-tmax" label="Highest" required error={err("temp")}>
                  <UnitInput id="v-tmax" value={draft.tempMax} onChange={(v) => set("tempMax", v)} unit="°C" invalid={!!err("temp")} />
                </Field>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(
                  [
                    ["Chilled", "1", "4"],
                    ["Fresh produce", "2", "8"],
                    ["Frozen", "-22", "-16"],
                  ] as const
                ).map(([label, lo, hi]) => (
                  <button key={label} type="button" onClick={() => setDraft((d) => ({ ...d, tempMin: lo, tempMax: hi }))} className={cn("num h-8 rounded-full border px-3 text-[12px] hover:bg-accent", draft.tempMin === lo && draft.tempMax === hi && "border-signal-ink bg-signal text-on-signal hover:bg-signal")}>
                    {label} {lo}…{hi} °C
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-[12px] text-muted-foreground">Temperature control applies to reefer trucks only.</p>
          )}
        </>
      ),
    },
    {
      id: "home",
      title: "Home & assignment",
      description: "Where it parks overnight and starts its routes.",
      complete: !errors.odometer && !errors.oos,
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
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="v-odo" label="Odometer" required error={err("odometer")}>
              <UnitInput id="v-odo" value={draft.odometer} onChange={(v) => set("odometer", v)} unit={du} decimals={false} invalid={!!err("odometer")} />
            </Field>
          </div>
          <div className="rounded-[12px] border p-3.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <label htmlFor="v-oos" className="text-[13px] font-medium">
                  Out of service
                </label>
                <p className="text-[12px] text-muted-foreground">Takes it off the road: it can&apos;t be assigned and shows as Out of service everywhere.</p>
              </div>
              <Switch id="v-oos" checked={draft.outOfService} onCheckedChange={(c) => set("outOfService", c)} />
            </div>
            {draft.outOfService && (
              <Field id="v-oos-reason" label="Reason" required error={err("oos")} className="mt-3">
                <Input id="v-oos-reason" value={draft.oosReason} onChange={(e) => set("oosReason", e.target.value)} placeholder="Transmission failure — awaiting parts" aria-invalid={!!err("oos")} />
              </Field>
            )}
          </div>
        </>
      ),
    },
    {
      id: "docs",
      title: "Compliance documents",
      description: "An expired document blocks the vehicle from dispatch automatically.",
      complete: docsComplete && !anyExpired,
      children: (
        <ul className="space-y-3">
          {requiredDocs.map((k) => {
            const d = draft.docs[k] ?? defaultDoc(k)
            const st = d.expiresAt ? docStatus(d.expiresAt, now) : null
            return (
              <li key={k} className={cn("rounded-[12px] border p-3.5", st === "expired" && "border-critical-line/35 bg-critical-bg", st === "expiring" && "border-warning-line/35")}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[13.5px] font-semibold">{DOC_LABEL[k]}</p>
                  {st && <StatusBadge vocab="doc" status={st} label={st === "valid" ? "Valid" : expiryText(f, d.expiresAt!, now)} />}
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field id={`doc-${k}-no`} label="Number" required error={err(`doc-${k}`)}>
                    <Input id={`doc-${k}-no`} value={d.number} onChange={(e) => setDoc(k, { number: e.target.value.toUpperCase() })} placeholder={`${k.slice(0, 3).toUpperCase()}-000000`} className="num uppercase" aria-invalid={!!err(`doc-${k}`)} autoComplete="off" />
                  </Field>
                  <Field id={`doc-${k}-iss`} label="Issued">
                    <DateField id={`doc-${k}-iss`} value={d.issuedAt} onChange={(ms) => setDoc(k, { issuedAt: ms })} minutes={9 * 60} max={now} />
                  </Field>
                  <Field id={`doc-${k}-exp`} label="Expires" required>
                    <DateField id={`doc-${k}-exp`} value={d.expiresAt} onChange={(ms) => setDoc(k, { expiresAt: ms })} />
                  </Field>
                </div>
              </li>
            )
          })}
        </ul>
      ),
    },
    {
      id: "notes",
      title: "Notes",
      description: "Shown on the vehicle page and in the planner.",
      complete: true,
      children: (
        <Field id="v-notes" label="Notes for dispatchers" description="Lift gate, preferred areas, quirks.">
          <Textarea id="v-notes" value={draft.notes} onChange={(e) => set("notes", e.target.value)} rows={3} placeholder="Lift gate serviced last month. Preferred for Bronx runs." />
        </Field>
      ),
    },
  ]

  const homeName = WAREHOUSE_SITES.find((w) => w.code === draft.home)?.name

  return (
    <Page>
      <PageHeader
        id={id}
        title={existing ? `Edit ${existing.model}` : "Add vehicle"}
        description={existing ? "Changes apply everywhere at once: planner, dispatch board, live map." : "Register a vehicle so the planner can put it on routes."}
      />
      {!canWrite && <InlineAlert tone="warning" title="Read only">Your role can view vehicles but can&apos;t save changes.</InlineAlert>}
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
        submitLabel={busy ? "Saving…" : existing ? "Save changes" : "Add vehicle"}
        submitting={busy}
        onSubmit={submit}
        draftSavedAt={dirty ? savedAt : null}
        secondary={
          <Button variant="ghost" className="w-full" asChild>
            <Link href={existing ? `/fleet/${existing.id}` : "/fleet"}>Cancel</Link>
          </Button>
        }
        summary={
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-[13px] border bg-surface-sunken dot-grid">
                <VehicleGlyph type={draft.type} className="size-7" />
              </span>
              <div className="min-w-0">
                <p className="num font-semibold">{previewId}</p>
                <p className="truncate text-[13px] text-muted-foreground">{draft.model || "Untitled vehicle"}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge vocab="vehicle" status={previewStatus} live={false} />
              {plate && <span className="num rounded border px-1.5 text-[12px]">{plate}</span>}
            </div>
            <dl className="divide-y divide-dashed text-[13px]">
              {[
                ["Type", VEHICLE_TYPE_LABEL[draft.type]],
                ["Payload", kg > 0 ? f.weight(kg) : "—"],
                ["Volume", m3 > 0 ? `${f.number1(m3)} m³` : "—"],
                ["Pallets", draft.type === "bike" ? "Parcels only" : pallets > 0 ? String(pallets) : "—"],
                ...(draft.type === "reefer" && !errors.temp ? [["Range", `${f.temp(tMin)} to ${f.temp(tMax)}`]] : []),
                ["Home", homeName ?? "—"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 py-1.5">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="num text-end">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap gap-1.5">
              {docStates.map((d) => (d.status ? <StatusBadge key={d.kind} vocab="doc" status={d.status} label={DOC_LABEL[d.kind]} /> : null))}
            </div>
            {!id && <p className="text-[12px] text-faint-foreground">The ID is assigned when you save.</p>}
          </div>
        }
      />
    </Page>
  )
}
