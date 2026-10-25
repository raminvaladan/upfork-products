/**
 * Builds the whole demo company for a given "now": 75 days of history, today's live operation and the next few
 * days of plans. Deterministic (fixed seed), relationally valid (see tests/seed.test.ts) and anchored to `now`,
 * so relative labels and absolute dates always agree and the demo never looks stale.
 */
import type {
  ActivityEvent,
  Client,
  ComplianceDocument,
  DelayEvent,
  Driver,
  MaintenanceRecord,
  Order,
  OrderLine,
  OrderSource,
  Package,
  Product,
  Route,
  RouteStop,
  ServiceLevel,
  Shipment,
  Supplier,
  TemperatureLog,
  User,
  Vehicle,
  Warehouse,
  Zone,
} from "@/lib/domain/types"
import type { OrderStatus } from "@/lib/domain/status"
import { orderId, routeId, shipmentId, trackingCode } from "@/lib/domain/ids"
import {
  DELIVERY_SITES,
  ROUTE_TEMPLATES,
  SITE_BY_ID,
  WAREHOUSE_BY_CODE,
  WAREHOUSE_SITES,
  type DeliverySite,
  type LngLat,
  type WarehouseCode,
} from "@/lib/data/network"
import { distance, ROAD_FACTOR } from "@/lib/geo/geo"
import { DAY, HOUR, MINUTE, atLocal, dayStart, zoned, DEFAULT_TZ } from "@/lib/data/time"
import { planTimeline } from "@/lib/data/sim/timeline"
import type { DB } from "@/lib/data/db-types"
import legsFile from "@/data/legs.json"
import { createRng, hashString, type Rng } from "./rng"
import {
  CATEGORIES,
  CLIENTS,
  DORMANT_CLIENT,
  DRIVER_NAMES,
  LANGUAGES,
  PRODUCT_CATALOG,
  SUPPLIERS,
  USERS,
  VEHICLES,
} from "./catalog"
import { simulateStock } from "./stock"

type LegRow = [number, number, Array<[number, number, string]>]
const LEGS = legsFile as unknown as {
  routes: Record<string, LegRow[]>
  pairs: Record<string, [number, number]>
  lanes: Record<string, [number, number]>
}

export const SEED = 20261025
export const HISTORY_DAYS = 75
/** NYC traffic on top of free-flow routing times. */
export const TRAFFIC_FACTOR = { driving: 1.45, bike: 1.0 } as const

const STORY = {
  delayedVehicle: "TRK-208",
  failedVehicle: "VAN-016",
  excursionVehicle: "RFR-301",
  blockedVehicle: "TRK-211",
  expiringVehicle: "VAN-017",
  maintenanceVehicle: "TRK-212",
  outOfServiceVehicle: "VAN-022",
  blockedDriver: "DRV-019",
  leaveDrivers: ["DRV-031", "DRV-033"],
  outOfStock: [
    { sku: "ELC-1001", warehouse: "WH-NY-K" as WarehouseCode },
    { sku: "GRC-1001", warehouse: "WH-NY-B" as WarehouseCode },
  ],
  shortPoSupplier: "SUP-1003",
  discrepancy: { sku: "HOM-1007", warehouse: "WH-NJ-N" as WarehouseCode, missing: 3 },
  fullWarehouse: "WH-NY-Q" as WarehouseCode,
}
export { STORY }

const SERVICE_FEE: Record<ServiceLevel, number> = { same_day: 85, next_day: 45, standard: 28, scheduled: 55 }
const FAIL_REASONS = ["Customer not available", "Business closed", "Access restricted", "Address incomplete", "Refused by recipient"]

const email = (name: string, domain: string) =>
  `${name.toLowerCase().replace(/^dr\.\s*/, "").replace(/[^a-z\s]/g, "").trim().replace(/\s+/g, ".")}@${domain}`
const domainOf = (company: string) => company.toLowerCase().replace(/&/g, "and").replace(/[^a-z]/g, "") + ".example"
const phone = (rng: Rng) => `+1 (${rng.pick(["212", "718", "646", "347", "201", "973", "914", "516"])}) 555-01${String(rng.int(0, 99)).padStart(2, "0")}`

