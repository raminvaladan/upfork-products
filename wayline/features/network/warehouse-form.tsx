"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { Plus, Search, Trash2, Warehouse as WarehouseIcon } from "lucide-react"
import { Page, PageHeader, useCrumbs } from "@/components/system/page"
import { FormPage, Field, useDraft, type FormSection } from "@/components/system/form-page"
import { EmptyState, InlineAlert } from "@/components/system/states"
import { RouteMap } from "@/components/map/route-map"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { canonical } from "@/lib/domain/ids"
import { ROLES } from "@/lib/data/seed/catalog"
import type { LngLat } from "@/lib/data/network"
import type { Warehouse, Zone, ZoneKind } from "@/lib/domain/types"
import { nextWarehouseCode, saveWarehouse } from "@/lib/api-network"
import { cn } from "@/lib/utils"

const KINDS: Array<{ value: ZoneKind; label: string }> = [
  { value: "ambient", label: "Ambient" },
  { value: "chilled", label: "Chilled / frozen" },
  { value: "bulk", label: "Bulk" },
  { value: "pick", label: "Pick face" },
  { value: "staging", label: "Cross-dock lanes" },
  { value: "returns", label: "Returns" },
]

/** Industrial areas a new site can sit in (the map pin), plus "keep current" for edits. */
const LOCATIONS: Array<{ id: string; label: string; state: "NY" | "NJ"; city: string; zip: string; lngLat: LngLat }> = [
  { id: "secaucus", label: "Secaucus · Meadowlands", state: "NJ", city: "Secaucus", zip: "07094", lngLat: [-74.0757, 40.7895] },
  { id: "elizabeth", label: "Elizabeth · port district", state: "NJ", city: "Elizabeth", zip: "07201", lngLat: [-74.183, 40.656] },
  { id: "kearny", label: "Kearny · South Kearny", state: "NJ", city: "Kearny", zip: "07032", lngLat: [-74.124, 40.74] },
  { id: "carteret", label: "Carteret · Turnpike exit 12", state: "NJ", city: "Carteret", zip: "07008", lngLat: [-74.228, 40.58] },
  { id: "maspeth", label: "Maspeth · industrial zone", state: "NY", city: "Maspeth", zip: "11378", lngLat: [-73.911, 40.724] },
  { id: "redhook", label: "Red Hook · waterfront", state: "NY", city: "Brooklyn", zip: "11231", lngLat: [-74.011, 40.675] },
  { id: "lic", label: "Long Island City · Sunnyside yard", state: "NY", city: "Long Island City", zip: "11101", lngLat: [-73.94, 40.745] },
  { id: "bloomfield", label: "Staten Island · Bloomfield", state: "NY", city: "Staten Island", zip: "10314", lngLat: [-74.185, 40.62] },
  { id: "yonkers", label: "Yonkers · Saw Mill River", state: "NY", city: "Yonkers", zip: "10701", lngLat: [-73.896, 40.938] },
]

interface Draft {
  name: string
  short: string
  state: "NY" | "NJ"
  street: string
  city: string
  zip: string
  location: string
  lngLat: LngLat | null
  docks: number
  zones: Zone[]
  managerId: string
  phone: string
  hours: string
}

const blank = (): Draft => ({
  name: "",
  short: "",
  state: "NJ",
  street: "",
  city: "",
  zip: "",
  location: "",
  lngLat: null,
  docks: 8,
  zones: [
    { id: "A", name: "Ambient A", kind: "ambient", aisles: 8, bays: 20, levels: 5 },
    { id: "B", name: "Pick face", kind: "pick", aisles: 6, bays: 20, levels: 4 },
  ],
  managerId: "",
  phone: "",
  hours: "05:00–22:00, Mon–Sat",
})

const fromWarehouse = (w: Warehouse): Draft => ({
  name: w.name,
  short: w.short,
  state: w.state,
  street: w.street,
  city: w.city,
  zip: w.zip,
  location: "current",
  lngLat: w.lngLat,
  docks: w.docks,
  zones: w.zones.map((z) => ({ ...z })),
  managerId: w.managerId,
  phone: w.phone,
  hours: w.hours,
})

