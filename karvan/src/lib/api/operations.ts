import { addDays, type ISODate } from "@/lib/clock"
import type { Coupon, GiftCard, Lead } from "@/lib/schemas/commerce"
import type { AuditEvent, Notification, Thread } from "@/lib/schemas/content"
import type { NewContact, NewLead, GiftPurchase } from "@/lib/mock/mutations"

import { ApiError, paginate, service, withBook, type ListQuery } from "./client"

/** The console's other rooms: reports, marketing, pipeline, support, and the words (§10.3, §10.6, §10.11, §10.13, §10.15). */

export type Period = { from: ISODate; to: ISODate }

export const reportsApi = service("reports", {
  /** §10.3 whole, for one period. Everything in it is computed. */
  dashboard: (period?: Period) =>
    withBook("reports.dashboard", (book) => {
      const db = book.live()
      return book.dashboard.dashboard(db, period ?? book.dashboard.rangeOfLastDays(db.today, 30))
    }),
  /** Last N days ending today, so a page need not do date maths. */
  periodOfLastDays: (days: number) => withBook("reports.periodOfLastDays", (book) => book.dashboard.rangeOfLastDays(book.live().today, days)),
  kpis: (period: Period) => withBook("reports.kpis", (book) => book.dashboard.kpis(book.live(), period)),
  funnel: (period: Period) => withBook("reports.funnel", (book) => book.dashboard.funnel(book.live(), period)),
  revenue: (period: Period) => withBook("reports.revenue", (book) => book.dashboard.revenueSeries(book.live(), period)),
  audit: (query?: ListQuery<AuditEvent>) => withBook("reports.audit", (book) => paginate(book.live().audit, query)),
})

export const marketingApi = service("marketing", {
  coupons: (query?: ListQuery<Coupon>) =>
    withBook("marketing.coupons", (book) => {
      const db = book.live()
      const page = paginate(db.coupons, query)
      return { ...page, items: page.items.map((coupon) => book.core.couponView(db, coupon)) }
    }),
  /** A code typed at checkout: valid and usable right now, or a reason. */
  checkCoupon: (code: string) =>
    withBook("marketing.checkCoupon", (book) => {
      const db = book.live()
      const coupon = db.coupons.find((item) => item.code === code.trim().toUpperCase())
      if (!coupon) throw new ApiError("invalid", "This code doesn't exist")
      const view = book.core.couponView(db, coupon)
      if (view.status !== "active") throw new ApiError("invalid", `This code is ${view.status}`)
      return view
    }),
  /** The same question with a reason you can show, for the booking widget and the checkout: `unknown` for a code that doesn't exist, otherwise the coupon with its status. */
  lookupCoupon: (code: string) =>
    withBook("marketing.lookupCoupon", (book) => {
      const db = book.live()
      const coupon = db.coupons.find((item) => item.code === code.trim().toUpperCase())
      return coupon ? book.core.couponView(db, coupon) : null
    }),
  /** A gift card by its code, as typed, with what's left on it. Null for a code nobody has. */
  lookupGiftCard: (code: string) => withBook("marketing.lookupGiftCard", (book) => book.mutations.findGiftCard(book.live(), code)),
  /** A gift card paid for at checkout. Once per draft. */
  buyGiftCard: (input: GiftPurchase) => withBook("marketing.buyGiftCard", (book) => book.mutations.buyGiftCard(book.live(), input)),
  /** The home page's Offers (§10.13): running today. */
  featuredCoupons: () =>
    withBook("marketing.featuredCoupons", (book) => {
      const db = book.live()
      return db.coupons.filter((coupon) => coupon.featured && coupon.startsAt <= db.today && coupon.endsAt >= db.today)
    }),
  giftCards: (query?: ListQuery<GiftCard>) =>
    withBook("marketing.giftCards", (book) => {
      const db = book.live()
      const page = paginate(db.giftCards, query)
      return { ...page, items: page.items.map((card) => book.core.giftCardView(db, card)) }
    }),
  banners: () => withBook("marketing.banners", (book) => book.live().banners),
  /** The announcement bar's message today, if any. */
  activeBanner: () =>
    withBook("marketing.activeBanner", (book) => {
      const db = book.live()
      return db.banners.find((item) => item.active && item.startsAt <= db.today && item.endsAt >= db.today) ?? null
    }),
})