export function generateDb(now: number, tz = DEFAULT_TZ): DB {
  const rng = createRng(SEED)
  const today = dayStart(now, tz)
  const dayCache = new Map<number, number>()
  const dayAt = (d: number) => {
    let v = dayCache.get(d)
    if (v === undefined) dayCache.set(d, (v = dayStart(today + d * DAY + 12 * HOUR, tz)))
    return v
  }
  const local = (d: number, minutes: number) => atLocal(dayAt(d), minutes, tz)

  // ── People & places ────────────────────────────────────────────────────────────────────────────────────
  const users: User[] = USERS.map(([id, name, role, title, warehouses, status, twoFactor], i) => ({
    id,
    name,
    email: email(name, "wayline.example"),
    role,
    title,
    warehouses,
    status,
    twoFactor,
    lastActiveAt: status === "invited" ? 0 : now - (i === 0 ? 0 : rng.int(3, 60 * 30)) * MINUTE,
    hue: (hashString(name) % 360),
  }))

  const ZONES: Record<WarehouseCode, Zone[]> = {
    "WH-NY-B": [
      { id: "A", name: "Ambient A", kind: "ambient", aisles: 10, bays: 24, levels: 5 },
      { id: "B", name: "Ambient B", kind: "ambient", aisles: 10, bays: 24, levels: 5 },
      { id: "C", name: "Chilled", kind: "chilled", aisles: 6, bays: 20, levels: 5 },
      { id: "D", name: "Bulk", kind: "bulk", aisles: 8, bays: 20, levels: 5 },
      { id: "E", name: "Pick face", kind: "pick", aisles: 10, bays: 20, levels: 4 },
      { id: "R", name: "Returns", kind: "returns", aisles: 2, bays: 20, levels: 5 },
    ],
    "WH-NJ-N": [
      { id: "A", name: "Ambient A", kind: "ambient", aisles: 12, bays: 25, levels: 5 },
      { id: "B", name: "Ambient B", kind: "ambient", aisles: 12, bays: 25, levels: 5 },
      { id: "C", name: "Bulk", kind: "bulk", aisles: 10, bays: 24, levels: 5 },
      { id: "D", name: "Pick face", kind: "pick", aisles: 10, bays: 20, levels: 5 },
      { id: "F", name: "Frozen", kind: "chilled", aisles: 4, bays: 20, levels: 5 },
      { id: "R", name: "Returns", kind: "returns", aisles: 4, bays: 20, levels: 5 },
    ],
    "WH-NY-K": [
      { id: "A", name: "Ambient A", kind: "ambient", aisles: 8, bays: 20, levels: 5 },
      { id: "B", name: "Ambient B", kind: "ambient", aisles: 8, bays: 20, levels: 5 },
      { id: "C", name: "Pick face", kind: "pick", aisles: 8, bays: 20, levels: 5 },
      { id: "D", name: "Chilled", kind: "chilled", aisles: 4, bays: 20, levels: 5 },
      { id: "R", name: "Returns", kind: "returns", aisles: 4, bays: 20, levels: 5 },
    ],
    "WH-NY-Q": [
      { id: "X", name: "Cross-dock lanes", kind: "staging", aisles: 6, bays: 20, levels: 4 },
      { id: "A", name: "Ambient A", kind: "ambient", aisles: 6, bays: 20, levels: 5 },
      { id: "B", name: "Ambient B", kind: "ambient", aisles: 6, bays: 20, levels: 5 },
      { id: "C", name: "Chilled", kind: "chilled", aisles: 4, bays: 20, levels: 5 },
      { id: "D", name: "Bulk", kind: "bulk", aisles: 4, bays: 16, levels: 5 },
    ],
  }
  const MANAGERS: Record<WarehouseCode, string> = { "WH-NY-B": "USR-05", "WH-NJ-N": "USR-10", "WH-NY-K": "USR-03", "WH-NY-Q": "USR-06" }
  const warehouses: Warehouse[] = WAREHOUSE_SITES.map((w, i) => ({
    code: w.code,
    name: w.name,
    short: w.short,
    street: w.street,
    city: w.city,
    state: w.state,
    zip: w.zip,
    lngLat: w.lngLat,
    positions: w.positions,
    clientPallets: 0, // calibrated after stock is simulated
    docks: w.docks,
    zones: ZONES[w.code],
    managerId: MANAGERS[w.code] === "USR-10" ? "USR-02" : MANAGERS[w.code],
    phone: ["+1 (718) 555-0142", "+1 (973) 555-0188", "+1 (718) 555-0117", "+1 (718) 555-0163"][i],
    hours: w.code === "WH-NY-Q" ? "24 hours, Mon–Sat" : "05:00–22:00, Mon–Sat",
    openedAt: today - (900 + i * 210) * DAY,
  }))

  const doc = (id: string, kind: ComplianceDocument["kind"], expiresInDays: number, years = 1): ComplianceDocument => ({
    id,
    kind,
    number: `${kind.slice(0, 3).toUpperCase()}-${String(hashString(id) % 900000 + 100000)}`,
    issuedAt: today + (expiresInDays - 365 * years) * DAY,
    expiresAt: today + expiresInDays * DAY + 9 * HOUR,
  })

  const vehicles: Vehicle[] = VEHICLES.map(([id, type, model, fuel, kg, m3, pallets, home, year]) => {
    const r = rng.fork(hashString(id))
    const ny = home !== "WH-NJ-N"
    const plate = type === "bike" ? `EB-${r.int(1000, 9999)}` : ny ? `${r.int(10000, 99999)}-PC` : `X${r.pick(["N", "G", "T"])}${r.int(100, 999)}${r.pick(["K", "M", "R", "W"])}`
    let ins = r.int(40, 330)
    let reg = r.int(40, 330)
    let insp = r.int(35, 300)
    if (id === STORY.expiringVehicle) ins = 6
    if (id === STORY.blockedVehicle) insp = -9
    if (id === "TRK-205") reg = 22
    if (id === "RFR-302") insp = 19
    const docs = type === "bike"
      ? [doc(`${id}-INS`, "insurance", ins)]
      : [doc(`${id}-INS`, "insurance", ins), doc(`${id}-REG`, "registration", reg), doc(`${id}-INSP`, "inspection", insp)]
    if (type === "reefer") docs.push(doc(`${id}-HZ`, "hazmat", r.int(60, 300), 2))
    return {
      id,
      type,
      model,
      plate,
      year,
      fuel,
      capacityKg: kg,
      capacityM3: m3,
      pallets,
      home,
      odometerKm: type === "bike" ? r.int(2000, 9000) : Math.round((2026 - year + 0.5) * r.int(28000, 42000)),
      outOfService: id === STORY.outOfServiceVehicle ? { since: today - 12 * DAY + 10 * HOUR, reason: "Transmission failure — awaiting parts" } : null,
      docs,
      tempRange: type === "reefer" ? (id === "RFR-303" ? [-22, -16] : [1, 4]) : null,
      notes: id === "TRK-208" ? "Lift gate serviced last month. Preferred for Bronx runs." : "",
    }
  })
  const vehicleById = new Map(vehicles.map((v) => [v.id, v]))

  // Drivers: today's route drivers first (TRK-208 → Ethan Brooks), skipping the blocked and on-leave drivers.
  const driverIds = DRIVER_NAMES.map((_, i) => `DRV-${String(i + 1).padStart(3, "0")}`)
  const routeDriver = new Map<string, string>()
  {
    const free = driverIds.filter((d) => d !== STORY.blockedDriver && !STORY.leaveDrivers.includes(d))
    const order = [ROUTE_TEMPLATES.find((t) => t.vehicle === STORY.delayedVehicle)!, ...ROUTE_TEMPLATES.filter((t) => t.vehicle !== STORY.delayedVehicle)]
    order.forEach((t, i) => routeDriver.set(t.vehicle, free[i]))
  }
  const driverHome = new Map<string, WarehouseCode>()
  for (const t of ROUTE_TEMPLATES) driverHome.set(routeDriver.get(t.vehicle)!, t.wh)
  const homes: WarehouseCode[] = ["WH-NY-B", "WH-NJ-N", "WH-NY-K", "WH-NY-Q"]
  const drivers: Driver[] = DRIVER_NAMES.map((name, i) => {
    const id = driverIds[i]
    const r = rng.fork(hashString(id))
    const home = driverHome.get(id) ?? homes[i % 4]
    const tmpl = ROUTE_TEMPLATES.find((t) => routeDriver.get(t.vehicle) === id)
    const veh = tmpl ? vehicleById.get(tmpl.vehicle)! : null
    const cdl = veh ? veh.type === "truck" || veh.type === "reefer" : id === STORY.blockedDriver || r.chance(0.5)
    const startMin = tmpl ? Math.max(5 * 60 + 30, Math.min(11 * 60, Math.round((7 * 60 + tmpl.departOffset * 0.6) / 30) * 30)) : r.pick([6 * 60, 7 * 60, 10 * 60, 12 * 60])
    let lic = r.int(90, 1200)
    let med = r.int(60, 700)
    if (id === STORY.blockedDriver) med = -3
    if (id === "DRV-012") lic = 18
    const docs = veh?.type === "bike"
      ? [doc(`${id}-LIC`, "license", lic, 4)]
      : [doc(`${id}-LIC`, "license", lic, 4), ...(cdl ? [doc(`${id}-MED`, "medical", med, 2)] : [])]
    const leave = id === STORY.leaveDrivers[0]
      ? { from: today - 2 * DAY, to: today + 5 * DAY, reason: "Vacation (approved)" }
      : id === STORY.leaveDrivers[1]
        ? { from: today - 6 * DAY, to: today + 8 * DAY, reason: "Family leave" }
        : null
    return {
      id,
      name,
      phone: phone(r),
      email: email(name, "wayline.example"),
      home,
      licenseClass: veh?.type === "bike" ? "Class D + e-bike cert." : cdl ? "CDL Class B" : "Class D",
      hiredAt: today - r.int(120, 2600) * DAY,
      shift: { start: startMin, end: startMin + 510, days: r.chance(0.7) ? [1, 2, 3, 4, 5] : [2, 3, 4, 5, 6] },
      leave,
      docs,
      rating: Math.round(r.float(4.3, 4.98) * 100) / 100,
      hue: hashString(name) % 360,
      languages: ["English", ...(r.chance(0.55) ? [r.pick(LANGUAGES.slice(1))] : [])],
    }
  })
  const driversByHome = new Map<WarehouseCode, string[]>()
  for (const d of drivers) {
    if (d.id === STORY.blockedDriver) continue
    driversByHome.set(d.home, [...(driversByHome.get(d.home) ?? []), d.id])
  }

  // Clients own the delivery sites. Today's route stops keep their owners; the dormant client gets quiet sites.
  const templateSites = new Set(ROUTE_TEMPLATES.flatMap((t) => t.stops))
  const quietSites = DELIVERY_SITES.filter((s) => !templateSites.has(s.id)).map((s) => s.id)
  const siteOwner = new Map<string, string>()
  // The dormant client's sites are quiet ones the planner tray doesn't use (A01 and A09 stay for unassigned orders).
  const dormantSites = quietSites.filter((s) => s !== "A01" && s !== "A09").slice(-3)
  dormantSites.forEach((s) => siteOwner.set(s, DORMANT_CLIENT))
  {
    const active = CLIENTS.filter(([id]) => id !== DORMANT_CLIENT)
    const weights = active.map(([, , , tier]) => (tier === "Enterprise" ? 3 : tier === "Growth" ? 2 : 1.2))
    const deck = rng.shuffle(DELIVERY_SITES.map((s) => s.id).filter((s) => !siteOwner.has(s)))
    // Every active client gets at least two sites, the rest go by tier weight.
    deck.forEach((s, i) => {
      const owner = i < active.length * 2 ? active[i % active.length][0] : active[rng.weighted(active.map((_, j) => j), (j) => weights[j])][0]
      siteOwner.set(s, owner)
    })
  }
  const clients: Client[] = CLIENTS.map(([id, name, industry, tier, , service, contact], i) => {
    const r = rng.fork(hashString(id))
    const domain = domainOf(name)
    const extra = [
      { name: r.pick(["Owen", "Leah", "Rafael", "Nora", "Simone", "Caleb", "Ivy", "Mateo"]) + " " + r.pick(["Quinn", "Barros", "Fitzgerald", "Okoye", "Lindgren", "Haas", "Moreau"]), role: "Receiving manager" },
      { name: r.pick(["Ava", "Elijah", "Zara", "Felix", "Maya", "Hugo"]) + " " + r.pick(["Stone", "Navarro", "Kaur", "Brennan", "Sato", "Ellis"]), role: "Accounts payable" },
    ]
    return {
      id,
      name,
      industry,
      tier,
      contacts: [{ name: contact, role: "Logistics lead" }, ...extra].map((c) => ({ ...c, email: email(c.name, domain), phone: phone(r) })),
      sites: DELIVERY_SITES.filter((s) => siteOwner.get(s.id) === id).map((s) => s.id),
      terms: tier === "Enterprise" ? "Net 45" : tier === "Growth" ? "Net 30" : "Net 15",
      slaTarget: tier === "Enterprise" ? 0.97 : 0.95,
      defaultService: service,
      createdAt: today - (700 - i * 22) * DAY,
      accountManager: r.pick(["USR-02", "USR-08", "USR-01"]),
      hue: hashString(name) % 360,
      notes: id === DORMANT_CLIENT ? "Seasonal hotel linens account. Paused orders after the summer contract ended." : "",
    }
  })
  const clientById = new Map(clients.map((c) => [c.id, c]))

  const suppliers: Supplier[] = SUPPLIERS.map(([id, name, category, contact, lead, city, state], i) => {
    const r = rng.fork(hashString(id))
    return {
      id,
      name,
      category,
      contact: { name: contact, role: "Account manager", email: email(contact, domainOf(name)), phone: phone(r) },
      leadTimeDays: lead,
      terms: r.pick(["Net 30", "Net 45", "Net 60"]),
      city,
      state,
      createdAt: today - (820 - i * 37) * DAY,
      hue: hashString(name) % 360,
    }
  })

  // ── Products ───────────────────────────────────────────────────────────────────────────────────────────
  const products: Product[] = []
  for (const category of CATEGORIES) {
    const { prefix, suppliers: sups, rows } = PRODUCT_CATALOG[category]
    rows.forEach(([name, icon, cost, price, kg, perPallet, unit], j) => {
      const sku = `${prefix}-${1001 + j}`
      const r = rng.fork(hashString(sku))
      const digits = `0${String(860000 + CATEGORIES.indexOf(category) * 1000 + j)}${String(r.int(10000, 99999))}`.slice(0, 12)
      const check = (10 - (digits.split("").reduce((a, c, k) => a + +c * (k % 2 ? 3 : 1), 0) % 10)) % 10
      const variants = category === "Apparel" && !/pack|Bag|Sunglasses|Scarf|Gloves/.test(name)
        ? ["S", "M", "L", "XL"].map((s) => ({ id: `${sku}-${s}`, label: `Size ${s}` }))
        : category === "Electronics" && /Headphones|Watch|Speaker|Mouse/.test(name)
          ? ["Graphite", "Silver"].map((c) => ({ id: `${sku}-${c.slice(0, 3).toUpperCase()}`, label: c }))
          : []
      products.push({
        sku,
        name,
        category,
        icon,
        unit,
        cost,
        price,
        weightKg: kg,
        unitsPerPallet: perPallet,
        barcode: digits + check,
        supplier: sups[j % sups.length],
        reorderPoint: 0,
        reorderQty: 0,
        tags: [category.split(" ")[0].toLowerCase(), price > 150 ? "high-value" : price < 15 ? "fast-mover" : "core", ...(kg > 10 ? ["heavy"] : [])],
        variants,
        createdAt: today - r.int(120, 700) * DAY,
        description: `${name} — ${category.toLowerCase()} stocked across the network. Sold by the ${unit}.`,
      })
    })
  }
  const productsByCategory = new Map<string, Product[]>()
  for (const p of products) productsByCategory.set(p.category, [...(productsByCategory.get(p.category) ?? []), p])
  // A few products sell far more than the rest (Pareto), stable per SKU.
  const popularity = new Map(products.map((p) => [p.sku, 0.25 + ((hashString(p.sku + "pop") % 1000) / 1000) ** 3 * 4]))

  const clientCategories = new Map(CLIENTS.map(([id, , , , cats]) => [id, cats]))

  // ── Orders, shipments and routes ───────────────────────────────────────────────────────────────────────
  const orders: Order[] = []
  const shipments: Shipment[] = []
  const routes: Route[] = []
  let tempOrder = 0
  const tmpOrderId = () => `tmp-o-${tempOrder++}`

  function makeLines(r: Rng, client: string, big: boolean): OrderLine[] {
    const cats = clientCategories.get(client) ?? ["Grocery"]
    const n = r.int(1, big ? 5 : 3)
    const chosen = new Map<string, OrderLine>()
    for (let i = 0; i < n; i++) {
      const pool = productsByCategory.get(r.pick(cats))!
      const p = r.weighted(pool, (x) => popularity.get(x.sku)!)
      const qty = Math.max(1, Math.round(r.float(1, p.price > 150 ? 6 : p.price > 50 ? 14 : 36)))
      const prev = chosen.get(p.sku)
      chosen.set(p.sku, { sku: p.sku, qty: (prev?.qty ?? 0) + qty, price: p.price })
    }
    return [...chosen.values()]
  }

  const productBySku = new Map(products.map((p) => [p.sku, p]))
  function packagesFor(lines: OrderLine[]): Package[] {
    const kg = lines.reduce((a, l) => a + l.qty * productBySku.get(l.sku)!.weightKg, 0)
    if (kg > 260) {
      const pallets = Math.ceil(kg / 380)
      return [{ kind: "pallet", count: pallets, weightKg: Math.round(kg * 10) / 10 }]
    }
    if (kg < 1.2) return [{ kind: "envelope", count: 1, weightKg: Math.round(kg * 10) / 10 }]
    const cartons = Math.max(1, Math.ceil(kg / 18))
    return [{ kind: "carton", count: cartons, weightKg: Math.round(kg * 10) / 10 }]
  }

  function fee(service: ServiceLevel, wh: WarehouseCode, site: DeliverySite, kg: number) {
    const pair = LEGS.pairs[`${wh}>${site.id}`]
    const km = (pair ? pair[0] : distance(WAREHOUSE_BY_CODE.get(wh)!.lngLat, site.lngLat) * ROAD_FACTOR) / 1000
    return Math.round((SERVICE_FEE[service] + km * 1.6 + kg * 0.06) * 100) / 100
  }

  /** The delivery window a promise covers. */
  function windowFor(service: ServiceLevel, planned: number, d: number): [number, number] {
    const m = (planned - dayAt(d)) / MINUTE
    if (service === "scheduled") {
      const s = Math.floor((m - 20) / 60) * 60
      return [local(d, s), local(d, s + 90)]
    }
    if (service === "same_day") {
      const s = Math.floor((m - 30) / 60) * 60
      return [local(d, s), local(d, s + 150)]
    }
    const blocks = [[8 * 60, 12 * 60], [11 * 60, 15 * 60], [14 * 60, 18 * 60], [17 * 60, 21 * 60]]
    const b = blocks.find(([a, z]) => m >= a + 20 && m <= z - 20) ?? blocks[Math.min(3, Math.max(0, Math.floor((m - 8 * 60) / 180)))]
    return [local(d, b[0]), local(d, b[1])]
  }

  function serviceFor(r: Rng, client: string): ServiceLevel {
    const def = clientById.get(client)!.defaultService
    return r.chance(0.7) ? def : r.pick(["same_day", "next_day", "standard", "scheduled"] as ServiceLevel[])
  }

  function sourceFor(r: Rng, client: string): OrderSource {
    const tier = clientById.get(client)!.tier
    return r.weighted(["api", "portal", "csv", "manual"] as OrderSource[], (s) =>
      s === "api" ? (tier === "Enterprise" ? 6 : 1) : s === "portal" ? 4 : s === "csv" ? (tier === "Growth" ? 3 : 1) : 1.5,
    )
  }

  function createOrder(r: Rng, site: DeliverySite, wh: WarehouseCode, d: number, planned: number, opts: { service?: ServiceLevel; status: OrderStatus; createdAt?: number }) {
    const client = siteOwner.get(site.id)!
    const service = opts.service ?? serviceFor(r, client)
    const lines = makeLines(r, client, clientById.get(client)!.tier === "Enterprise")
    const packages = packagesFor(lines)
    const kg = packages.reduce((a, p) => a + p.weightKg, 0)
    const [wf, wt] = windowFor(service, planned, d)
    const createdAt = opts.createdAt ?? (service === "same_day" ? Math.min(planned - 3 * HOUR, local(d, 6 * 60 + r.int(0, 90))) : local(d - r.int(1, service === "standard" ? 3 : 1), r.int(8 * 60, 17 * 60)))
    const source = sourceFor(r, client)
    const o: Order = {
      id: tmpOrderId(),
      client,
      site: site.id,
      warehouse: wh,
      createdAt,
      windowFrom: wf,
      windowTo: wt,
      service,
      source,
      status: opts.status,
      lines,
      packages,
      fee: fee(service, wh, site, kg),
      reference: source === "api" ? `${clientById.get(client)!.name.split(" ")[0].slice(0, 3).toUpperCase()}-${r.int(100000, 999999)}` : source === "csv" ? `IMPORT-${r.int(1000, 9999)}` : "",
      notes: r.chance(0.08) ? r.pick(["Deliver to loading dock B.", "Call 15 min before arrival.", "Fragile — keep upright.", "Use freight elevator.", "Ask for receiving manager."]) : "",
      cancel: null,
      hold: null,
      createdBy: source === "manual" ? r.pick(["USR-08", "USR-03", "USR-04"]) : "system",
      confirmedAt: opts.status === "draft" || opts.status === "pending_review" ? null : createdAt + r.int(4, 90) * MINUTE,
    }
    orders.push(o)
    return o
  }

  function createShipment(o: Order, r: Rng): Shipment {
    const s: Shipment = {
      id: `tmp-s-${shipments.length}`,
      order: o.id,
      tracking: trackingCode(r.next),
      route: null,
      stop: null,
      status: "scheduled",
      // Routine scans (created, loaded, departed, arrived, delivered) are derived from the route; only
      // exceptional events are stored.
      events: [],
      pod: null,
      failReason: null,
      attempts: 0,
      packages: o.packages,
      weightKg: o.packages.reduce((a, p) => a + p.weightKg, 0),
      createdAt: (o.confirmedAt ?? o.createdAt) + 5 * MINUTE,
    }
    shipments.push(s)
    return s
  }

  /** Sweep order around the warehouse so historical routes look like real loops. */
  function sweep(wh: LngLat, sites: DeliverySite[]) {
    return sites.slice().sort((a, b) => Math.atan2(a.lngLat[1] - wh[1], a.lngLat[0] - wh[0]) - Math.atan2(b.lngLat[1] - wh[1], b.lngLat[0] - wh[0]))
  }

  const estDriveMs = (a: LngLat, b: LngLat, bike: boolean) => {
    const m = distance(a, b) * ROAD_FACTOR
    const speed = bike ? 4.2 : 5 + 7 * (1 - Math.exp(-m / 12000))
    return (m / speed) * 1000 * (bike ? 1 : 1.15)
  }

  // Historical days ------------------------------------------------------------------------------------------
  const sitesByWh = new Map<WarehouseCode, DeliverySite[]>()
  for (const s of DELIVERY_SITES) sitesByWh.set(s.wh, [...(sitesByWh.get(s.wh) ?? []), s])
  const bikeSites = new Map<WarehouseCode, DeliverySite[]>()
  for (const w of WAREHOUSE_SITES) bikeSites.set(w.code, DELIVERY_SITES.filter((s) => distance(w.lngLat, s.lngLat) < 9000))
  const vehiclesByHome = new Map<WarehouseCode, Vehicle[]>()
  for (const v of vehicles) vehiclesByHome.set(v.home, [...(vehiclesByHome.get(v.home) ?? []), v])

  const weatherDay = -12
  const reattempts: Array<{ shipment: Shipment; order: Order; site: DeliverySite; wh: WarehouseCode }> = []
  let routeCounter = 0

  for (let d = -HISTORY_DAYS; d < 0; d++) {
    const dr = rng.fork(9000 + d)
    const wd = zoned(dayAt(d), tz).weekday
    const volume = wd === 0 ? 0.25 : wd === 6 ? 0.5 : 1
    const growth = 0.86 + 0.14 * ((d + HISTORY_DAYS) / HISTORY_DAYS)
    for (const wh of homes) {
      const fleet = (vehiclesByHome.get(wh) ?? []).filter((v) => {
        if (v.outOfService && v.outOfService.since < dayAt(d + 1)) return false
        if (v.id === STORY.blockedVehicle && d >= -9) return false
        return true
      })
      const n = Math.max(1, Math.round(fleet.length * 0.7 * volume * growth))
      const used = dr.sample(fleet, n)
      const crew = dr.shuffle(driversByHome.get(wh) ?? [])
      used.forEach((v, vi) => {
        const bike = v.type === "bike"
        const pool = (bike ? bikeSites.get(wh)! : sitesByWh.get(wh)!).filter((s) => siteOwner.get(s.id) !== DORMANT_CLIENT || d < -73)
        const count = bike ? dr.int(2, 4) : dr.int(3, 6)
        const base = WAREHOUSE_BY_CODE.get(wh)!.lngLat
        const chosen = sweep(base, dr.sample(pool, count))
        // Re-attempts from yesterday ride first.
        const reIdx = reattempts.findIndex((x) => x.wh === wh)
        const re = reIdx >= 0 ? reattempts.splice(reIdx, 1) : []
        const depart = local(d, dr.int(6 * 60 + 15, 9 * 60 + 30) + (vi % 3 === 2 ? dr.int(150, 240) : 0))
        let t = depart
        let prev = base
        const stops: RouteStop[] = []
        const plan: Array<{ site: DeliverySite; order: Order; shipment: Shipment; reattempt: boolean }> = []
        for (const x of re) plan.push({ site: x.site, order: x.order, shipment: x.shipment, reattempt: true })
        for (const site of chosen) {
          if (plan.some((p) => p.site.id === site.id)) continue
          plan.push({ site, order: null as unknown as Order, shipment: null as unknown as Shipment, reattempt: false })
        }
        const rid = `tmp-r-${routeCounter++}`
        const driver = crew[vi % Math.max(1, crew.length)] ?? driverIds[0]
        plan.forEach((p, si) => {
          t += estDriveMs(prev, p.site.lngLat, bike)
          const planned = Math.round(t / MINUTE) * MINUTE
          const service = dr.int(bike ? 4 : 9, bike ? 9 : 22)
          if (!p.reattempt) {
            p.order = createOrder(dr, p.site, wh, d, planned, { status: "completed" })
            p.shipment = createShipment(p.order, dr)
          }
          // The re-attempt gets a fresh window on its new day.
          const [wf, wt] = p.reattempt ? windowFor("next_day", planned, d) : [p.order.windowFrom, p.order.windowTo]
          // Most stops land inside the window; a few percent run past it (more on the storm day).
          const lateP = d === weatherDay ? 0.24 : 0.035 + Math.abs(Math.sin(d * 1.7)) * 0.045
          let doneAt = planned + Math.round(dr.normal(-3, 9)) * MINUTE
          if (dr.chance(lateP)) doneAt = Math.max(doneAt, wt + dr.int(4, 55) * MINUTE)
          const failed = !p.reattempt && dr.chance(d === weatherDay ? 0.06 : 0.022)
          const s = p.shipment
          s.route = rid
          s.stop = si
          s.attempts += 1
          if (failed) {
            const reason = dr.pick(FAIL_REASONS)
            s.status = "failed"
            s.failReason = reason
            s.events.push(
              { at: doneAt, type: "failed", label: `Delivery attempt failed — ${reason.toLowerCase()}`, lngLat: p.site.lngLat, actor: driver },
              { at: doneAt + 6 * MINUTE, type: "rescheduled", label: "Re-attempt scheduled for the next day", actor: "USR-08" },
            )
            p.order.status = "in_fulfilment"
            reattempts.push({ shipment: s, order: p.order, site: p.site, wh })
          } else {
            s.status = "delivered"
            s.pod = { at: doneAt, recipient: podName(dr), photos: dr.int(1, 3), signed: dr.chance(0.9), lngLat: p.site.lngLat, note: dr.chance(0.1) ? "Left with front desk." : "" }
            p.order.status = "completed"
          }
          stops.push({ shipment: s.id, order: p.order.id, site: p.site.id, windowFrom: wf, windowTo: wt, serviceMin: service, plannedAt: planned, outcome: failed ? "failed" : "delivered", doneAt })
          t = planned + service * MINUTE
          prev = p.site.lngLat
        })
        const endAt = t + estDriveMs(prev, base, bike)
        routes.push({
          id: rid,
          date: dayAt(d),
          warehouse: wh,
          vehicle: v.id,
          driver,
          status: "completed",
          stops,
          departAt: depart,
          endAt: Math.round(endAt),
          returnToBase: true,
          geometry: null,
          distanceM: Math.round(plan.reduce((a, p, i) => a + distance(i ? plan[i - 1].site.lngLat : base, p.site.lngLat) * ROAD_FACTOR, 0)),
          createdBy: dr.pick(["USR-03", "USR-04", "USR-02"]),
          createdAt: dayAt(d) - dr.int(10, 16) * HOUR,
          breakAfterMin: null,
          delays: [],
          notes: "",
        })
      })
    }
    // A few orders per day that never shipped: cancelled by the client.
    if (dr.chance(0.55)) {
      const site = dr.pick(DELIVERY_SITES.filter((s) => siteOwner.get(s.id) !== DORMANT_CLIENT))
      const o = createOrder(dr, site, site.wh, d, local(d, 13 * 60), { status: "cancelled" })
      o.cancel = { at: o.createdAt + dr.int(1, 20) * HOUR, by: dr.pick(["USR-08", "USR-02"]), reason: dr.pick(["Client cancelled — duplicate order", "Client cancelled — stock sourced elsewhere", "Address outside service area", "Payment terms not met"]) }
      o.confirmedAt = null
    }
  }

  // Today -------------------------------------------------------------------------------------------------
  const todayRoutes: Route[] = []
  const story = { failedStop: -1 }
  for (const tmpl of ROUTE_TEMPLATES) {
    const r = rng.fork(hashString(tmpl.key))
    const legs = LEGS.routes[tmpl.key]
    const factor = TRAFFIC_FACTOR[tmpl.profile]
    const legMs = legs.map(([, t]) => t * 1000 * factor)
    const bike = tmpl.profile === "bike"
    const dwell = tmpl.stops.map(() => r.int(bike ? 4 : 10, bike ? 8 : 20))
    const driveTotal = legMs.reduce((a, b) => a + b, 0)
    const total = driveTotal + dwell.reduce((a, b) => a + b, 0) * MINUTE
    const breakAfterStop = total > 4.5 * HOUR ? Math.floor(tmpl.stops.length / 2) : null
    let departAt: number
    const delays: DelayEvent[] = []
    const opStart = local(0, 6 * 60 + 15)
    if (tmpl.vehicle === STORY.delayedVehicle) {
      // Put TRK-208 on the BQE right now, 25 minutes behind plan with 5 more minutes of crawl ahead.
      const legIndex = 3
      const [, , highways] = legs[legIndex]
      const bqe = highways.find(([, , road]) => road.includes("I-278")) ?? [0, legs[legIndex][1], ""]
      const intoLegMs = (bqe[0] + bqe[1] * 0.42) * 1000 * factor
      const beforeLeg = legMs.slice(0, legIndex).reduce((a, b) => a + b, 0) + dwell.slice(0, legIndex).reduce((a, b) => a + b, 0) * MINUTE
      delays.push({ at: now - 30 * MINUTE, minutes: 30, spreadMin: 36, cause: "Heavy traffic", road: bqe[2] || "I-278 · Brooklyn-Queens Expressway" })
      departAt = now - 25 * MINUTE - beforeLeg - intoLegMs
    } else {
      departAt = Math.max(opStart, now + tmpl.departOffset * MINUTE)
      if (tmpl.departOffset < -200) departAt = Math.max(local(0, 5 * 60 + 30), now - total - 25 * MINUTE)
    }
    departAt = Math.round(departAt / 1000) * 1000
    const { arrivals, timeline } = planTimeline(departAt, legMs, dwell, breakAfterStop, tmpl.returnToBase)
    const driver = routeDriver.get(tmpl.vehicle)!
    const rid = `tmp-r-${routeCounter++}`
    const stops: RouteStop[] = []
    tmpl.stops.forEach((siteId, i) => {
      const site = SITE_BY_ID.get(siteId)!
      const planned = Math.round(arrivals[i] / 1000) * 1000
      // Goods on a route that hasn't left yet are picked and waiting: Ready to ship.
      const status: OrderStatus = departAt <= now ? "in_fulfilment" : "ready"
      const o = createOrder(r, site, tmpl.wh, 0, planned, { status, service: tmpl.vehicle === STORY.delayedVehicle && i >= 3 && i <= 5 ? "scheduled" : undefined })
      if (tmpl.vehicle === STORY.delayedVehicle && i >= 3) {
        // Tight promised slots downstream: three of them go at risk with the delay.
        // Still open but behind: the 30-minute delay pushes the first three past their slot.
        const slack = [14, 11, 19, 70][i - 3] * MINUTE
        const open = [8, 25, 40, 0][i - 3] * MINUTE
        o.windowTo = Math.max(planned + slack, i < 6 ? Math.min(now + open, planned + 26 * MINUTE) : 0)
        o.windowFrom = o.windowTo - 90 * MINUTE
      }
      const s = createShipment(o, r)
      s.route = rid
      s.stop = i
      s.attempts = 1
      stops.push({ shipment: s.id, order: o.id, site: siteId, windowFrom: o.windowFrom, windowTo: o.windowTo, serviceMin: dwell[i], plannedAt: planned, outcome: null, doneAt: null })
    })
    const route: Route = {
      id: rid,
      date: today,
      warehouse: tmpl.wh,
      vehicle: tmpl.vehicle,
      driver,
      status: departAt <= now ? "dispatched" : "ready",
      stops,
      departAt,
      endAt: Math.round(timeline.endAt / 1000) * 1000,
      returnToBase: tmpl.returnToBase,
      geometry: tmpl.key,
      distanceM: legs.reduce((a, [dm]) => a + dm, 0),
      createdBy: tmpl.wh === "WH-NJ-N" ? "USR-04" : "USR-03",
      createdAt: today - r.int(9, 14) * HOUR,
      breakAfterMin: breakAfterStop === null ? null : Math.round((arrivals[breakAfterStop] + dwell[breakAfterStop] * MINUTE - departAt) / MINUTE),
      delays,
      notes: "",
    }
    if (route.endAt <= now) route.status = "completed"
    todayRoutes.push(route)
    routes.push(route)
  }

  // Live delays that will happen later today (the simulation "injects" them as time passes).
  const futureDelays: Array<[string, number, number, string, string]> = [
    ["VAN-019", 16, 11, "Accident on the parkway", "Belt Pkwy"],
    ["TRK-204", 38, 14, "Lane closure", "NJ Turnpike"],
    ["VAN-015", 55, 9, "Tunnel congestion", "Lincoln Tunnel"],
    ["TRK-201", 74, 12, "Heavy traffic", "I-95 · Cross Bronx Expressway"],
    ["VAN-018", 95, 8, "Double-parked delivery truck", "Main St"],
  ]
  // Delays that already happened this morning: some deliveries today were late, as on any real day.
  const pastDelays: Array<[string, number, number, string, string]> = [
    ["TRK-206", 35, 13, "Heavy traffic", "Garden State Pkwy"],
    ["VAN-014", 20, 9, "Road works", "Kennedy Blvd"],
    ["TRK-207", 50, 22, "Accident", "Belt Pkwy"],
    ["VAN-019", 15, 24, "Heavy traffic", "Van Wyck Expwy"],
    ["BIKE-028", 30, 8, "Bridge closure", "Manhattan Bridge"],
    ["TRK-204", 25, 10, "Heavy traffic", "NJ Turnpike"],
  ]
  for (const [veh, afterMin, minutes, cause, road] of pastDelays) {
    const rt = todayRoutes.find((x) => x.vehicle === veh)
    if (!rt) continue
    const at = rt.departAt + afterMin * MINUTE
    if (at > now - 45 * MINUTE) continue
    rt.delays.push({ at, minutes, spreadMin: minutes + 14, cause, road })
    // Late morning stops: tighten the promised slot on the stops right after the slowdown.
    rt.stops.forEach((st, i) => {
      if (st.plannedAt > at && st.plannedAt < at + 75 * MINUTE && i % 2 === 0) {
        const o = orders.find((x) => x.id === st.order)
        if (!o) return
        o.service = "scheduled"
        o.windowTo = st.plannedAt + 8 * MINUTE
        o.windowFrom = o.windowTo - 90 * MINUTE
        st.windowFrom = o.windowFrom
        st.windowTo = o.windowTo
      }
    })
  }
  for (const [veh, inMin, minutes, cause, road] of futureDelays) {
    const rt = todayRoutes.find((x) => x.vehicle === veh)
    if (!rt) continue
    const at = now + inMin * MINUTE
    if (at < rt.departAt || at > rt.endAt - 20 * MINUTE) continue
    rt.delays.push({ at, minutes, spreadMin: Math.max(minutes + 4, 14), cause, road })
  }

  // The failed attempt today: the last stop VAN-016 finished before now.
  {
    const rt = todayRoutes.find((x) => x.vehicle === STORY.failedVehicle)!
    for (let i = rt.stops.length - 1; i >= 0; i--) {
      const st = rt.stops[i]
      if (st.plannedAt + st.serviceMin * MINUTE < now - 10 * MINUTE) {
        story.failedStop = i
        break
      }
    }
    if (story.failedStop < 0) story.failedStop = 0
  }

  // Orders not yet on a route: ready to ship (planner tray), pending review, drafts, holds, tomorrow's confirmed.
  const tr = rng.fork(777)
  const openSites = DELIVERY_SITES.filter((s) => siteOwner.get(s.id) !== DORMANT_CLIENT)
  const trayOrders: Order[] = []
  const traySites = ["A01", "A09", ...quietSites.filter((s) => !dormantSites.includes(s) && s !== "A01" && s !== "A09")]
  for (let i = 0; i < 14; i++) {
    const site = SITE_BY_ID.get(traySites[i % traySites.length]) ?? tr.pick(openSites)
    const pickSite = i < traySites.length ? site : tr.pick(openSites.filter((s) => s.wh === "WH-NY-K" || s.wh === "WH-NY-Q"))
    const d = i < 8 ? 0 : 1
    const planned = d === 0 ? Math.max(now + 3 * HOUR, local(0, 14 * 60)) + tr.int(0, 180) * MINUTE : local(1, tr.int(9 * 60, 16 * 60))
    const o = createOrder(tr, pickSite, pickSite.wh, d, planned, { status: "ready", createdAt: now - tr.int(40, 26 * 60) * MINUTE })
    trayOrders.push(o)
  }
  for (let i = 0; i < 6; i++) {
    const site = tr.pick(openSites)
    const o = createOrder(tr, site, site.wh, 1, local(1, tr.int(9 * 60, 17 * 60)), { status: "pending_review", createdAt: now - tr.int(5, 300) * MINUTE })
    o.source = tr.pick(["portal", "csv", "portal"] as OrderSource[])
    o.createdBy = "system"
  }
  for (let i = 0; i < 2; i++) {
    const site = tr.pick(openSites)
    const o = createOrder(tr, site, site.wh, 2, local(2, 11 * 60), { status: "draft", createdAt: now - tr.int(30, 600) * MINUTE })
    o.source = "manual"
    o.createdBy = tr.pick(["USR-08", "USR-03"])
  }
  {
    const holds = [
      ["Credit hold — invoice 61 days overdue", "USR-07"],
      ["Address check — gate code missing", "USR-08"],
    ]
    holds.forEach(([reason, by]) => {
      const site = tr.pick(openSites)
      const o = createOrder(tr, site, site.wh, 1, local(1, 13 * 60), { status: "on_hold", createdAt: now - tr.int(200, 1500) * MINUTE })
      o.hold = { at: o.createdAt + 50 * MINUTE, by, reason }
    })
    const site = tr.pick(openSites)
    const o = createOrder(tr, site, site.wh, 0, local(0, 15 * 60), { status: "cancelled", createdAt: now - 7 * HOUR })
    o.cancel = { at: now - 2 * HOUR, by: "USR-08", reason: "Client cancelled — consolidated into next week's order" }
    o.confirmedAt = o.createdAt + 20 * MINUTE
  }
  // Tomorrow: confirmed orders, some planned on routes already. Two carry the out-of-stock SKUs.
  const tomorrowConfirmed: Order[] = []
  for (let i = 0; i < 34; i++) {
    const site = tr.pick(openSites)
    const o = createOrder(tr, site, site.wh, 1, local(1, tr.int(8 * 60 + 30, 17 * 60)), { status: "confirmed", createdAt: now - tr.int(10, 30 * 60) * MINUTE })
    tomorrowConfirmed.push(o)
  }
  STORY.outOfStock.forEach(({ sku, warehouse }, k) => {
    for (let j = 0; j < 2; j++) {
      const site = SITE_BY_ID.get(sitesByWh.get(warehouse)![(k * 3 + j * 5) % sitesByWh.get(warehouse)!.length].id)!
      if (siteOwner.get(site.id) === DORMANT_CLIENT) continue
      const o = createOrder(tr, site, warehouse, 1, local(1, (10 + j * 3) * 60), { status: "confirmed", createdAt: now - (8 + j * 5) * HOUR })
      const p = productBySku.get(sku)!
      o.lines = [{ sku, qty: k === 0 ? 6 + j * 4 : 12 + j * 6, price: p.price }, ...o.lines.filter((l) => l.sku !== sku).slice(0, 1)]
      o.packages = packagesFor(o.lines)
      tomorrowConfirmed.push(o)
    }
  })

  // Tomorrow's planned routes for two warehouses (shipments scheduled), plus a draft.
  const tomorrowRoutes: Route[] = []
  for (const [wh, vehicle, status] of [
    ["WH-NY-K", "TRK-207", "planned"],
    ["WH-NY-Q", "VAN-018", "planned"],
    ["WH-NJ-N", "TRK-205", "ready"],
    ["WH-NY-B", "VAN-011", "draft"],
  ] as Array<[WarehouseCode, string, "planned" | "ready" | "draft"]>) {
    const picks = tomorrowConfirmed.filter((o) => o.warehouse === wh && !STORY.outOfStock.some((x) => o.lines.some((l) => l.sku === x.sku))).slice(0, 4)
    if (!picks.length) continue
    const base = WAREHOUSE_BY_CODE.get(wh)!.lngLat
    const sorted = sweep(base, picks.map((o) => SITE_BY_ID.get(o.site)!)).map((s) => picks.find((o) => o.site === s.id)!)
    const depart = local(1, 7 * 60 + 30)
    let t = depart
    let prev = base
    const rid = `tmp-r-${routeCounter++}`
    const stops: RouteStop[] = sorted.map((o, i) => {
      const site = SITE_BY_ID.get(o.site)!
      t += estDriveMs(prev, site.lngLat, false)
      prev = site.lngLat
      const planned = Math.round(t / MINUTE) * MINUTE
      t = planned + 15 * MINUTE
      let shipment = ""
      if (status !== "draft") {
        const s = createShipment(o, tr)
        s.route = rid
        s.stop = i
        shipment = s.id
      }
      return { shipment, order: o.id, site: o.site, windowFrom: o.windowFrom, windowTo: o.windowTo, serviceMin: 15, plannedAt: planned, outcome: null, doneAt: null }
    })
    const rt: Route = {
      id: rid,
      date: dayAt(1),
      warehouse: wh,
      vehicle,
      driver: routeDriver.get(vehicle) ?? driverIds[0],
      status,
      stops,
      departAt: depart,
      endAt: Math.round(t + estDriveMs(prev, base, false)),
      returnToBase: true,
      geometry: null,
      distanceM: Math.round(sorted.reduce((a, o, i) => a + distance(i ? SITE_BY_ID.get(sorted[i - 1].site)!.lngLat : base, SITE_BY_ID.get(o.site)!.lngLat) * ROAD_FACTOR, 0)),
      createdBy: "USR-03",
      createdAt: now - tr.int(30, 180) * MINUTE,
      breakAfterMin: null,
      delays: [],
      notes: status === "draft" ? "Waiting for tomorrow's Bronx orders before sequencing." : "",
    }
    if (status === "draft") rt.stops = []
    tomorrowRoutes.push(rt)
    routes.push(rt)
  }

  // ── Final IDs: everything numbered in time order ───────────────────────────────────────────────────────
  orders.sort((a, b) => a.createdAt - b.createdAt)
  const orderMap = new Map<string, string>()
  orders.forEach((o, i) => {
    const id = orderId(1001 + i)
    orderMap.set(o.id, id)
    o.id = id
  })
  shipments.sort((a, b) => a.createdAt - b.createdAt)
  const shipMap = new Map<string, string>()
  shipments.forEach((s, i) => {
    const id = shipmentId(30001 + i)
    shipMap.set(s.id, id)
    s.id = id
    s.order = orderMap.get(s.order)!
  })
  routes.sort((a, b) => a.departAt - b.departAt || a.vehicle.localeCompare(b.vehicle))
  const routeMap = new Map<string, string>()
  const perYear = new Map<number, number>()
  routes.forEach((r) => {
    const y = zoned(r.date, tz).year
    const n = (perYear.get(y) ?? 0) + 1
    perYear.set(y, n)
    const id = routeId(y, n)
    routeMap.set(r.id, id)
    r.id = id
    for (const s of r.stops) {
      s.order = orderMap.get(s.order)!
      s.shipment = s.shipment ? shipMap.get(s.shipment)! : ""
    }
  })
  for (const s of shipments) if (s.route) s.route = routeMap.get(s.route)!

  // Story: failed attempt today on VAN-016.
  {
    const rt = todayRoutes.find((x) => x.vehicle === STORY.failedVehicle)!
    const st = rt.stops[story.failedStop]
    st.outcome = "failed"
    const sh = shipments.find((s) => s.id === st.shipment)!
    sh.failReason = "Customer not available"
  }

  // ── Inventory, purchasing and the rest ─────────────────────────────────────────────────────────────────
  const stockResult = simulateStock({
    rng: rng.fork(4242),
    now,
    today,
    tz,
    dayAt,
    products,
    suppliers,
    warehouses,
    orders,
    routes,
    users,
    story: STORY,
  })

  // Open orders reserve stock. Only the two story SKUs may be short: any other confirmed line that the shelves can't
  // cover is trimmed to what's there, or switched to a sibling product that is in stock.
  {
    const left = new Map(stockResult.stock.map((s) => [`${s.sku}|${s.warehouse}`, s.onHand]))
    const storyKeys = new Set(STORY.outOfStock.map((x) => `${x.sku}|${x.warehouse}`))
    for (const o of orders) {
      if (o.status !== "confirmed" && o.status !== "on_hold") continue
      let changed = false
      o.lines = o.lines.flatMap((l) => {
        const k = `${l.sku}|${o.warehouse}`
        if (storyKeys.has(k)) return [l]
        const have = left.get(k) ?? 0
        if (have > l.qty) {
          left.set(k, have - l.qty)
          return [l]
        }
        changed = true
        if (have >= 2) {
          left.set(k, 1)
          return [{ ...l, qty: have - 1 }]
        }
        const cat = productBySku.get(l.sku)!.category
        const alt = (productsByCategory.get(cat) ?? []).find((p) => (left.get(`${p.sku}|${o.warehouse}`) ?? 0) > l.qty)
        if (!alt) return []
        left.set(`${alt.sku}|${o.warehouse}`, left.get(`${alt.sku}|${o.warehouse}`)! - l.qty)
        return [{ sku: alt.sku, qty: l.qty, price: alt.price }]
      })
      if (!o.lines.length) {
        const any = products.find((p) => (left.get(`${p.sku}|${o.warehouse}`) ?? 0) > 2)!
        left.set(`${any.sku}|${o.warehouse}`, left.get(`${any.sku}|${o.warehouse}`)! - 2)
        o.lines = [{ sku: any.sku, qty: 2, price: any.price }]
      }
      if (changed) o.packages = packagesFor(o.lines)
    }
  }

  // Warehouse utilisation: our SKUs' pallets plus client storage, calibrated to plausible fill levels.
  const targets: Record<WarehouseCode, number> = { "WH-NY-B": 0.72, "WH-NJ-N": 0.64, "WH-NY-K": 0.78, "WH-NY-Q": 0.91 }
  for (const w of warehouses) {
    const skuPallets = stockResult.stock.filter((s) => s.warehouse === w.code).reduce((a, s) => a + Math.ceil(s.onHand / productBySku.get(s.sku)!.unitsPerPallet), 0)
    w.clientPallets = Math.max(0, Math.round(w.positions * targets[w.code] - skuPallets) + (w.code === "WH-NY-Q" ? 1 : 0))
  }

  const maintenance = buildMaintenance(rng.fork(55), vehicles, today, now)
  const temps = buildTemperatures(rng.fork(66), todayRoutes, vehicles, today, now)
  const docks = buildDocks(rng.fork(88), todayRoutes, stockResult.pos, stockResult.transfers, today, now)
  const activity = buildActivity(rng.fork(99), { orders, routes, pos: stockResult.pos, adjustments: stockResult.adjustments, transfers: stockResult.transfers, users, now })

  return {
    anchor: now,
    tz,
    users,
    warehouses,
    vehicles,
    drivers,
    clients,
    suppliers,
    products,
    stock: stockResult.stock,
    ledger: stockResult.ledger,
    pos: stockResult.pos,
    transfers: stockResult.transfers,
    adjustments: stockResult.adjustments,
    orders,
    shipments,
    routes,
    maintenance,
    docks,
    activity,
    temps,
  }
}

