"use client"

import { useMutation, useQuery, useQueryClient, type UseQueryOptions } from "@tanstack/react-query"
import * as React from "react"

import { useToday } from "@/lib/clock-react"
import type { ISODate } from "@/lib/clock"
import type { TourQuery } from "@/lib/tour-cards"
import type { RegionId } from "@/lib/schemas/common"

import { bookingsApi, financeApi, reviewsApi } from "./bookings"
import { departuresApi, destinationsApi, extrasApi, stylesApi, toursApi } from "./catalog"
import { accountApi, customersApi, partnersApi } from "./people"
import { contentApi, leadsApi, marketingApi, reportsApi, supportApi, type Period } from "./operations"
import { hasOverlayChanges, isPersistent, subscribeOverlay } from "./overlay-store"

/**
 * React Query over the services (brief §3, §4). See docs/DECISIONS.md P2a.3 for the rule these implement:
 *
 *   - Importing this file costs little. The book loads the first time a hook **fetches**.
 *   - A page the server already rendered passes its data as `seed`. The hook then shows it, and only loads the book if this
 *     visitor has changes to overlay, or the page is from another day.
 *   - Without a seed the hook loads on mount: right for the account and the console, which are client pages. On a public page
 *     wait for intent (`enabled`), or that page pays for the whole book.
 */

export const QUERY_ROOT = "karvan"

type Options<T> = Omit<UseQueryOptions<T>, "queryKey" | "queryFn">

/** A read. The key is ["karvan", ...parts], so any change anywhere can refresh them all. */
export function useApiQuery<T>(key: readonly unknown[], fetcher: () => Promise<T>, options?: Options<T>) {
  return useQuery<T>({ queryKey: [QUERY_ROOT, ...key], queryFn: fetcher, ...options })
}

/** A write: when it lands, every read is refreshed, because seats, totals and KPIs are all computed from the records. */
export function useApiMutation<Input, Output>(mutate: (input: Input) => Promise<Output>) {
  const client = useQueryClient()
  return useMutation<Output, Error, Input>({
    mutationFn: mutate,
    onSuccess: () => client.invalidateQueries({ queryKey: [QUERY_ROOT] }),
  })
}

/** True once this visitor has changed anything. False during hydration, whatever storage holds. */
export const useHasOverlayChanges = () => React.useSyncExternalStore(subscribeOverlay, hasOverlayChanges, () => false)

/**
 * False once a save has failed: blocked or full storage. Changes then last only until a reload, and the Demo Navigator should
 * say so. A hook, not a plain call: React Compiler caches a bare `isPersistent()` in JSX, and it would never update.
 */
export const useDemoDataIsPersistent = () => React.useSyncExternalStore(subscribeOverlay, isPersistent, () => true)

export type Seed<T> = {
  data: T
  /** `demoToday()` on the server when it computed `data`. */
  day: ISODate
}

/**
 * A read the server already answered. Its data renders as is, identical on server and client, and the book stays out of the
 * browser, until there's a reason to look again: the visitor has changes, or the HTML is from an earlier day. Then it reads
 * through the service, keeping the seed on screen until the answer arrives.
 */
export function useSeededQuery<T>(key: readonly unknown[], fetcher: () => Promise<T>, seed: Seed<T>) {
  const today = useToday()
  const dirty = useHasOverlayChanges()
  const live = dirty || seed.day !== today
  const options: UseQueryOptions<T> = {
    queryKey: [QUERY_ROOT, ...key, live ? `live:${today}` : `seed:${seed.day}`],
    queryFn: fetcher,
    enabled: live,
    ...(live ? { placeholderData: (() => seed.data) as UseQueryOptions<T>["placeholderData"] } : { initialData: seed.data, staleTime: Infinity }),
  }
  return useQuery<T>(options)
}

// ---- Catalog ------------------------------------------------------------------------------------------------------------

