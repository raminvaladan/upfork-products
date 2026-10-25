/**
 * Canonical IDs. One format per entity, used in the UI, in URLs (case-insensitive) and in every reference.
 * Prefixes for new records come from Settings › Numbering.
 */
import type { EntityType } from "./types"

export interface Numbering {
  order: string
  shipment: string
  route: string
  po: string
  transfer: string
  adjustment: string
}

export const DEFAULT_NUMBERING: Numbering = {
  order: "ORD",
  shipment: "SHP",
  route: "RT",
  po: "PO",
  transfer: "TRF",
  adjustment: "ADJ",
}

export const pad = (n: number, w: number) => String(n).padStart(w, "0")

export const orderId = (n: number, p = DEFAULT_NUMBERING.order) => `${p}-${n}`
export const shipmentId = (n: number, p = DEFAULT_NUMBERING.shipment) => `${p}-${n}`
export const routeId = (year: number, n: number, p = DEFAULT_NUMBERING.route) => `${p}-${year}-${pad(n, 4)}`
export const poId = (year: number, n: number, p = DEFAULT_NUMBERING.po) => `${p}-${year}-${pad(n, 5)}`
export const transferId = (year: number, n: number, p = DEFAULT_NUMBERING.transfer) => `${p}-${year}-${pad(n, 5)}`
export const adjustmentId = (year: number, n: number, p = DEFAULT_NUMBERING.adjustment) => `${p}-${year}-${pad(n, 5)}`

const TRACK_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"

/** Tracking codes like WYL-7K4P-92QD: no 0/O/1/I/L so customers can read them over the phone. */
export function trackingCode(rand: () => number): string {
  const block = () => Array.from({ length: 4 }, () => TRACK_ALPHABET[Math.floor(rand() * TRACK_ALPHABET.length)]).join("")
  return `WYL-${block()}-${block()}`
}

/** Normalises an ID from a URL ("ord-2040" → "ORD-2040"). */
export const canonical = (raw: string) => decodeURIComponent(raw).trim().toUpperCase()

/** Where a record lives. */
export function entityHref(type: EntityType, id: string): string {
  const e = encodeURIComponent(id)
  switch (type) {
    case "order":
      return `/orders/${e}`
    case "shipment":
      return `/shipments/${e}`
    case "route":
      return `/routes/${e}`
    case "vehicle":
      return `/fleet/${e}`
    case "driver":
      return `/drivers/${e}`
    case "client":
      return `/clients/${e}`
    case "supplier":
      return `/suppliers/${e}`
    case "product":
      return `/products/${e}`
    case "warehouse":
      return `/warehouses/${e}`
    case "po":
      return `/purchase-orders/${e}`
    case "transfer":
      return `/stock-transfers/${e}`
    case "adjustment":
      return `/stock-adjustments/${e}`
    case "user":
      return `/settings/team?user=${e}`
    case "exception":
      return `/exceptions?x=${e}`
  }
}

/** Guesses an entity type from an ID's shape (used by the command palette and activity log links). */
export function typeOfId(id: string): EntityType | null {
  const u = id.toUpperCase()
  if (/^ORD-\d+$/.test(u)) return "order"
  if (/^SHP-\d+$/.test(u)) return "shipment"
  if (/^RT-\d{4}-\d+$/.test(u)) return "route"
  if (/^(TRK|VAN|RFR|BIKE)-\d+$/.test(u)) return "vehicle"
  if (/^DRV-\d+$/.test(u)) return "driver"
  if (/^CLI-\d+$/.test(u)) return "client"
  if (/^SUP-\d+$/.test(u)) return "supplier"
  if (/^PO-\d{4}-\d+$/.test(u)) return "po"
  if (/^TRF-\d{4}-\d+$/.test(u)) return "transfer"
  if (/^ADJ-\d{4}-\d+$/.test(u)) return "adjustment"
  if (/^WH-(NY|NJ)-[A-Z]$/.test(u)) return "warehouse"
  if (/^[A-Z]{3}-\d{4}$/.test(u)) return "product"
  return null
}