function podName(r: Rng) {
  return `${r.pick(["J.", "M.", "A.", "R.", "S.", "T.", "K.", "L.", "D.", "C."])} ${r.pick(["Alvarez", "Brown", "Chen", "Diaz", "Evans", "Fox", "Garcia", "Hughes", "Ito", "Jones", "Khan", "Lopez", "Miller", "Nash", "Ortiz", "Patel", "Reyes", "Smith", "Torres", "Wong"])}`
}

function buildMaintenance(r: Rng, vehicles: Vehicle[], today: number, now: number): MaintenanceRecord[] {
  const out: MaintenanceRecord[] = []
  const vendors = ["Hunts Point Fleet Service", "Ironbound Truck Repair", "Gowanus Diesel Works", "Jamaica Auto & Fleet", "Wayline in-house shop"]
  let n = 1
  const dueSoon = new Set(["TRK-203", "VAN-013", "RFR-304", "TRK-209"])
  for (const v of vehicles) {
    const interval = v.type === "bike" ? 60 : 90
    let t = today - r.int(5, interval) * 86_400_000
    const records: MaintenanceRecord[] = []
    for (let k = 0; k < 4; k++) {
      const kind = k === 1 && v.type !== "bike" ? "tires" : k === 3 && v.type !== "bike" ? "inspection" : "service"
      records.push({
        id: `MNT-${String(n++).padStart(4, "0")}`,
        vehicle: v.id,
        kind,
        title: kind === "tires" ? "Tire rotation and alignment" : kind === "inspection" ? "Annual safety inspection" : v.type === "bike" ? "Drivetrain and brake service" : v.fuel === "Electric" ? "Battery health check and service" : "Oil, filters and brake check",
        startAt: t + 8 * 3_600_000,
        endAt: t + 13 * 3_600_000,
        odometerKm: Math.max(0, v.odometerKm - k * r.int(4000, 9000)),
        cost: Math.round(r.float(v.type === "bike" ? 60 : 280, v.type === "bike" ? 180 : 1400)),
        vendor: r.pick(vendors),
      })
      t -= interval * 86_400_000 * r.float(0.8, 1.2)
    }
    out.push(...records)
    if (dueSoon.has(v.id)) {
      const at = today + r.int(1, 6) * 86_400_000 + 9 * 3_600_000
      out.push({ id: `MNT-${String(n++).padStart(4, "0")}`, vehicle: v.id, kind: "service", title: "Scheduled service", startAt: at, endAt: at + 5 * 3_600_000, odometerKm: v.odometerKm + 300, cost: 0, vendor: r.pick(vendors) })
    }
    if (v.id === STORY.maintenanceVehicle) {
      out.push({ id: `MNT-${String(n++).padStart(4, "0")}`, vehicle: v.id, kind: "repair", title: "Brake caliper replacement", startAt: now - 26 * 3_600_000, endAt: now + 20 * 3_600_000, odometerKm: v.odometerKm, cost: 1860, vendor: "Ironbound Truck Repair" })
    }
    if (v.id === STORY.outOfServiceVehicle && v.outOfService) {
      out.push({ id: `MNT-${String(n++).padStart(4, "0")}`, vehicle: v.id, kind: "repair", title: "Transmission replacement", startAt: v.outOfService.since, endAt: now + 6 * 86_400_000, odometerKm: v.odometerKm, cost: 6400, vendor: "Gowanus Diesel Works" })
    }
  }
  return out
}

