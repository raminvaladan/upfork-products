import { siteConfig } from "@/lib/site-config"
import type { Entity, EntityId } from "@/types/entity"

/**
 * The workspace's entities (§10.1). Named after the product, so renaming `siteConfig.name` renames them too.
 * Phase 3's data layer (§13) keys every account, transaction and invoice to one of these ids.
 */
export const entities: Entity[] = [
  {
    id: "holdings",
    name: `${siteConfig.name} Holdings Inc.`,
    shortName: `${siteConfig.name} Holdings`,
    currency: "USD",
    fiscalYear: "FY2026",
    country: "United States",
  },
  {
    id: "europe",
    name: `${siteConfig.name} Europe GmbH`,
    shortName: `${siteConfig.name} Europe`,
    currency: "EUR",
    fiscalYear: "FY2026",
    country: "Germany",
  },
  {
    id: "capital",
    name: `${siteConfig.name} Capital LLC`,
    shortName: `${siteConfig.name} Capital`,
    currency: "USD",
    fiscalYear: "FY2026",
    country: "United States",
  },
]

export const defaultEntityId: EntityId = "holdings"

export function entityById(id: EntityId): Entity {
  return entities.find((entity) => entity.id === id) ?? entities[0]
}
