"use client"

/**
 * Write functions for vehicles, drivers, maintenance and the driver app. Same path as `lib/api.ts`: applied
 * optimistically, confirmed after the mock latency, logged to the activity feed and offered back as Undo.
 */
import { write, activity, now, me, nextId } from "@/lib/api"
import { useData } from "@/lib/data/store"
import { useSettings } from "@/lib/settings"
import { makeFormatter } from "@/lib/format"
import type { Mutation } from "@/lib/data/mutations"
import type { ActivityEvent, ComplianceDocument, Driver, LngLat, MaintenanceRecord, Shipment, Vehicle, VehicleType } from "@/lib/domain/types"
import { DOC_LABEL, docsState } from "@/lib/data/selectors/ops"

const fmt = () => makeFormatter(useSettings.getState())

export const VEHICLE_PREFIX: Record<VehicleType, string> = { truck: "TRK-", van: "VAN-", reefer: "RFR-", bike: "BIKE-" }

/** The ID a new vehicle of this type will get (viewer-created records use the 90001 range). */
export function nextVehicleId(type: VehicleType) {
  const db = useData.getState().db
  return nextId(VEHICLE_PREFIX[type], db?.vehicles.map((v) => v.id) ?? [], 90001)
}

export function nextDriverId() {
  const db = useData.getState().db
  return nextId("DRV-", db?.drivers.map((d) => d.id) ?? [], 90001)
}

type Diff = NonNullable<ActivityEvent["diff"]>

function diffOf<T extends object>(prev: T, next: T, fields: Array<[keyof T, string, (v: T[keyof T]) => string]>): Diff {
  const out: Diff = []
  for (const [k, label, show] of fields) {
    const a = show(prev[k])
    const b = show(next[k])
    if (a !== b) out.push({ field: label, from: a || "—", to: b || "—" })
  }
  return out
}

// ── Vehicles ───────────────────────────────────────────────────────────────────────────────────────────────
export async function saveVehicle(input: Omit<Vehicle, "id"> & { id?: string }): Promise<string> {
  const db = useData.getState().db!
  const isNew = !input.id || !db.vehicles.some((v) => v.id === input.id)
  const id = input.id ?? nextVehicleId(input.type)
  const vehicle: Vehicle = { ...input, id }
  const prev = db.vehicles.find((v) => v.id === id)
  const f = fmt()
  const diff = prev
    ? diffOf<Vehicle>(prev, vehicle, [
        ["model", "Model", (v) => String(v)],
        ["plate", "Plate", (v) => String(v)],
        ["home", "Home", (v) => String(v)],
        ["capacityKg", "Payload", (v) => f.weight(Number(v))],
        ["fuel", "Fuel", (v) => String(v)],
        ["outOfService", "Service state", (v) => (v ? "Out of service" : "In service")],
      ])
    : undefined
  const blocked = docsState(vehicle.docs, now()).expired
  await write(
    [
      { t: "vehicle.upsert", at: now(), vehicle },
      activity("fleet", isNew ? "created" : "updated", { type: "vehicle", id }, isNew ? `Added ${id} · ${vehicle.model} to the fleet` : `Updated ${id}`, diff?.length ? diff : undefined),
    ],
    {
      success: isNew ? `${id} added to the fleet` : `${id} saved`,
      description: blocked.length ? `Blocked until the ${blocked.map((d) => DOC_LABEL[d.kind].toLowerCase()).join(" and ")} ${blocked.length === 1 ? "is" : "are"} replaced.` : isNew ? "It's available to the route planner now." : undefined,
      undo: !isNew,
    },
  )
  return id
}

/** Replaces one compliance document (same kind). Lifts a compliance block when no other document is expired. */
export function replaceVehicleDoc(v: Vehicle, doc: ComplianceDocument) {
  const before = docsState(v.docs, now()).expired
  const after = docsState([...v.docs.filter((d) => d.kind !== doc.kind), doc], now()).expired
  const lifts = before.length > 0 && after.length === 0
  const f = fmt()
  return write(
    [
      { t: "vehicle.doc", at: now(), id: v.id, doc },
      activity("fleet", "document replaced", { type: "vehicle", id: v.id }, `Replaced ${DOC_LABEL[doc.kind].toLowerCase()} on ${v.id} · valid to ${f.date(doc.expiresAt)}`, [
        { field: DOC_LABEL[doc.kind], from: v.docs.find((d) => d.kind === doc.kind)?.number ?? "—", to: doc.number },
      ]),
    ],
    { success: `${DOC_LABEL[doc.kind]} replaced`, description: lifts ? `${v.id} is no longer blocked and can be assigned to routes.` : `Valid until ${f.date(doc.expiresAt)}.`, undo: true },
  )
}