function buildTemperatures(r: Rng, routes: Route[], vehicles: Vehicle[], today: number, now: number): TemperatureLog[] {
  const out: TemperatureLog[] = []
  for (const v of vehicles.filter((x) => x.tempRange)) {
    const [lo, hi] = v.tempRange!
    const rt = routes.find((x) => x.vehicle === v.id)
    const start = rt ? rt.departAt - 45 * 60_000 : today + 6 * 3_600_000
    const end = rt ? rt.endAt + 30 * 60_000 : today + 20 * 3_600_000
    const n = Math.max(2, Math.ceil((end - start) / (5 * 60_000)))
    const mid = (lo + hi) / 2
    const readings: number[] = []
    let x = mid
    for (let i = 0; i < n; i++) {
      const t = start + i * 5 * 60_000
      x += (mid - x) * 0.3 + r.normal(0, 0.18)
      let v2 = x
      if (rt) {
        // Door openings at each stop nudge the temperature up briefly.
        for (const s of rt.stops) if (Math.abs(t - s.plannedAt - 6 * 60_000) < 6 * 60_000) v2 += 0.9
      }
      if (v.id === STORY.excursionVehicle) {
        const since = (t - (now - 18 * 60_000)) / 60_000
        if (since >= 0 && since < 38) v2 = hi + 0.4 + Math.min(3.6, since * 0.24) - Math.max(0, since - 24) * 0.35
      }
      readings.push(Math.round(v2 * 10) / 10)
    }
    out.push({ vehicle: v.id, start, readings })
  }
  return out
}

