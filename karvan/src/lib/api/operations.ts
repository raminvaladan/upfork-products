import { addDays, nowInstant, type ISODate } from "@/lib/clock"
import type { Coupon, GiftCard, Lead } from "@/lib/schemas/commerce"
import type { AuditEvent, Notification, Thread } from "@/lib/schemas/content"
import type { NewContact, NewLead, GiftPurchase } from "@/lib/mock/mutations"

import { ApiError, paginate, service, withBook, type Book, type ListQuery } from "./client"
import { nextDueOf } from "./bookings"
import { bucketOf } from "./ops"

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
  /**
   * One widget of §10.3 (P7a), so each loads, fails and refreshes on its own. `period` is the console's range; the parts that ignore it
   * (departures this week, the pipeline, the top tours, the heatmap, the action center, activity) are about now.
   */
  part: <K extends DashboardPart>(part: K, period: Period) =>
    withBook(`reports.part.${part}`, (book) => {
      const db = book.live()
      const d = book.dashboard
      const parts = {
        kpis: () => d.kpis(db, period),
        revenue: () => d.revenueSeries(db, period),
        departures: () => d.departuresThisWeek(db).map((view) => { const guide = book.byId(db.guides, view.guideId); return { ...view, guide: guide ? { name: guide.name, avatarSeed: guide.avatarSeed } : null } }),
        pipeline: () => d.bookingPipeline(db),
        funnel: () => d.funnel(db, period),
        destinations: () => d.topDestinations(db, period),
        tours: () => d.topTours(db).map((row) => ({ ...row, reviews: book.core.tourStats(db, row.tour.id).rating.count })),
        occupancy: () => d.occupancyHeatmap(db),
        actions: () => d.actionCenter(db),
        channels: () => d.channelPerformance(db, period),
        activity: () => ({ activity: d.recentActivity(db, 12, nowInstant()), team: d.teamOnDuty(db) }),
      }
      return parts[part]() as DashboardPartData[K]
    }),
})

type DashboardSelectors = Book["dashboard"]
export type DashboardPartData = {
  kpis: ReturnType<DashboardSelectors["kpis"]>
  revenue: ReturnType<DashboardSelectors["revenueSeries"]>
  departures: (ReturnType<DashboardSelectors["departuresThisWeek"]>[number] & { guide: { name: { en: string; fa: string }; avatarSeed: string } | null })[]
  pipeline: ReturnType<DashboardSelectors["bookingPipeline"]>
  funnel: ReturnType<DashboardSelectors["funnel"]>
  destinations: ReturnType<DashboardSelectors["topDestinations"]>
  tours: (ReturnType<DashboardSelectors["topTours"]>[number] & { reviews: number })[]
  occupancy: ReturnType<DashboardSelectors["occupancyHeatmap"]>
  actions: ReturnType<DashboardSelectors["actionCenter"]>
  channels: ReturnType<DashboardSelectors["channelPerformance"]>
  activity: { activity: ReturnType<DashboardSelectors["recentActivity"]>; team: ReturnType<DashboardSelectors["teamOnDuty"]> }
}
export type DashboardPart = keyof DashboardPartData

/** The console's shell (§10.1, P7a): the sidebar's counts, ⌘K's index, the staff inbox, and the inbox's one decision. */
export const consoleApi = service("console", {
  badges: () => withBook("console.badges", (book) => book.ops.consoleBadges(book.live())),
  searchIndex: () => withBook("console.searchIndex", (book) => book.ops.searchIndex(book.live())),
  inbox: (staffId: string) => withBook("console.inbox", (book) => book.ops.staffInbox(book.live(), staffId)),
  /** "Approve refund" from the notifications: the refunds row itself, the same the queue (P7e) and the traveler's tracker (P6b) read. */
  approveRefund: (refundId: string, staffId: string) => withBook("console.approveRefund", (book) => book.mutations.decideRefund(book.live(), refundId, "completed", staffId)),
  markRead: (staffId: string, ids?: string[]) => withBook("console.markRead", (book) => book.mutations.markNotificationsRead(book.live(), staffId, ids)),
  /**
   * Every booking, as the DataTable shows them: money and seats beside each, the queues it is in (P7b's saved views, `bookingQueues`), its
   * departure's range as a code, and the people around it. The list, the board and the calendar all read this one query.
   */
  bookingRows: () =>
    withBook("console.bookingRows", (book) => {
      const db = book.live()
      const queues = book.ops.bookingQueues(db)
      return db.bookings.map((booking) => {
        const customer = book.byId(db.customers, booking.customerId)
        const tour = book.byId(db.tours, booking.tourId)
        const destination = tour ? book.byId(db.destinations, tour.destinationIds[0] as string) : undefined
        const agent = booking.agentId ? book.byId(db.agents, booking.agentId) : undefined
        const assignee = book.byId(db.staff, booking.assigneeId)
        return {
          booking,
          money: book.core.bookingMoney(db, booking),
          seats: book.core.seatsOf(booking),
          customer: customer ? { id: customer.id, name: customer.name, avatarSeed: customer.avatarSeed, countryCode: customer.countryCode } : null,
          tour: tour ? { id: tour.id, title: tour.title, destinationId: tour.destinationIds[0] ?? "", style: tour.styles[0] ?? "cultural", freeCancellation: tour.freeCancellation } : null,
          destination: destination ? { id: destination.id, name: destination.name } : null,
          agent: agent ? { id: agent.id, company: agent.company } : null,
          assignee: assignee ? { id: assignee.id, name: assignee.name, avatarSeed: assignee.avatarSeed } : null,
          travelers: booking.travelerIds.flatMap((id) => {
            const traveler = book.byId(db.travelers, id)
            return traveler ? [{ id: traveler.id, name: traveler.name, kind: traveler.kind }] : []
          }),
          nextDue: nextDueOf(booking.schedule, book.core.bookingMoney(db, booking).paidCents),
          range: bucketOf(db.today, booking.startDate),
          queues: { action: queues.action.has(booking.id), upcoming: queues.upcoming.has(booking.id), unpaid: queues.unpaid.has(booking.id), cancelled: queues.cancelled.has(booking.id) },
        }
      })
    }),
  /** The saved views' counts, each its selector's length (P7b): the tabs read these, never a count of what's drawn. */
  bookingQueueCounts: () =>
    withBook("console.bookingQueueCounts", (book) => {
      const db = book.live()
      const queues = book.ops.bookingQueues(db)
      return { all: db.bookings.length, action: queues.action.size, upcoming: queues.upcoming.size, unpaid: queues.unpaid.size, cancelled: queues.cancelled.size }
    }),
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
