import type { Locale } from "@/lib/i18n/locales"
import type { Review } from "@/lib/schemas/commerce"

const ANONYMOUS = { en: "A Karvan traveler", fa: "یکی از مسافران کاروان" } as const

/**
 * Who a review is by, as anyone reading the public site sees it. A review published anonymously (§9.7, P6b) shows no name and no avatar
 * of its own anywhere public: the tour page, the styles pages, the home's wall and the sign-in quotes all read it through here. The
 * country stays, as it does on every review. Only the console (P7d) sees who wrote it.
 */
export function publicAuthor(review: Pick<Review, "id" | "authorName" | "customerId" | "anonymous">, locale: Locale) {
  if (review.anonymous) return { name: ANONYMOUS[locale], seed: review.id }
  return { name: review.authorName, seed: review.customerId ?? review.authorName }
}
