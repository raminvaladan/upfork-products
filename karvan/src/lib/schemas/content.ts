import { z } from "zod"

import { isoInstant, localizedText, photoId } from "./common"
import { JOURNAL_CATEGORIES, HELP_CATEGORIES, FAQ_TOPICS, NOTIFICATION_KINDS, AUDIT_ACTIONS } from "./vocabulary"

export { JOURNAL_CATEGORIES, HELP_CATEGORIES, FAQ_TOPICS, NOTIFICATION_KINDS, AUDIT_ACTIONS }

/** Words and conversations: journal, help, FAQs, support threads, notifications, the audit trail (brief §11). */

// ---- Journal, help, FAQ ------------------------------------------------------------------------------------------

export const articleBlock = z.discriminatedUnion("type", [
  z.object({ type: z.literal("paragraph"), text: localizedText }),
  z.object({ type: z.literal("heading"), text: localizedText }),
  z.object({ type: z.literal("list"), items: z.array(localizedText).min(2) }),
  z.object({ type: z.literal("tip"), text: localizedText }),
  /** A pull quote. `by` names an invented person from the book, or nobody: never a real one. */
  z.object({ type: z.literal("quote"), text: localizedText, by: localizedText.optional() }),
  z.object({ type: z.literal("gallery"), photoIds: z.array(photoId).min(2).max(6), caption: localizedText }),
  /** The places it talks about. One destination maps its own stops, several map one pin each. */
  z.object({ type: z.literal("map"), destinationIds: z.array(z.string()).min(1), caption: localizedText }),
  z.object({ type: z.literal("tours"), tourSlugs: z.array(z.string()).min(1).max(3), title: localizedText }),
])
export type ArticleBlock = z.infer<typeof articleBlock>


export const journalPost = z.object({
  id: z.string().regex(/^jrn-[a-z0-9-]+$/),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  category: z.enum(JOURNAL_CATEGORIES),
  title: localizedText,
  excerpt: localizedText,
  /** Days before today it went out: dates move with today. */
  ageDays: z.number().int().min(1),
  authorId: z.string(),
  coverPhotoId: photoId,
  /** Places it is about, so a destination page can link to it. */
  destinationIds: z.array(z.string()),
  blocks: z.array(articleBlock).min(3),
})
export type JournalPost = z.infer<typeof journalPost>

export const helpCategoryId = z.enum(HELP_CATEGORIES)

export const helpCategory = z.object({ id: helpCategoryId, name: localizedText, description: localizedText })
export type HelpCategory = z.infer<typeof helpCategory>

export const helpArticle = z.object({
  id: z.string().regex(/^hlp-[a-z0-9-]+$/),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  category: helpCategoryId,
  title: localizedText,
  summary: localizedText,
  blocks: z.array(articleBlock).min(2),
})
export type HelpArticle = z.infer<typeof helpArticle>


export const faq = z.object({
  id: z.string().regex(/^faq-[a-z0-9-]+$/),
  topic: z.enum(FAQ_TOPICS),
  question: localizedText,
  answer: localizedText,
  order: z.number().int(),
})
export type Faq = z.infer<typeof faq>

// ---- Support threads (§11, §9.9, §10.11) ----------------------------------------------------------------------------

export const threadMessage = z.object({
  id: z.string(),
  from: z.enum(["customer", "staff"]),
  staffId: z.string().nullable(),
  /** Written in the thread's language. */
  body: z.string().min(1),
  createdAt: isoInstant,
  /** How staff sent it from the console (P7b). Nothing leaves the demo: the row is the record that it was written. */
  channel: z.enum(["email", "whatsapp", "portal"]).optional(),
  /** The console template it started from: confirmation, reminder, payment link, pre-trip, departure note, or none. */
  template: z.string().optional(),
})
export type ThreadMessage = z.infer<typeof threadMessage>

/** Who wrote in when they have no account. The contact page sets it, and `customerId` is then "" unless a booking reference matched. */
export const threadGuest = z.object({ name: z.string().min(1), email: z.string().min(1), phone: z.string().nullable(), bookingRef: z.string().nullable() })
export type ThreadGuest = z.infer<typeof threadGuest>

export const thread = z.object({
  id: z.string().regex(/^TCK-\d{4}$/),
  /** "" for a guest from the contact page: see `guest`. */
  customerId: z.string(),
  guest: threadGuest.optional(),
  /** Set when it asks for a video call: the instant chosen, in UTC. */
  callAt: isoInstant.optional(),
  bookingId: z.string().nullable(),
  /** A conversation happens in one language. */
  language: z.enum(["en", "fa"]),
  subject: z.string().min(1),
  topic: z.enum(["booking", "payment", "documents", "change", "complaint", "general"]),
  priority: z.enum(["low", "normal", "high", "urgent"]),
  status: z.enum(["open", "waiting", "resolved"]),
  assigneeId: z.string(),
  satisfaction: z.number().int().min(1).max(5).nullable(),
  /** Staff's last read and the traveler's, for the unread states. */
  unreadByStaff: z.boolean(),
  unreadByCustomer: z.boolean(),
  messages: z.array(threadMessage).min(1),
})
export type Thread = z.infer<typeof thread>

// ---- Notifications and audit (§11, §9.10, §10.3 row 11) ----------------------------------------------------------------


export const notification = z.object({
  id: z.string().regex(/^ntf-[a-z0-9]+$/),
  audience: z.enum(["traveler", "staff"]),
  /** The customer or staff member it belongs to. */
  recipientId: z.string(),
  kind: z.enum(NOTIFICATION_KINDS),
  title: localizedText,
  body: localizedText,
  /** A route in the registry, filled. */
  href: z.string(),
  read: z.boolean(),
  createdAt: isoInstant,
})
export type Notification = z.infer<typeof notification>

export const auditAction = z.enum(AUDIT_ACTIONS)
export type AuditAction = z.infer<typeof auditAction>

export const auditEvent = z.object({
  id: z.string().regex(/^aud-[a-z0-9]+$/),
  actorId: z.string(),
  action: auditAction,
  entityType: z.enum(["booking", "payment", "refund", "invoice", "departure", "tour", "destination", "extra", "stay", "customer", "review", "coupon", "lead", "ticket", "settings", "session"]),
  entityId: z.string(),
  /** From the documentation ranges (RFC 5737), never a real address. */
  ip: z.string(),
  createdAt: isoInstant,
  /** What changed, as codes and numbers the console words (P7b): `from`/`to` statuses or departures, totals in cents, a reason as typed. */
  detail: z.record(z.string(), z.union([z.string(), z.number(), z.null()])).optional(),
})
export type AuditEvent = z.infer<typeof auditEvent>

export const emailTemplate = z.object({
  id: z.string().regex(/^[a-z-]+$/),
  name: localizedText,
  subject: localizedText,
  body: localizedText,
  /** `{{name}}`-style placeholders the template may use. */
  variables: z.array(z.string()),
})
export type EmailTemplate = z.infer<typeof emailTemplate>
