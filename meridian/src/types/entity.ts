/** A legal entity of the workspace (§10.1 multi-entity switcher; §13 `entities`). */
export type Entity = {
  id: EntityId
  name: string
  /** Short name for tight spots (table cells, chips). */
  shortName: string
  /** Base currency: switching entity switches the currency formatter. */
  currency: Currency
  /** Fiscal year label shown under the name, e.g. "FY2026". */
  fiscalYear: string
  country: string
  /** The letterhead on its invoices (§12.18 "From"): invented addresses, 555-01xx phones. */
  address: string
  phone: string
}

export const entityIds = ["holdings", "europe", "capital"] as const
export type EntityId = (typeof entityIds)[number]

export const currencies = ["USD", "EUR"] as const
export type Currency = (typeof currencies)[number]
