/** Every threshold the app uses to judge something, defined once. */
import type { DocStatus, StockHealth } from "./status"

export const STOCK_HEALTH_RATIO = { healthy: 1.5, watch: 1 } as const

/** Stock health = available ÷ reorder point → Healthy ≥ 1.5 · Watch 1–1.5 · Low 0–1 · Out = 0. */
export function stockHealth(available: number, reorderPoint: number): StockHealth {
  if (available <= 0) return "out"
  const r = reorderPoint > 0 ? available / reorderPoint : Infinity
  if (r >= STOCK_HEALTH_RATIO.healthy) return "healthy"
  if (r >= STOCK_HEALTH_RATIO.watch) return "watch"
  return "low"
}

export const DOC_EXPIRING_DAYS = 30

export function docStatus(expiresAt: number, now: number): DocStatus {
  if (expiresAt <= now) return "expired"
  if (expiresAt - now <= DOC_EXPIRING_DAYS * 86_400_000) return "expiring"
  return "valid"
}

/** A vehicle counts as delayed when it is this far behind plan, or a stop's ETA passes its window. */
export const DELAY_MINUTES = 15

/** Warehouse utilisation at or above this raises an exception. */
export const CAPACITY_CRITICAL = 0.9
export const CAPACITY_WARNING = 0.8

/** Clients without an order for this many days are dormant. */
export const DORMANT_DAYS = 60

/** Adjustments worth more than this need evidence and an approver. */
export const ADJUSTMENT_APPROVAL_VALUE = 1000

/** On-time target shown on charts and used by client SLAs unless the client has its own. */
export const ON_TIME_TARGET = 0.95

/** Routes depart this long after "Loading" starts. */
export const LOADING_WINDOW_MIN = 120

/** Hours-of-service limits for drivers (local delivery). */
export const HOS = { dayHours: 11, weekHours: 60 } as const

/** Reefer excursion: readings outside the vehicle's range for this many minutes. */
export const EXCURSION_MINUTES = 10