/** Books a maintenance slot. While it runs (and has a cost estimate) the vehicle shows In maintenance and can't take routes. */
export async function scheduleService(v: Vehicle, record: Omit<MaintenanceRecord, "id" | "vehicle">) {
  const db = useData.getState().db!
  const id = nextId("MNT-", db.maintenance.map((m) => m.id), 90001)
  const f = fmt()
  await write(
    [
      { t: "maintenance.create", at: now(), record: { ...record, id, vehicle: v.id } },
      activity("fleet", "service scheduled", { type: "vehicle", id: v.id }, `Booked ${record.title.toLowerCase()} for ${v.id} at ${record.vendor}`),
    ],
    { success: `Service booked for ${v.id}`, description: `${f.when(record.startAt, now())} · route assignment is blocked for that window.`, undo: true },
  )
  return id
}

// ── Drivers ────────────────────────────────────────────────────────────────────────────────────────────────
export async function saveDriver(input: Omit<Driver, "id"> & { id?: string }): Promise<string> {
  const db = useData.getState().db!
  const isNew = !input.id || !db.drivers.some((d) => d.id === input.id)
  const id = input.id ?? nextDriverId()
  const driver: Driver = { ...input, id }
  const prev = db.drivers.find((d) => d.id === id)
  const diff = prev
    ? diffOf<Driver>(prev, driver, [
        ["name", "Name", (v) => String(v)],
        ["phone", "Phone", (v) => String(v)],
        ["home", "Home", (v) => String(v)],
        ["licenseClass", "Licence class", (v) => String(v)],
        ["leave", "Leave", (v) => (v ? (v as Driver["leave"])!.reason : "")],
      ])
    : undefined
  const blocked = docsState(driver.docs, now()).expired
  await write(
    [
      { t: "driver.upsert", at: now(), driver },
      activity("drivers", isNew ? "created" : "updated", { type: "driver", id }, isNew ? `Added ${driver.name} (${id})` : `Updated ${driver.name} (${id})`, diff?.length ? diff : undefined),
    ],
    {
      success: isNew ? `${driver.name} added` : `${driver.name} saved`,
      description: blocked.length ? `Blocked from dispatch until the ${blocked.map((d) => DOC_LABEL[d.kind].toLowerCase()).join(" and ")} ${blocked.length === 1 ? "is" : "are"} replaced.` : isNew ? "Available for dispatch in their shift." : undefined,
      undo: !isNew,
    },
  )
  return id
}

export function replaceDriverDoc(d: Driver, doc: ComplianceDocument) {
  const before = docsState(d.docs, now()).expired
  const docs = [...d.docs.filter((x) => x.kind !== doc.kind), doc]
  const after = docsState(docs, now()).expired
  const lifts = before.length > 0 && after.length === 0
  const f = fmt()
  return write(
    [
      { t: "driver.upsert", at: now(), driver: { ...d, docs } },
      activity("drivers", "document replaced", { type: "driver", id: d.id }, `Replaced ${DOC_LABEL[doc.kind].toLowerCase()} for ${d.name} (${d.id}) · valid to ${f.date(doc.expiresAt)}`, [
        { field: DOC_LABEL[doc.kind], from: d.docs.find((x) => x.kind === doc.kind)?.number ?? "—", to: doc.number },
      ]),
    ],
    { success: `${DOC_LABEL[doc.kind]} replaced`, description: lifts ? `${d.name} is no longer blocked and can be dispatched.` : `Valid until ${f.date(doc.expiresAt)}.`, undo: true },
  )
}

// ── Driver app ─────────────────────────────────────────────────────────────────────────────────────────────
/** The driver tapped "Arrived": a shipment event (timeline, tracking page) and an activity row. */
export function logArrival(s: Shipment, driver: Driver, lngLat: LngLat) {
  const at = now()
  const list: Mutation[] = [
    { t: "shipment.event", at, id: s.id, event: { at, type: "arrived", label: `Driver arrived on site — ${driver.name}`, lngLat, actor: driver.id } },
    activity("shipments", "arrived", { type: "shipment", id: s.id }, `${driver.name} arrived for ${s.id}`),
  ]
  return write(list, { success: "Arrival logged", description: "Dispatch and the customer can see you're on site.", undo: true })
}

/** Break start/end from the driver app, logged for dispatch. */
export function logBreak(driver: Driver, vehicle: string | null, on: boolean) {
  return write([activity("drivers", on ? "break started" : "break ended", { type: "driver", id: driver.id }, `${driver.name} ${on ? "started a break" : "is back from break"}${vehicle ? ` on ${vehicle}` : ""}`)], {
    success: on ? "Break started" : "Back on duty",
    description: on ? "Dispatch can see you're on a break." : undefined,
  })
}

export { me }
