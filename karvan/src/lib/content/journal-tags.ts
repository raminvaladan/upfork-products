import type { LocalizedText } from "@/lib/schemas/common"

/** The journal's tags. The book's posts have a category and places; these say what a reader would look for across both. A word for each, in both languages, and each post's few. */
export const JOURNAL_TAGS = {
  iran: { en: "Iran", fa: "ایران" },
  food: { en: "Food", fa: "غذا" },
  "first-trip": { en: "First big trip", fa: "اولین سفر بزرگ" },
  families: { en: "With children", fa: "سفر با بچه‌ها" },
  walking: { en: "On foot", fa: "پیاده‌روی" },
  wildlife: { en: "Wildlife", fa: "حیات وحش" },
  money: { en: "Money", fa: "پول و هزینه" },
  paperwork: { en: "Paperwork", fa: "مدارک و کاغذبازی" },
  "when-to-go": { en: "When to go", fa: "بهترین زمان سفر" },
  "slow-days": { en: "Slow days", fa: "سفر آهسته" },
  "behind-the-scenes": { en: "Behind the scenes", fa: "پشت صحنه" },
} as const satisfies Record<string, LocalizedText>

export type JournalTag = keyof typeof JOURNAL_TAGS

export const POST_TAGS: Record<string, JournalTag[]> = {
  "the-first-hour-after-landing": ["first-trip", "paperwork"],
  "a-day-in-petra": ["walking", "slow-days"],
  "applying-for-a-schengen-visa": ["paperwork", "first-trip"],
  "cappadocia-balloons-honestly": ["when-to-go", "money"],
  "eating-in-istanbul-by-neighbourhood": ["food", "slow-days"],
  "great-migration-month-by-month": ["wildlife", "when-to-go"],
  "how-to-read-a-cancellation-policy": ["money", "paperwork"],
  "iceland-winter-or-summer": ["when-to-go", "walking"],
  "inca-trail-and-altitude-packing": ["walking", "first-trip"],
  "kyoto-autumn-colours-and-when-to-see-them": ["when-to-go", "slow-days"],
  "maldives-on-a-sensible-budget": ["money", "first-trip"],
  "small-group-or-private": ["first-trip", "behind-the-scenes"],
  "street-food-in-marrakech": ["food", "first-trip"],
  "swiss-alps-with-children": ["families", "walking"],
  "the-persian-table-in-shiraz": ["iran", "food"],
  "three-days-in-isfahan": ["iran", "slow-days"],
  "what-a-tour-designer-does": ["behind-the-scenes", "slow-days"],
  "yazd-qanats-and-the-desert-city": ["iran", "walking"],
}