function buildDocks(
  r: Rng,
  todayRoutes: Route[],
  pos: import("@/lib/domain/types").PurchaseOrder[],
  transfers: import("@/lib/domain/types").StockTransfer[],
  today: number,
  now: number,
): import("@/lib/domain/types").DockAppointment[] {
  const out: import("@/lib/domain/types").DockAppointment[] = []
  let n = 1
  const id = () => `APT-${String(n++).padStart(4, "0")}`
  const docksBy: Record<string, number> = { "WH-NY-B": 12, "WH-NJ-N": 14, "WH-NY-K": 8, "WH-NY-Q": 10 }
  const nextDock: Record<string, number> = {}
  const dock = (wh: string, inbound: boolean) => {
    const total = docksBy[wh]
    const half = Math.ceil(total / 2)
    const k = (nextDock[wh + inbound] = ((nextDock[wh + inbound] ?? -1) + 1) % half)
    return inbound ? k + 1 : half + k + 1
  }
  for (const rt of todayRoutes) {
    const at = rt.departAt - 50 * 60_000
    out.push({ id: id(), warehouse: rt.warehouse, dock: dock(rt.warehouse, false), kind: "outbound", ref: { type: "route", id: rt.id }, carrier: "Wayline fleet", at, minutes: 40, arrivalOffset: at < now ? r.int(-4, 6) : null })
  }
  const dayEnd = today + 86_400_000
  for (const p of pos) {
    if (p.expectedAt < today || p.expectedAt >= dayEnd || p.status === "draft" || p.status === "cancelled") continue
    const at = p.expectedAt
    // Arrived = the truck reached the door ~45 min before the receipt was posted; not arrived yet = null.
    const receipt = p.receipts[0]
    const arrivalOffset = receipt ? Math.round((receipt.at - 45 * 60_000 - at) / 60_000) : null
    out.push({ id: id(), warehouse: p.warehouse, dock: dock(p.warehouse, true), kind: "inbound", ref: { type: "po", id: p.id }, carrier: p.carrier, at, minutes: 60, arrivalOffset })
  }
  void r
  for (const t of transfers) {
    if (t.dispatchedAt && t.dispatchedAt >= today && t.dispatchedAt < dayEnd)
      out.push({ id: id(), warehouse: t.from, dock: dock(t.from, false), kind: "outbound", ref: { type: "transfer", id: t.id }, carrier: "Wayline fleet", at: t.dispatchedAt - 30 * 60_000, minutes: 30, arrivalOffset: 0 })
  }
  return out.sort((a, b) => a.at - b.at)
}

