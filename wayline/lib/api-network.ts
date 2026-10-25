"use client"

/**
 * Write path for the network (warehouses, docks, clients, suppliers), the team and the settings audit trail.
 * Same contract as `lib/api.ts`: optimistic, confirmed after the mock latency, logged in the activity feed and
 * offered back as Undo where it makes sense. Swap these for real requests to go live.
 */
import { write, activity, now, me, nextId } from "@/lib/api"
import { useData } from "@/lib/data/store"
import { useSettings } from "@/lib/settings"
import { makeFormatter } from "@/lib/format"
import type { Mutation } from "@/lib/data/mutations"
import type { Client, DockAppointment, Product, RoleId, Supplier, User, Warehouse, WarehouseCode } from "@/lib/domain/types"
import { ROLES } from "@/lib/data/seed/catalog"
import { hashString } from "@/lib/data/seed/rng"

const fmt = () => makeFormatter(useSettings.getState())
const db = () => useData.getState().db!

// ── Docks ──────────────────────────────────────────────────────────────────────────────────────────────────
/** Moves an appointment to another door and/or time. The truck's arrival is re-planned for the new slot. */
export function rescheduleDock(a: DockAppointment, to: { at: number; dock: number }) {
  const f = fmt()
  const diff: NonNullable<Parameters<typeof activity>[4]> = []
  if (to.dock !== a.dock) diff.push({ field: "Dock", from: `Door ${a.dock}`, to: `Door ${to.dock}` })
  if (to.at !== a.at) diff.push({ field: "Slot", from: f.time(a.at), to: f.time(to.at) })
  const list: Mutation[] = [{ t: "dock.update", at: now(), id: a.id, patch: { at: to.at, dock: to.dock, arrivalOffset: null } }]
  // An inbound slot is the supplier's delivery promise: re-booking it moves the PO's expected time too, so the
  // late-inbound exception and the dock board agree.
  const po = a.ref.type === "po" ? db().pos.find((p) => p.id === a.ref.id) : undefined
  if (po && to.at !== a.at && !po.receipts.length) list.push({ t: "po.update", at: now(), id: po.id, patch: { expectedAt: to.at } })
  list.push(activity("warehouses", "rescheduled", { type: "warehouse", id: a.warehouse }, `Moved ${a.ref.id} to door ${to.dock} at ${f.time(to.at)}`, diff))
  return write(
    list,
    { success: `${a.ref.id} moved to door ${to.dock}, ${f.time(to.at)}`, description: a.kind === "inbound" ? `${a.carrier} gets the new slot by email (demo).` : "The driver app shows the new door.", undo: true },
  )
}

/** Records the truck at the door now (arrival offset from the slot start). */
export function checkInDock(a: DockAppointment) {
  const minutes = Math.round((now() - a.at) / 60_000)
  return write(
    [
      { t: "dock.update", at: now(), id: a.id, patch: { arrivalOffset: minutes } },
      activity("warehouses", "checked in", { type: "warehouse", id: a.warehouse }, `Checked in ${a.ref.id} at door ${a.dock}${minutes > 15 ? ` (${minutes} min late)` : ""}`),
    ],
    { success: `${a.ref.id} checked in at door ${a.dock}`, undo: true },
  )
}

// ── Warehouses, clients, suppliers ─────────────────────────────────────────────────────────────────────────
export async function saveWarehouse(w: Warehouse, isNew: boolean) {
  await write(
    [{ t: "warehouse.upsert", at: now(), warehouse: w }, activity("warehouses", isNew ? "created" : "updated", { type: "warehouse", id: w.code }, `${isNew ? "Added" : "Updated"} ${w.name} (${w.code})`)],
    { success: isNew ? `${w.name} added` : `${w.name} saved`, description: isNew ? "It's on the network map; stock it with a transfer or a purchase order." : undefined },
  )
  return w.code
}

/** A free warehouse code like WH-NJ-E for a new site. */
export function nextWarehouseCode(state: "NY" | "NJ", taken: string[]): WarehouseCode {
  for (const c of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
    const code = `WH-${state}-${c}`
    if (!taken.includes(code)) return code as WarehouseCode
  }
  return `WH-${state}-Z` as WarehouseCode
}

export async function saveClient(c: Omit<Client, "id"> & { id?: string }) {
  const isNew = !c.id
  const id = c.id ?? nextId("CLI-", db().clients.map((x) => x.id), 90001)
  const client: Client = { ...c, id }
  await write([{ t: "client.upsert", at: now(), client }, activity("partners", isNew ? "created" : "updated", { type: "client", id }, `${isNew ? "Added client" : "Updated"} ${client.name} (${id})`)], {
    success: isNew ? `${client.name} added` : `${client.name} saved`,
    description: isNew ? "Create their first order to bring the account to life." : undefined,
  })
  return id
}

