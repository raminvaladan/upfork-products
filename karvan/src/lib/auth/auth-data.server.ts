import "server-only"

import { reviewsApi } from "@/lib/api/bookings"
import { toursApi } from "@/lib/api/catalog"
import type { Locale } from "@/lib/i18n/locales"
import { publicAuthor } from "@/lib/site/review-author"

/** Each sign-in page's own photograph, and the place it shows, in the order the pages take their quotes. */
export const AUTH_PAGES = {
  login: "auth-login",
  register: "auth-register",
  "forgot-password": "dest-kyoto-nature",
  "reset-password": "auth-reset-password",
  "verify-email": "auth-verify-email",
  "two-factor": "dest-dubai-nature",
  "magic-link": "dest-ha-long-bay-nature",
  onboarding: "dest-iceland-cover",
} as const
export type AuthPage = keyof typeof AUTH_PAGES

export type AuthQuote = { id: string; text: string; by: string; trip: string }

const PER_PAGE = 3

/**
 * Three travelers' words per page, from the book's own published reviews in the page's language (never invented ones): five stars,
 * one or two sentences, and a different three on every page, so moving from sign-in to register doesn't repeat a voice.
 */
export async function authQuotes(locale: Locale, page: AuthPage): Promise<AuthQuote[]> {
  const [reviews, cards] = await Promise.all([reviewsApi.list({ filter: { status: "published" }, pageSize: 0 }), toursApi.cards()])
  const titles = new Map(cards.map((card) => [card.id, card.title[locale]]))
  const short = reviews.items
    .filter((review) => review.language === locale && review.rating === 5 && review.body.length >= 60 && review.body.length <= 150 && !review.body.includes("\n") && titles.has(review.tourId))
    .sort((a, b) => a.id.localeCompare(b.id))
  const index = Object.keys(AUTH_PAGES).indexOf(page)
  const start = (index * PER_PAGE) % Math.max(1, short.length - PER_PAGE)
  return short.slice(start, start + PER_PAGE).map((review) => ({ id: review.id, text: review.body, by: publicAuthor(review, locale).name, trip: titles.get(review.tourId) as string }))
}