export const useTourCards = (options?: Options<Awaited<ReturnType<typeof toursApi.cards>>>) => useApiQuery(["tours", "cards"], () => toursApi.cards(), options)
export const useTourSearch = (query: TourQuery) => useApiQuery(["tours", "search", query], () => toursApi.search(query))
export const useTourDetail = (slug: string) => useApiQuery(["tours", "detail", slug], () => toursApi.detail(slug))
export const useTourBody = (tourId: string) => useApiQuery(["tours", "body", tourId], () => toursApi.body(tourId))
export const useDealTours = () => useApiQuery(["tours", "deals"], () => toursApi.deals())
export const useDestinationCards = (region?: RegionId) => useApiQuery(["destinations", "cards", region], () => destinationsApi.cards(region))
export const useDestinationDetail = (slug: string) => useApiQuery(["destinations", "detail", slug], () => destinationsApi.detail(slug))
export const useTravelStyles = () => useApiQuery(["styles"], () => stylesApi.list())
export const useExtras = () => useApiQuery(["extras"], () => extrasApi.list())

/** The dates table of a tour page: seeded by the server, moved by the visitor's own bookings. */
export const useTourDepartures = (tourId: string, seed: Seed<Awaited<ReturnType<typeof departuresApi.forTour>>>) =>
  useSeededQuery(["departures", "forTour", tourId], () => departuresApi.forTour(tourId), seed)
export const useDeparture = (id: string) => useApiQuery(["departures", id], () => departuresApi.byId(id))
export const useDepartures = (query?: Parameters<typeof departuresApi.list>[0]) => useApiQuery(["departures", "list", query], () => departuresApi.list(query))
export const useManifest = (id: string) => useApiQuery(["departures", "manifest", id], () => departuresApi.manifest(id))

// ---- Bookings and money ----------------------------------------------------------------------------------------------------

export const useBookings = (query?: Parameters<typeof bookingsApi.list>[0]) => useApiQuery(["bookings", "list", query], () => bookingsApi.list(query))
export const useBooking = (ref: string) => useApiQuery(["bookings", "detail", ref], () => bookingsApi.detail(ref))
export const useCreateBooking = () => useApiMutation(bookingsApi.create)
export const useCancelBooking = () => useApiMutation(({ ref, reason }: { ref: string; reason: Parameters<typeof bookingsApi.cancel>[1] }) => bookingsApi.cancel(ref, reason))
export const useSetBookingStatus = () => useApiMutation(({ ref, status }: { ref: string; status: Parameters<typeof bookingsApi.setStatus>[1] }) => bookingsApi.setStatus(ref, status))
export const useRecordPayment = () => useApiMutation(({ ref, amountCents, method }: { ref: string; amountCents: number; method: Parameters<typeof bookingsApi.recordPayment>[2] }) => bookingsApi.recordPayment(ref, amountCents, method))
export const useLedger = () => useApiQuery(["finance", "ledger"], () => financeApi.ledger())
export const usePayments = (query?: Parameters<typeof financeApi.payments>[0]) => useApiQuery(["finance", "payments", query], () => financeApi.payments(query))
export const useRefunds = (query?: Parameters<typeof financeApi.refunds>[0]) => useApiQuery(["finance", "refunds", query], () => financeApi.refunds(query))
export const useInvoices = (query?: Parameters<typeof financeApi.invoices>[0]) => useApiQuery(["finance", "invoices", query], () => financeApi.invoices(query))
export const useInvoice = (id: string) => useApiQuery(["finance", "invoice", id], () => financeApi.invoice(id))

// ---- Reviews -----------------------------------------------------------------------------------------------------------------

export const useTourReviews = (tourId: string, query?: Parameters<typeof reviewsApi.forTour>[1], seed?: Seed<Awaited<ReturnType<typeof reviewsApi.forTour>>>) =>
  useApiQuery(["reviews", "forTour", tourId, query], () => reviewsApi.forTour(tourId, query), seed ? { initialData: seed.data } : undefined)