export function updateClientSla(c: Client, slaTarget: number) {
  const f = fmt()
  return write(
    [
      { t: "client.upsert", at: now(), client: { ...c, slaTarget } },
      activity("partners", "updated", { type: "client", id: c.id }, `Changed the on-time SLA for ${c.name}`, [{ field: "On-time SLA", from: f.percent(c.slaTarget), to: f.percent(slaTarget) }]),
    ],
    { success: `SLA set to ${f.percent(slaTarget)}`, description: `${c.name}'s on-time target. Reports and exceptions use it from now on.`, undo: true },
  )
}

export async function saveSupplier(s: Omit<Supplier, "id"> & { id?: string }) {
  const isNew = !s.id
  const id = s.id ?? nextId("SUP-", db().suppliers.map((x) => x.id), 90001)
  const supplier: Supplier = { ...s, id }
  await write([{ t: "supplier.upsert", at: now(), supplier }, activity("partners", isNew ? "created" : "updated", { type: "supplier", id }, `${isNew ? "Added supplier" : "Updated"} ${supplier.name} (${id})`)], {
    success: isNew ? `${supplier.name} added` : `${supplier.name} saved`,
    description: isNew ? "Raise a purchase order to start the scorecard." : undefined,
  })
  return id
}

/** Applies an imported price list: new unit costs on the supplier's products (inventory value follows). */
export function applySupplierPrices(s: Supplier, changes: Array<{ product: Product; cost: number }>) {
  const f = fmt()
  const list: Mutation[] = changes.map((c) => ({ t: "product.upsert", at: now(), product: { ...c.product, cost: c.cost } }))
  list.push(
    activity(
      "partners",
      "imported prices",
      { type: "supplier", id: s.id },
      `Imported ${changes.length} unit cost${changes.length === 1 ? "" : "s"} from ${s.name}'s price list`,
      changes.slice(0, 6).map((c) => ({ field: c.product.sku, from: f.money(c.product.cost), to: f.money(c.cost) })),
    ),
  )
  return write(list, { success: `${changes.length} unit cost${changes.length === 1 ? "" : "s"} updated`, description: "Inventory value and margins use the new costs.", undo: true })
}

// ── Team ───────────────────────────────────────────────────────────────────────────────────────────────────
/** An invite that was withdrawn: suspended before the person ever signed in. */
export const isRevokedInvite = (u: User) => u.status === "suspended" && !u.lastActiveAt

export async function inviteUser(input: { name: string; email: string; role: RoleId; warehouses: WarehouseCode[] | "all"; title?: string; message?: string }) {
  const id = nextId("USR-", db().users.map((u) => u.id), 90001)
  const name = input.name.trim() || input.email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
  const user: User = {
    id,
    name,
    email: input.email.trim().toLowerCase(),
    role: input.role,
    title: input.title?.trim() || ROLES[input.role].label,
    warehouses: input.warehouses,
    status: "invited",
    lastActiveAt: 0,
    twoFactor: false,
    hue: hashString(name) % 360,
  }
  await write([{ t: "user.upsert", at: now(), user }, activity("settings", "invited", { type: "user", id }, `Invited ${user.email} as ${ROLES[user.role].label}`)], {
    success: `Invite sent to ${user.email}`,
    description: input.message ? "Your note is included in the email (demo — nothing is sent)." : "They join with the role and warehouse scope you chose (demo — nothing is sent).",
  })
  return id
}

export function resendInvite(u: User) {
  return write([activity("settings", "re-sent invite", { type: "user", id: u.id }, `Re-sent the invite to ${u.email}`)], { success: `Invite re-sent to ${u.email}`, description: "The link in the new email is valid for 7 days (demo)." })
}

/** The link an invite email carries: the user and a check value, so a guessed ID alone doesn't open it. */
export function inviteToken(u: Pick<User, "id" | "email">) {
  return `${u.id.toLowerCase()}.${hashString(`${u.id}|${u.email}`).toString(36)}`
}

/** The invited user a token belongs to, or null when it's malformed or doesn't match. */
export function userForInvite(users: User[], token: string): User | null {
  const id = token.split(".")[0]?.toUpperCase()
  const u = users.find((x) => x.id === id)
  return u && inviteToken(u) === token.toLowerCase() ? u : null
}

