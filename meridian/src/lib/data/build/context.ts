import { addDays, type ISODay } from "@/lib/data/dates"
import { entityById } from "@/lib/data/entities"
import { createRng, money, type Rng } from "@/lib/data/seed"
import type { Currency, Entity, EntityId } from "@/types/entity"

/**
 * What every fixture builder gets: the entity, its scale, the day the workspace is built for and seeded randomness.
 * Holdings is the book the brief's §12 targets describe (scale 1); Europe and Capital are smaller books with their own
 * accounts, institutions, record numbers and noise, in their own base currency (no FX conversion anywhere).
 */

export type EntityProfile = {
  /** Amounts relative to Holdings. */
  scale: number
  /** The newest invoice number (Holdings: #5099). */
  lastInvoice: number
}

export const entityProfiles: Record<EntityId, EntityProfile> = {
  holdings: { scale: 1, lastInvoice: 5099 },
  europe: { scale: 0.42, lastInvoice: 3099 },
  capital: { scale: 0.64, lastInvoice: 7099 },
}

export type BuildContext = {
  entity: Entity
  entityId: EntityId
  currency: Currency
  profile: EntityProfile
  /** The workspace day the data is built for (§13: every date is relative to it). */
  today: ISODay
  /** The app clock's instant, for date-times ("synced 18 min ago"). */
  now: Date
  /** A seeded stream for this entity and purpose. */
  rng: (...parts: (string | number)[]) => Rng
  /** Scales a Holdings amount to this entity, in cents. */
  amount: (value: number) => number
  /** `today` plus `offset` days. */
  day: (offset: number) => ISODay
  /** The app clock minus `minutes`, as an ISO date-time. */
  ago: (minutes: number) => string
  /** A record id unique across entities: `id("acc", "checking")` → "acc-holdings-checking". */
  id: (kind: string, key: string | number) => string
}

export function createContext(entityId: EntityId, today: ISODay, now: Date): BuildContext {
  const entity = entityById(entityId)
  const profile = entityProfiles[entityId]
  return {
    entity,
    entityId,
    currency: entity.currency,
    profile,
    today,
    now,
    rng: (...parts) => createRng(entityId, ...parts),
    amount: (value) => money(value * profile.scale),
    day: (offset) => addDays(today, offset),
    ago: (minutes) => new Date(now.getTime() - minutes * 60_000).toISOString(),
    id: (kind, key) => `${kind}-${entityId}-${key}`,
  }
}
