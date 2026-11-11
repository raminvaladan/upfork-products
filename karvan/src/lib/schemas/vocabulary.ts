/**
 * Every closed list in the data layer, with no zod behind it. A component that needs the statuses for a filter, or the mock's
 * generators, import from here and pay nothing: `import { BOOKING_STATUSES } from "@/lib/schemas/commerce"` would pull all of
 * zod in with one array (docs/LESSONS.md, P2a; ESLint guards it in lib/mock and lib/api).
 */

export const REGIONS = ["asia", "europe", "mena", "africa", "americas", "oceania"] as const
export const TRAVEL_STYLES = ["adventure", "cultural", "beach", "honeymoon", "wildlife", "family", "wellness", "luxury"] as const
export const GROUP_TYPES = ["small_group", "private", "family"] as const
export const ACCOMMODATION_LEVELS = ["comfort", "superior", "luxury"] as const
/** The site's booking channels (§10.3 row 10). */
export const CHANNELS = ["direct", "organic", "paid", "agents", "referrals"] as const
export const DISPLAY_CURRENCIES = ["USD", "EUR", "GBP", "AED", "TRY", "IRT"] as const

export const DESTINATION_PHOTO_SLOTS = ["cover", "landmark", "street", "food", "nature", "aerial"] as const
export const STAY_TYPES = ["hotel", "boutique", "riad", "ryokan", "lodge", "camp", "resort", "guesthouse", "cruise"] as const
export const AMENITIES = [
  "wifi",
  "breakfast",
  "pool",
  "spa",
  "restaurant",
  "bar",
  "gym",
  "garden",
  "terrace",
  "airport_shuttle",
  "air_conditioning",
  "family_rooms",
  "beach",
  "view",
  "hot_spring",
  "fireplace",
] as const
export const EXTRA_TYPES = ["insurance", "transfer", "activity", "upgrade", "night"] as const
export const EXTRA_UNITS = ["per_person", "per_booking"] as const
export const MEALS = ["breakfast", "lunch", "dinner"] as const
/** A tour in the catalog (P7c): on the site, waiting, set to go on at a time, or taken off for good. No status is the seed's: published. */
export const TOUR_STATUSES = ["published", "draft", "scheduled", "archived"] as const
/** How a hotel or camp is paid (P7c's stays): what the contract says, never a number someone could misread. */
export const PAYMENT_TERMS = ["prepaid", "on_arrival", "net_30", "net_60"] as const

/** §10.3's pipeline, in its order. */
export const BOOKING_STATUSES = ["pending", "confirmed", "deposit_paid", "fully_paid", "completed", "cancelled"] as const
export const PAYMENT_METHODS = ["card", "paypal", "wallet", "bank_transfer", "usdt", "gift_card"] as const
export const REVIEW_SCORES = ["guide", "accommodation", "value", "itinerary"] as const
export const LEAD_STAGES = ["new", "contacted", "proposal", "negotiation", "won", "lost"] as const

export const TRAVELER_KINDS = ["adult", "child", "infant"] as const
export const DIETARY = ["vegetarian", "vegan", "halal", "kosher", "gluten_free", "nut_allergy", "lactose_free"] as const
/** The seven roles of §10.17 (DECISIONS B18). */
export const ROLES = ["admin", "manager", "sales", "operations", "support", "finance", "content"] as const
export const PERMISSIONS = [
  "bookings.read",
  "bookings.write",
  "departures.write",
  "catalog.write",
  "customers.read",
  "customers.write",
  "finance.read",
  "finance.write",
  "marketing.write",
  "content.write",
  "support.write",
  "partners.write",
  "reports.read",
  "settings.write",
  "team.write",
] as const

export const JOURNAL_CATEGORIES = ["guides", "food", "culture", "planning", "stories"] as const
export const HELP_CATEGORIES = ["booking", "payments", "changes", "documents", "on-the-road", "account"] as const
export const FAQ_TOPICS = ["general", "booking", "payments", "visas", "changes", "travel", "safety"] as const
export const NOTIFICATION_KINDS = ["booking", "payment", "deal", "system"] as const
export const AUDIT_ACTIONS = [
  "booking.created",
  "booking.status_changed",
  "booking.edited",
  "booking.note_added",
  "booking.rescheduled",
  "booking.assigned",
  "booking.message_sent",
  "payment.recorded",
  "payment.failed",
  "refund.requested",
  "refund.approved",
  "refund.rejected",
  "invoice.sent",
  "departure.guide_assigned",
  "departure.capacity_changed",
  "departure.created",
  "departure.edited",
  "departure.messaged",
  "departure.blackout_added",
  "departure.blackout_removed",
  "tour.edited",
  "tour.published",
  "tour.created",
  "tour.unpublished",
  "tour.scheduled",
  "tour.archived",
  "tour.repriced",
  "destination.edited",
  "extra.edited",
  "extra.created",
  "stay.edited",
  "customer.edited",
  "customer.note_added",
  "review.approved",
  "review.replied",
  "review.hidden",
  "coupon.created",
  "lead.stage_changed",
  "lead.assigned",
  "ticket.assigned",
  "ticket.resolved",
  "settings.changed",
  "user.signed_in",
] as const