function buildActivity(
  r: Rng,
  src: {
    orders: Order[]
    routes: Route[]
    pos: import("@/lib/domain/types").PurchaseOrder[]
    adjustments: import("@/lib/domain/types").StockAdjustment[]
    transfers: import("@/lib/domain/types").StockTransfer[]
    users: User[]
    now: number
  },
): ActivityEvent[] {
  const out: ActivityEvent[] = []
  const push = (e: Omit<ActivityEvent, "id">) => {
    if (e.at <= src.now) out.push({ ...e, id: "" })
  }
  for (const o of src.orders) {
    const recent = o.createdAt > src.now - 3 * 86_400_000
    if (o.createdBy !== "system" ? recent || r.chance(0.35) : recent && r.chance(0.5))
      push({ at: o.createdAt, actor: o.createdBy, module: "orders", action: "created", entity: { type: "order", id: o.id }, summary: `Created ${o.id} (${o.source.toUpperCase()})` })
    if (o.confirmedAt && o.confirmedAt > src.now - 2 * 86_400_000 && r.chance(0.6))
      push({ at: o.confirmedAt, actor: o.createdBy === "system" ? "USR-08" : o.createdBy, module: "orders", action: "confirmed", entity: { type: "order", id: o.id }, summary: `Confirmed ${o.id}`, diff: [{ field: "Status", from: "Pending review", to: "Confirmed" }] })
    if (o.cancel)
      push({ at: o.cancel.at, actor: o.cancel.by, module: "orders", action: "cancelled", entity: { type: "order", id: o.id }, summary: `Cancelled ${o.id} — ${o.cancel.reason}`, diff: [{ field: "Status", from: o.confirmedAt ? "Confirmed" : "Pending review", to: "Cancelled" }] })
    if (o.hold)
      push({ at: o.hold.at, actor: o.hold.by, module: "orders", action: "put on hold", entity: { type: "order", id: o.id }, summary: `Put ${o.id} on hold — ${o.hold.reason}`, diff: [{ field: "Status", from: "Confirmed", to: "On hold" }] })
  }
  for (const rt of src.routes) {
    if (rt.status === "draft" || rt.date < src.now - 10 * 86_400_000) continue
    push({ at: rt.createdAt, actor: rt.createdBy, module: "routes", action: "planned", entity: { type: "route", id: rt.id }, summary: `Planned ${rt.id} · ${rt.stops.length} stops on ${rt.vehicle}` })
    if (rt.departAt <= src.now && rt.status !== "ready" && rt.status !== "planned")
      push({ at: rt.departAt - 10 * 60_000, actor: rt.createdBy, module: "routes", action: "dispatched", entity: { type: "route", id: rt.id }, summary: `Dispatched ${rt.id} to ${rt.vehicle}`, diff: [{ field: "Status", from: "Ready", to: "Dispatched" }] })
  }
  for (const p of src.pos) {
    push({ at: p.createdAt, actor: p.createdBy, module: "inventory", action: "created", entity: { type: "po", id: p.id }, summary: `Created ${p.id} for ${p.lines.length} lines` })
    for (const rc of p.receipts) push({ at: rc.at, actor: rc.user, module: "inventory", action: "received", entity: { type: "po", id: p.id }, summary: `Received ${rc.lines.reduce((a, l) => a + l.qty, 0)} units on ${p.id}` })
  }
  for (const a of src.adjustments)
    push({ at: a.postedAt ?? a.createdAt, actor: a.createdBy, module: "inventory", action: a.postedAt ? "posted" : "drafted", entity: { type: "adjustment", id: a.id }, summary: `${a.postedAt ? "Posted" : "Drafted"} ${a.id} · ${a.reason.replace(/_/g, " ")}` })
  for (const t of src.transfers)
    if (t.dispatchedAt) push({ at: t.dispatchedAt, actor: t.createdBy, module: "inventory", action: "dispatched", entity: { type: "transfer", id: t.id }, summary: `Dispatched ${t.id} ${t.from} → ${t.to}` })
  // Settings changes and sign-ins.
  const settingsChanges: Array<[number, string, string, string, string]> = [
    [-41, "USR-01", "Order prefix", "OR", "ORD"],
    [-27, "USR-01", "Distance unit", "km", "mi"],
    [-19, "USR-02", "Default service level", "Standard", "Next-day"],
    [-6, "USR-01", "Quiet hours", "Off", "22:00–06:00"],
  ]
  for (const [d, actor, field, from, to] of settingsChanges)
    push({ at: src.now + d * 86_400_000 - 5 * 3_600_000, actor, module: "settings", action: "updated", entity: { type: "user", id: actor }, summary: `Changed ${field.toLowerCase()}`, diff: [{ field, from, to }] })
  out.sort((a, b) => b.at - a.at)
  out.forEach((e, i) => (e.id = `EVT-${String(out.length - i).padStart(5, "0")}`))
  return out
}