export const useSubmitReview = () => useApiMutation(reviewsApi.submit)
export const useVoteHelpful = () => useApiMutation(reviewsApi.voteHelpful)

// ---- The traveler -----------------------------------------------------------------------------------------------------------

export const useAccountOverview = () => useApiQuery(["account", "overview"], () => accountApi.overview())
export const useMyTrips = () => useApiQuery(["account", "trips"], () => accountApi.trips())
export const useMyTravelers = () => useApiQuery(["account", "travelers"], () => accountApi.travelers())
export const useMyCollections = () => useApiQuery(["account", "collections"], () => accountApi.collections())
export const useMyRewards = () => useApiQuery(["account", "rewards"], () => accountApi.rewards())
export const useMyPayments = () => useApiQuery(["account", "payments"], () => accountApi.payments())
export const useMyReviews = () => useApiQuery(["account", "reviews"], () => accountApi.reviews())

// ---- The console ----------------------------------------------------------------------------------------------------------------

export const useDashboard = (period?: Period) => useApiQuery(["reports", "dashboard", period], () => reportsApi.dashboard(period))
export const useAudit = (query?: Parameters<typeof reportsApi.audit>[0]) => useApiQuery(["reports", "audit", query], () => reportsApi.audit(query))
export const useCustomers = (query?: Parameters<typeof customersApi.list>[0]) => useApiQuery(["customers", "list", query], () => customersApi.list(query))
export const useCustomer = (id: string) => useApiQuery(["customers", "detail", id], () => customersApi.detail(id))
export const useStaff = () => useApiQuery(["partners", "staff"], () => partnersApi.staff())
export const useGuides = () => useApiQuery(["partners", "guides"], () => partnersApi.guides())
export const useAgents = () => useApiQuery(["partners", "agents"], () => partnersApi.agents())
export const useSuppliers = () => useApiQuery(["partners", "suppliers"], () => partnersApi.suppliers())
export const useCoupons = (query?: Parameters<typeof marketingApi.coupons>[0]) => useApiQuery(["marketing", "coupons", query], () => marketingApi.coupons(query))
export const useGiftCards = (query?: Parameters<typeof marketingApi.giftCards>[0]) => useApiQuery(["marketing", "giftCards", query], () => marketingApi.giftCards(query))
export const useLeads = (query?: Parameters<typeof leadsApi.list>[0]) => useApiQuery(["leads", "list", query], () => leadsApi.list(query))
export const useLead = (id: string) => useApiQuery(["leads", "detail", id], () => leadsApi.detail(id))
export const useSetLeadStage = () => useApiMutation(({ id, stage }: { id: string; stage: Parameters<typeof leadsApi.setStage>[1] }) => leadsApi.setStage(id, stage))
export const useThreads = (query?: Parameters<typeof supportApi.threads>[0]) => useApiQuery(["support", "threads", query], () => supportApi.threads(query))
export const useThread = (id: string) => useApiQuery(["support", "thread", id], () => supportApi.thread(id))
export const useSendMessage = () => useApiMutation(({ id, from, body, staffId }: { id: string; from: "customer" | "staff"; body: string; staffId?: string }) => supportApi.send(id, from, body, staffId))
export const useNotifications = (recipientId: string) => useApiQuery(["support", "notifications", recipientId], () => supportApi.notifications(recipientId))
export const useMarkNotificationsRead = () => useApiMutation(({ recipientId, ids }: { recipientId: string; ids?: string[] }) => supportApi.markRead(recipientId, ids))

// ---- Words -------------------------------------------------------------------------------------------------------------------------

export const useJournal = () => useApiQuery(["content", "journal"], () => contentApi.journal())
export const useHelp = () => useApiQuery(["content", "help"], () => contentApi.help())
export const useFaqs = () => useApiQuery(["content", "faqs"], () => contentApi.faqs())