export const leadsApi = service("leads", {
  list: (query?: ListQuery<Lead>) => withBook("leads.list", (book) => paginate(book.live().leads, { pageSize: 0, ...query })),
  detail: (id: string) =>
    withBook("leads.detail", (book) => {
      const db = book.live()
      const lead = book.byId(db.leads, id)
      if (!lead) return null
      return { lead, destination: book.byId(db.destinations, lead.destinationId) ?? null, owner: book.byId(db.staff, lead.ownerId) ?? null, booking: lead.bookingId ? (book.byId(db.bookings, lead.bookingId) ?? null) : null }
    }),
  /** /plan-a-trip's request. The designer who'll answer comes back with it, for the success screen. */
  create: (input: NewLead) =>
    withBook("leads.create", (book) => {
      const db = book.live()
      const lead = book.mutations.createLead(db, input)
      const owner = book.byId(db.staff, lead.ownerId)
      return { lead, owner: owner ? { name: owner.name, title: owner.title, seed: owner.avatarSeed, languages: owner.languages } : null }
    }),
  setStage: (id: string, stage: Lead["stage"]) => withBook("leads.setStage", (book) => book.mutations.updateRecord(book.live(), "leads", id, { stage })),
})

export const supportApi = service("support", {
  threads: (query?: ListQuery<Thread>) => withBook("support.threads", (book) => paginate(book.live().threads, { pageSize: 0, ...query })),
  threadsOf: (customerId: string) => withBook("support.threadsOf", (book) => book.live().threads.filter((thread) => thread.customerId === customerId)),
  thread: (id: string) =>
    withBook("support.thread", (book) => {
      const db = book.live()
      const thread = book.byId(db.threads, id)
      if (!thread) return null
      return { thread, customer: book.byId(db.customers, thread.customerId) ?? null, booking: thread.bookingId ? (book.byId(db.bookings, thread.bookingId) ?? null) : null, assignee: book.byId(db.staff, thread.assigneeId) ?? null }
    }),
  send: (id: string, from: "customer" | "staff", body: string, staffId?: string) => withBook("support.send", (book) => book.mutations.sendThreadMessage(book.live(), id, from, body, staffId ?? null)),
  setStatus: (id: string, status: Thread["status"]) => withBook("support.setStatus", (book) => book.mutations.updateRecord(book.live(), "threads", id, { status })),
  /** The contact page's form and its video-call picker. Loads the book: a form's submit is intent. */
  createContact: (input: NewContact) => withBook("support.createContact", (book) => book.mutations.createContactThread(book.live(), input)),
  notifications: (recipientId: string, query?: ListQuery<Notification>) =>
    withBook("support.notifications", (book) => {
      const own = book.live().notifications.filter((item) => item.recipientId === recipientId)
      return paginate(own, { sort: { by: "createdAt", direction: "desc" }, pageSize: 0, ...query })
    }),
  markRead: (recipientId: string, ids?: string[]) => withBook("support.markRead", (book) => book.mutations.markNotificationsRead(book.live(), recipientId, ids)),
})

/**
 * Journal, help and FAQs. Each is a chunk of its own, not part of the book, because a traveler's account never needs them. The
 * dates in a post move with today, so they come from here and never from the file.
 */

export const contentApi = service("content", {
  journal: () =>
    withBook("content.journal", async (book) => {
      const { journalPosts } = await import("@/lib/mock/content/journal")
      const today = book.live().today
      return journalPosts.map((post) => ({ ...post, publishedOn: addDays(today, -post.ageDays) })).sort((a, b) => b.publishedOn.localeCompare(a.publishedOn))
    }),
  journalPost: (slug: string) =>
    withBook("content.journalPost", async (book) => {
      const { journalPosts } = await import("@/lib/mock/content/journal")
      const post = journalPosts.find((item) => item.slug === slug)
      if (!post) return null
      const db = book.live()
      return { post, publishedOn: addDays(db.today, -post.ageDays), author: book.byId(db.staff, post.authorId) ?? null }
    }),
  help: () =>
    withBook("content.help", async () => {
      const { helpCategories, helpArticles } = await import("@/lib/mock/content/support-content")
      return { categories: helpCategories, articles: helpArticles }
    }),
  helpArticle: (category: string, slug: string) =>
    withBook("content.helpArticle", async () => {
      const { helpArticles } = await import("@/lib/mock/content/support-content")
      return helpArticles.find((item) => item.category === category && item.slug === slug) ?? null
    }),
  faqs: () =>
    withBook("content.faqs", async () => {
      const { faqs } = await import("@/lib/mock/content/support-content")
      return faqs
    }),
  emailTemplates: () =>
    withBook("content.emailTemplates", async () => {
      const { emailTemplates } = await import("@/lib/mock/content/support-content")
      return emailTemplates
    }),
})

/** The Demo Navigator's "Reset demo data" (§4): drops the visitor's changes and every cached answer with them. */
export { resetOverlay as resetDemoData } from "./overlay-store"