const positionsOf = (zones: Zone[]) => zones.reduce((a, z) => a + Math.max(0, z.aisles) * Math.max(0, z.bays) * Math.max(0, z.levels), 0)

export function WarehouseForm({ id: raw }: { id?: string }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const router = useRouter()
  const code = raw ? canonical(raw) : null
  const existing = code ? db.warehouses.find((w) => w.code === code) : undefined
  const isNew = !raw
  const can = useCan("Warehouses", isNew ? "create" : "write")
  useCrumbs(isNew ? [{ label: "Warehouses", href: "/warehouses" }, { label: "Add warehouse" }] : [{ label: "Warehouses", href: "/warehouses" }, { label: existing?.name ?? code ?? "", href: `/warehouses/${code}` }, { label: "Edit" }])
  const initial = useMemo(() => (existing ? fromWarehouse(existing) : blank()), [existing])
  const [d, setD] = useState<Draft>(initial)
  const [touched, setTouched] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const dirty = JSON.stringify(d) !== JSON.stringify(initial)
  const draft = useDraft(`warehouse:${code ?? "new"}`, d, dirty)
  const [restorable, setRestorable] = useState<Draft | null>(null)
  useEffect(() => {
    const saved = draft.load()
    if (saved && JSON.stringify(saved) !== JSON.stringify(initial)) setRestorable(saved)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (raw && !existing)
    return (
      <Page>
        <EmptyState icon={WarehouseIcon} title={`Warehouse ${code} doesn't exist`} description="There's nothing to edit at this address." action={<Button asChild><Link href="/warehouses"><Search /> All warehouses</Link></Button>} />
      </Page>
    )

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }))
  const setZone = (i: number, patch: Partial<Zone>) => setD((x) => ({ ...x, zones: x.zones.map((z, j) => (j === i ? { ...z, ...patch } : z)) }))
  const taken = db.warehouses.map((w) => w.code)
  const newCode = existing?.code ?? nextWarehouseCode(d.state, taken)
  const positions = positionsOf(d.zones)
  const managers = db.users.filter((u) => u.status === "active" && (u.role === "warehouse" || u.role === "ops_manager" || u.role === "admin" || u.role === "dispatcher"))

  const errors: Array<{ section: string; message: string; field: string }> = []
  if (d.name.trim().length < 3) errors.push({ section: "identity", field: "name", message: "Give the site a name (at least 3 characters)." })
  if (!d.short.trim()) errors.push({ section: "identity", field: "short", message: "Add a short name for maps and chips." })
  if (!d.street.trim()) errors.push({ section: "location", field: "street", message: "Add the street address." })
  if (!d.city.trim()) errors.push({ section: "location", field: "city", message: "Add the city." })
  if (!/^\d{5}$/.test(d.zip)) errors.push({ section: "location", field: "zip", message: "ZIP codes are 5 digits." })
  if (!d.lngLat) errors.push({ section: "location", field: "location", message: "Choose where the site is on the map." })
  if (!d.zones.length || positions <= 0) errors.push({ section: "capacity", field: "zones", message: "Add at least one zone with racking." })
  d.zones.forEach((z, i) => {
    if (!z.name.trim()) errors.push({ section: "capacity", field: `zone-${i}`, message: `Zone ${z.id} needs a name.` })
    if (z.aisles < 1 || z.aisles > 40 || z.bays < 1 || z.bays > 60 || z.levels < 1 || z.levels > 8) errors.push({ section: "capacity", field: `zone-${i}`, message: `Zone ${z.id}: 1–40 aisles, 1–60 bays, 1–8 levels.` })
  })
  if (d.docks < 1 || d.docks > 40) errors.push({ section: "capacity", field: "docks", message: "Doors must be between 1 and 40." })
  if (!d.managerId) errors.push({ section: "operations", field: "manager", message: "Choose a site manager." })
  const err = (field: string) => (touched ? errors.find((e) => e.field === field)?.message : undefined)

  const submit = async () => {
    setTouched(true)
    if (errors.length || !can) return
    setSubmitting(true)
    const w: Warehouse = {
      code: newCode,
      name: d.name.trim(),
      short: d.short.trim(),
      street: d.street.trim(),
      city: d.city.trim(),
      state: d.state,
      zip: d.zip,
      lngLat: d.lngLat!,
      positions,
      clientPallets: existing?.clientPallets ?? 0,
      docks: d.docks,
      zones: d.zones.map((z) => ({ ...z, name: z.name.trim() })),
      managerId: d.managerId,
      phone: d.phone.trim(),
      hours: d.hours.trim(),
      openedAt: existing?.openedAt ?? now,
    }
    try {
      await saveWarehouse(w, isNew)
      draft.clear()
      router.push(`/warehouses/${w.code}`)
    } catch {
      setSubmitting(false)
    }
  }

  const sections: FormSection[] = [
    {
      id: "identity",
      title: "Identity",
      description: "How the site appears on maps, chips and labels.",
      complete: d.name.trim().length >= 3 && !!d.short.trim(),
      children: (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="wh-name" label="Name" required error={err("name")} className="sm:col-span-2">
            <Input id="wh-name" value={d.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Secaucus Distribution Center" autoComplete="off" aria-invalid={!!err("name")} />
          </Field>
          <Field id="wh-short" label="Short name" required description="One word, shown on map pins." error={err("short")}>
            <Input id="wh-short" value={d.short} onChange={(e) => set("short", e.target.value)} placeholder="e.g. Secaucus" maxLength={16} aria-invalid={!!err("short")} />
          </Field>
          <Field id="wh-code" label="Code" description={isNew ? "Assigned from the state; it can't change later." : "Codes can't change once records reference them."}>
            <Input id="wh-code" value={newCode} readOnly className="num bg-surface-sunken" />
          </Field>
        </div>
      ),
    },
    {
      id: "location",
      title: "Location",
      description: "Street address and the pin dispatchers see on the map.",
      complete: !!d.street.trim() && !!d.city.trim() && /^\d{5}$/.test(d.zip) && !!d.lngLat,
      children: (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="wh-loc" label="Area" required error={err("location")} className="sm:col-span-2" description={isNew ? "Picking an area fills the city, ZIP and state." : undefined}>
            <Select
              value={d.location || undefined}
              onValueChange={(v) => {
                const l = LOCATIONS.find((x) => x.id === v)
                if (!l) return set("location", v)
                setD((x) => ({ ...x, location: v, lngLat: l.lngLat, city: x.city || l.city, zip: x.zip || l.zip, state: isNew ? l.state : x.state }))
              }}
            >
              <SelectTrigger id="wh-loc" className="w-full" aria-invalid={!!err("location")}>
                <SelectValue placeholder="Choose an industrial area" />
              </SelectTrigger>
              <SelectContent>
                {existing && (
                  <SelectGroup>
                    <SelectItem value="current">Keep the current pin</SelectItem>
                  </SelectGroup>
                )}
                {(["NJ", "NY"] as const).map((st) => (
                  <SelectGroup key={st}>
                    <SelectLabel>{st === "NJ" ? "New Jersey" : "New York"}</SelectLabel>
                    {LOCATIONS.filter((l) => l.state === st).map((l) => (
                      <SelectItem key={l.id} value={l.id}>
                        {l.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id="wh-street" label="Street" required error={err("street")} className="sm:col-span-2">
            <Input id="wh-street" value={d.street} onChange={(e) => set("street", e.target.value)} placeholder="e.g. 500 Meadowlands Pkwy" autoComplete="street-address" aria-invalid={!!err("street")} />
          </Field>
          <Field id="wh-city" label="City" required error={err("city")}>
            <Input id="wh-city" value={d.city} onChange={(e) => set("city", e.target.value)} autoComplete="address-level2" aria-invalid={!!err("city")} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field id="wh-state" label="State">
              <Select value={d.state} onValueChange={(v) => set("state", v as "NY" | "NJ")} disabled={!isNew}>
                <SelectTrigger id="wh-state" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NJ">NJ</SelectItem>
                  <SelectItem value="NY">NY</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field id="wh-zip" label="ZIP" required error={err("zip")}>
              <Input id="wh-zip" value={d.zip} onChange={(e) => set("zip", e.target.value.replace(/\D/g, "").slice(0, 5))} inputMode="numeric" className="num" autoComplete="postal-code" aria-invalid={!!err("zip")} />
            </Field>
          </div>
          {d.lngLat && (
            <div className="overflow-hidden rounded-[12px] border sm:col-span-2">
              <RouteMap className="h-[200px]" lines={[]} points={[{ id: "site", lngLat: d.lngLat, kind: "warehouse", label: d.short || "New site" }]} padding={80} label={`Map pin for ${d.name || "the new warehouse"}`} />
            </div>
          )}
        </div>
      ),
    },
    {
      id: "capacity",
      title: "Racking & doors",
      description: "Zones generate the floor plan: aisles × bays × levels = pallet positions.",
      complete: positions > 0 && d.docks >= 1 && d.zones.every((z) => z.name.trim()),
      children: (
        <div className="space-y-4">
          <div className="space-y-3">
            {d.zones.map((z, i) => (
              <fieldset key={i} className="rounded-[12px] border bg-surface-sunken/50 p-3">
                <legend className="sr-only">Zone {z.id}</legend>
                <div className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-end gap-3">
                  <Field id={`z-id-${i}`} label="Zone">
                    <Input id={`z-id-${i}`} value={z.id} onChange={(e) => setZone(i, { id: e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 1) })} className="num text-center" maxLength={1} />
                  </Field>
                  <Field id={`z-name-${i}`} label="Name" error={err(`zone-${i}`)}>
                    <Input id={`z-name-${i}`} value={z.name} onChange={(e) => setZone(i, { name: e.target.value })} />
                  </Field>
                  <Button type="button" variant="ghost" size="icon" aria-label={`Remove zone ${z.id}`} disabled={d.zones.length === 1} onClick={() => set("zones", d.zones.filter((_, j) => j !== i))}>
                    <Trash2 />
                  </Button>
                </div>
                <div className="mt-3 grid grid-cols-3 items-end gap-3 sm:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]">
                  <Field id={`z-kind-${i}`} label="Kind" className="col-span-3 sm:col-span-1">
                    <Select value={z.kind} onValueChange={(v) => setZone(i, { kind: v as ZoneKind })}>
                      <SelectTrigger id={`z-kind-${i}`} className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {KINDS.map((k) => (
                          <SelectItem key={k.value} value={k.value}>
                            {k.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  {(["aisles", "bays", "levels"] as const).map((k) => (
                    <Field key={k} id={`z-${k}-${i}`} label={k[0].toUpperCase() + k.slice(1)}>
                      <Input id={`z-${k}-${i}`} type="number" inputMode="numeric" min={1} value={z[k]} onChange={(e) => setZone(i, { [k]: Math.max(0, Math.round(Number(e.target.value) || 0)) })} className="num" />
                    </Field>
                  ))}
                </div>
                <p className="num mt-2 text-[12px] text-muted-foreground">= {f.number(Math.max(0, z.aisles * z.bays * z.levels))} positions</p>
              </fieldset>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const used = new Set(d.zones.map((z) => z.id))
                const id = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].find((c) => !used.has(c)) ?? "Z"
                set("zones", [...d.zones, { id, name: `Zone ${id}`, kind: "ambient", aisles: 6, bays: 20, levels: 5 }])
              }}
            >
              <Plus /> Add zone
            </Button>
            <p className="text-[13px]">
              Total <span className="num font-semibold">{f.number(positions)}</span> pallet positions
            </p>
          </div>
          <p className={cn("text-[12px]", err("zones") ? "font-medium text-critical-fg" : "text-muted-foreground")}>{err("zones") ?? "Bins are coded zone-aisle-bay-level (A-03-12-2), so receiving and the floor plan line up."}</p>
          <Field id="wh-docks" label="Dock doors" required description="The first half receive inbound trucks, the rest load outbound." error={err("docks")} className="max-w-[220px]">
            <Input id="wh-docks" type="number" inputMode="numeric" min={1} max={40} value={d.docks} onChange={(e) => set("docks", Math.round(Number(e.target.value) || 0))} className="num" aria-invalid={!!err("docks")} />
          </Field>
        </div>
      ),
    },
    {
      id: "operations",
      title: "Operations",
      description: "Who runs the site and when it's open.",
      complete: !!d.managerId,
      children: (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="wh-manager" label="Site manager" required error={err("manager")} className="sm:col-span-2">
            <Select value={d.managerId || undefined} onValueChange={(v) => set("managerId", v)}>
              <SelectTrigger id="wh-manager" className="w-full" aria-invalid={!!err("manager")}>
                <SelectValue placeholder="Choose a teammate" />
              </SelectTrigger>
              <SelectContent>
                {managers.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name} · {ROLES[u.role].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id="wh-phone" label="Phone">
            <Input id="wh-phone" value={d.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+1 (201) 555-0100" inputMode="tel" autoComplete="tel" className="num" />
          </Field>
          <Field id="wh-hours" label="Opening hours">
            <Input id="wh-hours" value={d.hours} onChange={(e) => set("hours", e.target.value)} />
          </Field>
        </div>
      ),
    },
  ]

  const manager = db.users.find((u) => u.id === d.managerId)
  return (
    <Page>
      <PageHeader title={isNew ? "Add warehouse" : `Edit ${existing!.name}`} description={isNew ? "A new site joins the network map, the dock schedule and the transfer lanes." : "Changes apply everywhere the site appears."} />
      {!can && <InlineAlert tone="info" title="Read-only">Your role can&apos;t {isNew ? "add" : "edit"} warehouses. Ask an admin or switch role from the user menu (Sign in as…).</InlineAlert>}
      {restorable && (
        <InlineAlert
          tone="info"
          title="You have an unsaved draft"
          action={
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => (draft.clear(), setRestorable(null))}>
                Discard
              </Button>
              <Button size="sm" onClick={() => (setD(restorable), setRestorable(null))}>
                Restore
              </Button>
            </div>
          }
        >
          Saved in this browser from your last visit.
        </InlineAlert>
      )}
      <FormPage
        sections={sections}
        summary={
          <div className="space-y-3 text-[13px]">
            <div className="flex items-start gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border bg-surface-sunken">
                <WarehouseIcon className="size-4.5 text-muted-foreground" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold">{d.name || "Untitled site"}</p>
                <p className="num text-[12px] text-muted-foreground">{newCode}</p>
              </div>
            </div>
            <p className="text-muted-foreground">{[d.street, d.city, d.state, d.zip].filter(Boolean).join(", ") || "No address yet"}</p>
            <dl className="grid grid-cols-3 gap-2 border-t pt-3">
              <div>
                <dt className="text-[12px] text-muted-foreground">Positions</dt>
                <dd className="num font-semibold">{f.number(positions)}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-muted-foreground">Zones</dt>
                <dd className="num font-semibold">{d.zones.length}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-muted-foreground">Doors</dt>
                <dd className="num font-semibold">{d.docks}</dd>
              </div>
            </dl>
            <p className="text-[12px] text-muted-foreground">Manager: {manager?.name ?? "not chosen"}</p>
          </div>
        }
        readiness={[
          { ok: d.name.trim().length >= 3 && !!d.short.trim(), label: "Name and code", hint: newCode },
          { ok: !!d.street.trim() && /^\d{5}$/.test(d.zip), label: "Street address" },
          { ok: !!d.lngLat, label: "Pinned on the map" },
          { ok: positions > 0, label: "Racking defined", hint: `${f.number(positions)} pallet positions` },
          { ok: d.docks >= 1, label: "Dock doors" },
          { ok: !!d.managerId, label: "Site manager" },
        ]}
        submitLabel={isNew ? "Add warehouse" : "Save changes"}
        onSubmit={submit}
        submitting={submitting || !can}
        draftSavedAt={draft.savedAt}
        errors={touched ? errors.map(({ section, message }) => ({ section, message })) : []}
        secondary={
          <Button variant="ghost" className="w-full" asChild>
            <Link href={isNew ? "/warehouses" : `/warehouses/${code}`}>Cancel</Link>
          </Button>
        }
      />
    </Page>
  )
}
