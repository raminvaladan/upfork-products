import "server-only"

import type { Locale } from "@/lib/i18n/locales"

import { giftContent } from "./gift-cards"

/** Each design's line, in one language: all a client needs of the gift words to draw the card, so `/checkout` doesn't carry the page's copy. */
export const giftLines = (locale: Locale) => Object.fromEntries(giftContent.designs.map((design) => [design.id, design.line[locale]]))