export function acceptInvite(u: User, name: string) {
  return write([{ t: "user.upsert", at: now(), user: { ...u, name, status: "active", lastActiveAt: now() } }, activity("settings", "joined", { type: "user", id: u.id }, `${name} accepted the invite and joined as ${ROLES[u.role].label}`)], { success: `Welcome to the team, ${name.split(" ")[0]}` })
}

export function revokeInvite(u: User) {
  return write([{ t: "user.upsert", at: now(), user: { ...u, status: "suspended" } }, activity("settings", "revoked invite", { type: "user", id: u.id }, `Revoked the invite for ${u.email}`)], {
    success: "Invite revoked",
    description: `The link sent to ${u.email} no longer works.`,
    undo: true,
  })
}

export function updateUser(u: User, patch: Partial<Pick<User, "role" | "warehouses" | "title" | "status" | "twoFactor">>) {
  const diff: Array<{ field: string; from: string; to: string }> = []
  const scope = (w: User["warehouses"]) => (w === "all" ? "All warehouses" : w.join(", "))
  if (patch.role && patch.role !== u.role) diff.push({ field: "Role", from: ROLES[u.role].label, to: ROLES[patch.role].label })
  if (patch.warehouses && scope(patch.warehouses) !== scope(u.warehouses)) diff.push({ field: "Warehouse scope", from: scope(u.warehouses), to: scope(patch.warehouses) })
  if (patch.title && patch.title !== u.title) diff.push({ field: "Title", from: u.title, to: patch.title })
  if (patch.status && patch.status !== u.status) diff.push({ field: "Status", from: u.status, to: patch.status })
  if (patch.twoFactor !== undefined && patch.twoFactor !== u.twoFactor) diff.push({ field: "Two-factor", from: u.twoFactor ? "On" : "Off", to: patch.twoFactor ? "On" : "Off" })
  if (!diff.length) return Promise.resolve()
  const action = patch.status === "suspended" ? "suspended" : patch.status === "active" && u.status === "suspended" ? "reactivated" : patch.twoFactor === false ? "reset two-factor" : "updated"
  return write([{ t: "user.upsert", at: now(), user: { ...u, ...patch } }, activity("settings", action, { type: "user", id: u.id }, `${action[0].toUpperCase()}${action.slice(1)} ${u.name}`, diff)], {
    success: action === "suspended" ? `${u.name} suspended` : action === "reactivated" ? `${u.name} reactivated` : action === "reset two-factor" ? `Two-factor reset for ${u.name}` : `${u.name} updated`,
    description: action === "suspended" ? "Their sessions were signed out." : action === "reset two-factor" ? "They set it up again at their next sign-in." : undefined,
    undo: true,
  })
}

// ── Settings audit trail ───────────────────────────────────────────────────────────────────────────────────
/** Writes a settings change to the activity log (the setting itself lives in `useSettings`). */
export function logSettingChange(field: string, from: string, to: string) {
  if (from === to) return Promise.resolve()
  return write([activity("settings", "updated", { type: "user", id: me() }, `Changed ${field.charAt(0).toLowerCase()}${field.slice(1)}`, [{ field, from, to }])], { silent: true })
}

export function logPermissionChange(role: RoleId, resource: string, action: string, value: boolean) {
  return write([activity("settings", value ? "granted" : "revoked", { type: "user", id: me() }, `${value ? "Granted" : "Revoked"} ${action} on ${resource} for ${ROLES[role].label}`, [{ field: `${ROLES[role].label} · ${resource} · ${action}`, from: value ? "Off" : "On", to: value ? "On" : "Off" }])], { silent: true })
}

export function logIntegration(name: string, connected: boolean) {
  return write([activity("settings", connected ? "connected" : "disconnected", { type: "user", id: me() }, `${connected ? "Connected" : "Disconnected"} ${name} (demo)`)], {
    success: connected ? `${name} connected` : `${name} disconnected`,
    description: connected ? "Demo connection — no data leaves this browser." : "Sync stopped. Reconnect any time.",
  })
}

export function logReportScheduled(name: string, frequency: string, recipients: number) {
  return write([activity("system", "scheduled", { type: "user", id: me() }, `Scheduled “${name}” ${frequency.toLowerCase()} to ${recipients} recipient${recipients === 1 ? "" : "s"}`)], { silent: true })
}

/** A test message through the notification pipeline (in-app + the channels the viewer enabled). */
export function sendTestNotification(channels: string[]) {
  return write([activity("system", "test notification", { type: "user", id: me() }, `Sent a test notification (${channels.join(", ") || "in-app"})`)], { silent: true })
}

export { me, now }
