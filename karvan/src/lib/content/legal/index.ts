import type { LegalDoc, LegalSlug } from "@/lib/content/types"

import { bookingConditionsDoc } from "./booking-conditions"
import { cookiesDoc } from "./cookies"
import { privacyDoc } from "./privacy"
import { termsDoc } from "./terms"

export { storageKeys } from "./storage-keys"

/** The four legal pages, by the slug in their address. */
export const legalDocs: Record<LegalSlug, LegalDoc> = {
  terms: termsDoc,
  privacy: privacyDoc,
  cookies: cookiesDoc,
  "booking-conditions": bookingConditionsDoc,
}
