/**
 * My Karvan's fixed tables (P6b): what points buy, how they're earned, what the notification matrix holds, and the devices the demo
 * shows beside this browser. Light on purpose: the pages draw them on the first paint, and the book's mutations check against them.
 * Every figure here is a promise the pages make, listed for Ramin in PROGRESS (P6b, open questions).
 */

/** Points are earned at one per ten dollars of a completed trip (the book's `buildRewards`), so a point is worth ten cents: 1% back. */
export const POINT_CENTS = 10

export type RedeemId = "credit-25" | "credit-50" | "credit-100" | "transfer" | "upgrade"
export type RedeemItem = { id: RedeemId; kind: "credit" | "upgrade" | "transfer"; points: number; valueCents: number }

/** The redeem catalog (§9.6). A travel credit becomes a gift card in the traveler's name, so the checkout's gift card field takes it. */
export const REDEEM_CATALOG: readonly RedeemItem[] = [
  { id: "credit-25", kind: "credit", points: 250, valueCents: 2_500 },
  { id: "credit-50", kind: "credit", points: 500, valueCents: 5_000 },
  { id: "credit-100", kind: "credit", points: 1_000, valueCents: 10_000 },
  { id: "transfer", kind: "transfer", points: 800, valueCents: 8_000 },
  { id: "upgrade", kind: "upgrade", points: 1_500, valueCents: 15_000 },
]

/** How points arrive: the book's own rules (`buildRewards`), and the referral the sidebar's card promises. */
export const EARN_WAYS = [
  { id: "trip", points: null },
  { id: "review", points: 150 },
  { id: "referral", points: 1_000 },
] as const

/** "Give $100, get $100" (the brief's figure, P6a's card): the friend gets $100 off a first trip, and the inviter 1,000 points, worth $100, once the friend has travelled. */
export const REFERRAL_POINTS = 1_000
export const REFERRAL_FRIEND_CENTS = 10_000

export const NOTIFY_TOPICS = ["booking", "payment", "drops", "tips", "news", "security"] as const
export const NOTIFY_CHANNELS = ["email", "sms", "whatsapp", "push"] as const
export type NotifyTopic = (typeof NOTIFY_TOPICS)[number]
export type NotifyChannel = (typeof NOTIFY_CHANNELS)[number]
export type NotifyMatrix = Record<NotifyTopic, Record<NotifyChannel, boolean>>

/** What a new account starts with: the trip's own news everywhere it matters, marketing off until asked, security always by e-mail. */
export const NOTIFY_DEFAULTS: NotifyMatrix = {
  booking: { email: true, sms: true, whatsapp: false, push: true },
  payment: { email: true, sms: false, whatsapp: false, push: true },
  drops: { email: true, sms: false, whatsapp: false, push: false },
  tips: { email: true, sms: false, whatsapp: false, push: false },
  news: { email: false, sms: false, whatsapp: false, push: false },
  security: { email: true, sms: false, whatsapp: false, push: true },
}
/** Security e-mails can't be turned off: a password change or a new sign-in has to reach someone. */
export const NOTIFY_LOCKED: readonly [NotifyTopic, NotifyChannel][] = [["security", "email"]]
export const QUIET_DEFAULT = { on: true, from: "22:00", to: "08:00" }

export function notifyMatrixOf(saved: { matrix: Record<string, Record<string, boolean>> } | undefined): NotifyMatrix {
  const matrix = structuredClone(NOTIFY_DEFAULTS)
  for (const topic of NOTIFY_TOPICS) for (const channel of NOTIFY_CHANNELS) {
    const value = saved?.matrix[topic]?.[channel]
    if (typeof value === "boolean") matrix[topic][channel] = value
  }
  for (const [topic, channel] of NOTIFY_LOCKED) matrix[topic][channel] = true
  return matrix
}

/** The devices the demo shows beside this browser: examples, and the security page says so (DECISIONS P6b.11). */
export const SEEDED_DEVICES = [
  { id: "dev-phone", kind: "phone", name: "iPhone 15", browser: "Safari", city: { en: "Toronto", fa: "تورنتو" }, daysAgo: 0, hoursAgo: 3 },
  { id: "dev-laptop", kind: "laptop", name: "MacBook Air", browser: "Chrome", city: { en: "Toronto", fa: "تورنتو" }, daysAgo: 2, hoursAgo: 0 },
  { id: "dev-tablet", kind: "tablet", name: "Galaxy Tab S9", browser: "Chrome", city: { en: "Montreal", fa: "مونترال" }, daysAgo: 19, hoursAgo: 0 },
] as const

/** Sign-ins kept for the history: 90 days (an open question for Ramin), the seeded ones from the devices above. */
export const SIGN_IN_DAYS = 90
export const SEEDED_SIGN_INS = [
  { id: "sin-1", device: "dev-phone", method: "password", daysAgo: 0, hour: 9, ok: true },
  { id: "sin-2", device: "dev-laptop", method: "magic", daysAgo: 2, hour: 20, ok: true },
  { id: "sin-3", device: "dev-phone", method: "password", daysAgo: 5, hour: 7, ok: false },
  { id: "sin-4", device: "dev-phone", method: "password", daysAgo: 5, hour: 7, ok: true },
  { id: "sin-5", device: "dev-tablet", method: "google", daysAgo: 19, hour: 13, ok: true },
  { id: "sin-6", device: "dev-laptop", method: "password", daysAgo: 33, hour: 18, ok: true },
] as const
