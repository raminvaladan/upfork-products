import { readOverlay } from "@/lib/api/overlay-store"
import { DANIEL_ID, SARA_ID } from "@/lib/mock/ids"

/**
 * What a session's person is called and how their avatar is drawn, for the header, from the overlay alone: this runs on every page, so it
 * imports nothing heavier than the overlay's reader. Null for the demo's own two people, whom the shell data already names.
 */
export function sessionPerson(customer: string | null): { name: string; seed: string } | null {
  if (!customer || customer === SARA_ID || customer === DANIEL_ID) return null
  const row = readOverlay().collections.customers?.created[customer] as unknown as { name: { en: string }; avatarSeed: string } | undefined
  return row ? { name: row.name.en, seed: row.avatarSeed } : null
}
