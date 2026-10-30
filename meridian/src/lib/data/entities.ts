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
    address: "Suite 149, 450 Harbor Point Drive, San Diego, CA 92101, United States",
    phone: "+1 (555) 0100-2000",
  },
  {
    id: "europe",
    name: `${siteConfig.name} Europe GmbH`,
    shortName: `${siteConfig.name} Europe`,
    currency: "EUR",
    fiscalYear: "FY2026",
    country: "Germany",
    address: "Hafenstraße 12, 20457 Hamburg, Germany",
    phone: "+49 40 555 0100",
  },
  {
    id: "capital",
    name: `${siteConfig.name} Capital LLC`,
    shortName: `${siteConfig.name} Capital`,
    currency: "USD",
    fiscalYear: "FY2026",
    country: "United States",
    address: "18th Floor, 77 Lantern Street, Boston, MA 02110, United States",
    phone: "+1 (555) 0100-3000",
  },
]

export const defaultEntityId: EntityId = "holdings"

export function entityById(id: EntityId): Entity {
  return entities.find((entity) => entity.id === id) ?? entities[0]
}
