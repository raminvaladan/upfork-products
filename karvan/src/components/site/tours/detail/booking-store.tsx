"use client"

import { createContext, use, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react"
import { useStore } from "zustand"
import { createStore, type StoreApi } from "zustand/vanilla"

import { useTrackRecentlyViewed } from "@/components/site/recently-viewed-rail"
import { hasOverlayChanges, subscribeOverlay } from "@/lib/api/overlay-store"
import { useToday } from "@/lib/clock-react"
import type { ISODate } from "@/lib/clock"
import { couponProblem, partyProblem, priceBooking, roomRange, singleRoomsFor, type QuoteCoupon } from "@/lib/pricing"
import type { BookingFacts, DepartureRow, TourExtra } from "@/lib/site/tour-page"

import { readParty } from "./party"

/**
 * One booking being put together on a tour page: the widget, the phone's bar and sheet, the departures table and the itinerary's add buttons all read and write this. A store per page, so
 * the server never shares one between visitors. The price comes from `priceBooking`, the function the checkout calls, and from nothing else.
 */

export type WidgetCoupon = QuoteCoupon & {
  startsAt: ISODate
  endsAt: ISODate
  status: string
  firstBookingOnly: boolean
}

type Draft = {
  departureId: string | null
  adults: number
  children: number
  infants: number
  rooms: number
  extraIds: string[]
  coupon: WidgetCoupon | null
  set: (patch: Partial<Omit<Draft, "set" | "toggleExtra">>) => void
  toggleExtra: (id: string) => void
}

type Data = { facts: BookingFacts; departures: DepartureRow[]; extras: TourExtra[]; today: ISODate }

const StoreContext = createContext<StoreApi<Draft> | null>(null)
const DataContext = createContext<Data | null>(null)

const firstOpen = (departures: readonly DepartureRow[]) =>
  departures.find((departure) => departure.seats > 0)?.id ?? null
/** Seats and dates as the server rendered them, until there's a reason to look again: the visitor has booked something here, or the HTML is from an earlier day. Then, and only then, it asks the book. */
function useLiveDepartures(tourId: string, seed: DepartureRow[], seedDay: ISODate, today: ISODate) {
  const dirty = useSyncExternalStore(subscribeOverlay, hasOverlayChanges, () => false)
  const [live, setLive] = useState<DepartureRow[] | null>(null)
  const stale = seedDay !== today
  useEffect(() => {
    if (!dirty && !stale) return
    let cancelled = false
    void import("@/lib/api/catalog")
      .then(({ departuresApi }) => departuresApi.forTour(tourId))
      .then((views) => {
        if (!cancelled)
          setLive(
            views.map((view) => ({
              id: view.id,
              start: view.startDate,
              end: view.endDate,
              price: view.priceCents,
              sale: view.salePriceCents,
              status: view.status,
              seats: Math.max(0, view.seatsLeft),
              capacity: view.capacity,
            })),
          )
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [dirty, stale, tourId])
  return live ?? seed
}

export function BookingProvider({
  facts,
  departures,
  extras,
  day,
  children,
}: {
  facts: BookingFacts
  departures: DepartureRow[]
  extras: TourExtra[]
  day: ISODate
  children: ReactNode
}) {
  const today = useToday()
  const liveDepartures = useLiveDepartures(facts.tourId, departures, day, today)
  const [store] = useState(() =>
    createStore<Draft>((set) => ({
      departureId: firstOpen(departures),
      adults: 2,
      children: 0,
      infants: 0,
      rooms: facts.nights > 0 ? 1 : 0,
      extraIds: [],
      coupon: null,
      set: (patch) => set(patch),
      toggleExtra: (id) =>
        set((state) => ({
          extraIds: state.extraIds.includes(id)
            ? state.extraIds.filter((item) => item !== id)
            : [...state.extraIds, id],
        })),
    })),
  )
  useTrackRecentlyViewed(facts.tourId)

  // A party carried from the search, once, after hydration: the server rendered the default.
  const carried = useRef(false)
  useEffect(() => {
    if (carried.current) return
    carried.current = true
    const party = readParty()
    if (!party) return
    const adults = Math.max(1, Math.min(9, party.adults ?? 2))
    const range = roomRange(adults)
    store
      .getState()
      .set({
        adults,
        children: Math.max(0, party.children ?? 0),
        infants: Math.max(0, party.infants ?? 0),
        rooms: facts.nights > 0 ? Math.max(range.min, Math.min(range.max, party.rooms ?? range.min)) : 0,
      })
  }, [store, facts.nights])

  // The chosen date filled up, or left: move to the next one with room rather than quote a seat nobody can have.
  useEffect(() => {
    const state = store.getState()
    const chosen = liveDepartures.find((departure) => departure.id === state.departureId)
    if (!chosen || chosen.seats === 0) state.set({ departureId: firstOpen(liveDepartures) })
  }, [liveDepartures, store])

  const data = useMemo(
    () => ({ facts, departures: liveDepartures, extras, today }),
    [facts, liveDepartures, extras, today],
  )
  return (
    <StoreContext.Provider value={store}>
      <DataContext.Provider value={data}>{children}</DataContext.Provider>
    </StoreContext.Provider>
  )
}

export function useBookingDraft<T>(selector: (state: Draft) => T) {
  const store = use(StoreContext)
  if (!store) throw new Error("useBookingDraft needs BookingProvider")
  return useStore(store, selector)
}

export function useBookingData() {
  const data = use(DataContext)
  if (!data) throw new Error("useBookingData needs BookingProvider")
  return data
}

/** The live price, the problems with it, and what's chosen: what every part of the widget shows. */
export function useBookingQuote() {
  const { facts, departures, extras, today } = useBookingData()
  const departureId = useBookingDraft((state) => state.departureId)
  const adults = useBookingDraft((state) => state.adults)
  const children = useBookingDraft((state) => state.children)
  const infants = useBookingDraft((state) => state.infants)
  const rooms = useBookingDraft((state) => state.rooms)
  const extraIds = useBookingDraft((state) => state.extraIds)
  const coupon = useBookingDraft((state) => state.coupon)
  return useMemo(() => {
    const departure = departures.find((item) => item.id === departureId) ?? null
    const singleRooms = facts.nights > 0 ? singleRoomsFor(adults, rooms) : 0
    const chosenExtras = extras
      .filter((extra) => extraIds.includes(extra.id))
      .map((extra) => ({
        id: extra.id,
        name: { en: extra.name, fa: extra.name },
        priceCents: extra.price,
        unit: extra.unit,
      }))
    const price = departure
      ? priceBooking({
          departure: { startDate: departure.start, priceCents: departure.price, salePriceCents: departure.sale },
          today,
          singleSupplementCents: facts.singleSupplement,
          adults,
          children,
          infants,
          singleRooms,
          extras: chosenExtras,
          coupon,
        })
      : null
    return {
      departure,
      price,
      singleRooms,
      // No date to measure against is not a date with no seats: a full tour says so once, not twice.
      party: partyProblem({ adults, children, infants }, departure?.seats ?? Number.POSITIVE_INFINITY, facts.ageMin),
      couponIssue: coupon && price ? couponProblem(coupon, price.subtotalCents, today) : null,
    }
  }, [departures, departureId, facts, extras, extraIds, today, adults, children, infants, rooms, coupon])
}
