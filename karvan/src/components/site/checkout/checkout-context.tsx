"use client"

import { useLocale } from "next-intl"
import { createContext, use, useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react"

import { hasOverlayChanges, subscribeOverlay } from "@/lib/api/overlay-store"
import type { ISODate } from "@/lib/clock"
import { useSecondNow, useToday } from "@/lib/clock-react"
import type { Locale } from "@/lib/i18n/locales"
import { couponProblem, partyProblem, planProblem, priceBooking, singleRoomsFor, type BookingPrice, type PaymentPlan } from "@/lib/pricing"
import type { CardFields } from "@/lib/site/card"
import {
  clampRooms,
  clearDone,
  holdFor,
  HOLD_STORAGE_KEY,
  isCheckoutStep,
  newDraft,
  readDone,
  readDraft,
  reconcileTravelers,
  renewHold,
  storageWorks,
  writeDraft,
  type CheckoutCoupon,
  type CheckoutDraft,
  type CheckoutOffer,
  type CheckoutParty,
  type CheckoutStep,
  type CouponIssue,
} from "@/lib/site/checkout"
import type { DepartureRow, TourExtra } from "@/lib/site/tour-page"

/**
 * One booking being made. Three sources and nothing else: the address holds the step, the party and the choices, so Back, Forward and a reload all land right and a link can be shared; this tab's session holds what a person typed; and the page's memory holds a card, which goes nowhere. The first paint comes from the server's copy of the address, so there's no hydration difference, and the session arrives straight after.
 */

const URL_EVENT = "checkout-url-changed"
const HOLD_EVENT = "checkout-hold-changed"

const subscribeUrl = (listener: () => void) => {
  window.addEventListener("popstate", listener)
  window.addEventListener(URL_EVENT, listener)
  return () => {
    window.removeEventListener("popstate", listener)
    window.removeEventListener(URL_EVENT, listener)
  }
}
const currentSearch = () => window.location.search.replace(/^\?/, "")

/** Writes the address. A step pushes, so Back walks the steps; a choice replaces, so Back doesn't undo every tick. */
export function writeUrl(change: Record<string, string | null>, method: "pushState" | "replaceState" = "replaceState") {
  const url = new URL(window.location.href)
  for (const [key, value] of Object.entries(change)) {
    if (value === null || value === "") url.searchParams.delete(key)
    else url.searchParams.set(key, value)
  }
  if (url.search === window.location.search) return
  window.history[method](window.history.state, "", url)
  window.dispatchEvent(new Event(URL_EVENT))
}

const subscribeHold = (listener: () => void) => {
  const onStorage = (event: StorageEvent) => {
    if (event.key === HOLD_STORAGE_KEY) listener()
  }
  window.addEventListener("storage", onStorage)
  window.addEventListener(HOLD_EVENT, listener)
  return () => {
    window.removeEventListener("storage", onStorage)
    window.removeEventListener(HOLD_EVENT, listener)
  }
}

const SERVER_DRAFT: CheckoutDraft = newDraft(null, "", "")

/** A draft read from the session once, on the first read after hydration, and written back on every change. */
function createDraftStore(party: CheckoutParty, defaultCountry: string, search: string) {
  let draft: CheckoutDraft | null = null
  let finished = false
  let done: string | null | undefined
  const listeners = new Set<() => void>()
  const emit = () => {
    for (const listener of listeners) listener()
  }
  const load = () => {
    if (draft) return draft
    const saved = readDraft()
    const base = saved ?? newDraft(party, defaultCountry, search)
    draft = { ...base, travelers: reconcileTravelers(base.travelers, party), returnQuery: search }
    return draft
  }
  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    get: load,
    getServer: () => SERVER_DRAFT,
    update: (change: (current: CheckoutDraft) => CheckoutDraft) => {
      // After a confirmation nothing may write the draft back: it has just been deleted on purpose.
      if (finished) return
      const next = change(load())
      if (next === draft) return
      draft = next
      writeDraft(next)
      emit()
    },
    /** What this tab has already booked at this address, read once on arriving: the moment of confirming mustn't flash "already booked". */
    getDone: () => {
      if (done === undefined) {
        const saved = readDone()
        done = saved && doneKey(saved.query) === doneKey(search) ? saved.ref : null
      }
      return done
    },
    finish: () => {
      finished = true
    },
    isFinished: () => finished,
    forget: (next: CheckoutDraft) => {
      done = null
      finished = false
      draft = next
      writeDraft(next)
      emit()
    },
  }
}

const noSubscribe = () => () => undefined
const hydrated = () => true
const onServer = () => false
function doneKey(search: string) {
  const params = new URLSearchParams(search)
  return `${params.get("tour")}|${params.get("departure")}`
}

export const DEFAULT_COUNTRY: Record<Locale, string> = { en: "gb", fa: "ir" }

export type CheckoutContextValue = {
  offer: CheckoutOffer
  tour: CheckoutOffer["tour"]
  departure: DepartureRow
  today: ISODate
  ready: boolean
  storageBlocked: boolean
  draft: CheckoutDraft
  update: (change: (current: CheckoutDraft) => CheckoutDraft) => void
  step: CheckoutStep
  go: (step: CheckoutStep) => void
  party: CheckoutParty
  setParty: (party: Omit<CheckoutParty, "rooms">, rooms?: number) => void
  setRooms: (rooms: number) => void
  extras: TourExtra[]
  extraIds: string[]
  toggleExtra: (id: string) => void
  setInsurance: (id: string | null) => void
  coupon: CheckoutCoupon | null
  couponCode: string | null
  couponIssue: CouponIssue | null
  setCoupon: (coupon: CheckoutCoupon | null, code: string | null, issue: CouponIssue | null) => void
  card: CardFields
  setCard: (card: CardFields) => void
  cardTouched: boolean
  plan: PaymentPlan
  price: BookingPrice
  giftCents: number
  payNowCents: number
  holdEnd: number | null
  holdExpired: boolean
  rechecking: boolean
  holdAgain: () => void
  done: { ref: string } | null
  forgetDone: () => void
  /** The booking is made: nothing writes the draft or starts a hold from here on. */
  finish: () => void
  /** Seats have gone from under this booking since the page was drawn. */
  seatsGone: boolean
}

const Context = createContext<CheckoutContextValue | null>(null)

export function useCheckout() {
  const value = use(Context)
  if (!value) throw new Error("useCheckout needs CheckoutProvider")
  return value
}

const EMPTY_CARD: CardFields = { number: "", name: "", expiry: "", cvc: "" }

export function CheckoutProvider({ offer, search: firstSearch, seedDay, children }: { offer: CheckoutOffer; search: string; seedDay: ISODate; children: ReactNode }) {
  const locale = useLocale() as Locale
  const today = useToday()
  const search = useSyncExternalStore(subscribeUrl, currentSearch, () => firstSearch)
  const isClient = useSyncExternalStore(noSubscribe, hydrated, onServer)
  const [store] = useState(() => createDraftStore(offer.party, DEFAULT_COUNTRY[locale], firstSearch))
  const draft = useSyncExternalStore(store.subscribe, store.get, store.getServer)
  const ready = isClient && draft !== SERVER_DRAFT
  const params = useMemo(() => new URLSearchParams(search), [search])

  const stepParam = params.get("step")
  const step: CheckoutStep = isCheckoutStep(stepParam) ? stepParam : "travelers"
  const party = useMemo<CheckoutParty>(() => {
    const read = (name: string, fallback: number) => {
      const value = Number(params.get(name) ?? fallback)
      return Number.isInteger(value) && value >= 0 ? value : fallback
    }
    const adults = Math.max(1, read("adults", offer.party.adults))
    return { adults, children: read("children", 0), infants: read("infants", 0), rooms: clampRooms(read("rooms", offer.party.rooms), adults, offer.tour.nights) }
  }, [params, offer.party.adults, offer.party.rooms, offer.tour.nights])

  const extraIds = useMemo(() => {
    const raw = params.get("extras")?.split(",").filter(Boolean) ?? []
    return raw.filter((id) => offer.extras.some((extra) => extra.id === id))
  }, [params, offer.extras])

  const [coupon, setCouponState] = useState(offer.coupon)
  const [couponIssue, setCouponIssue] = useState<CouponIssue | null>(offer.couponIssue)
  const [couponCode, setCouponCode] = useState(offer.couponCode)
  const [card, setCardState] = useState<CardFields>(EMPTY_CARD)
  const [cardTouched, setCardTouched] = useState(false)
  const setCard = useCallback((next: CardFields) => {
    setCardState(next)
    setCardTouched(true)
  }, [])

  // Seats as this browser counts them: the server can't see a booking made here, so once there is one, the book is asked.
  const dirty = useSyncExternalStore(subscribeOverlay, hasOverlayChanges, () => false)
  const [liveSeats, setLiveSeats] = useState<number | null>(null)
  useEffect(() => {
    if (!dirty) return
    let cancelled = false
    void import("@/lib/api/catalog")
      .then(({ toursApi }) => toursApi.checkout(offer.tour.slug, offer.departure.id))
      .then((facts) => {
        if (!cancelled && facts?.departure) setLiveSeats(Math.max(0, facts.departure.seatsLeft))
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [dirty, offer.tour.slug, offer.departure.id])
  const seatsLeft = liveSeats ?? offer.departure.seats
  const departure = useMemo(() => ({ ...offer.departure, seats: seatsLeft }), [offer.departure, seatsLeft])

  const doneRef = useSyncExternalStore(store.subscribe, store.getDone, () => null)

  const holdEnd = useSyncExternalStore(subscribeHold, () => (doneRef || store.isFinished() ? null : holdFor(offer.departure.id)), () => null)
  const now = useSecondNow()
  const holdExpired = holdEnd !== null && now !== null && now >= holdEnd
  // At zero the seats have gone back, so look at the date again. If it can't be had any more, the page's own answer takes over; if it can, nothing typed has moved. Which hold has been checked, rather than a flag to set and clear.
  const [checkedHold, setCheckedHold] = useState<number | null>(null)
  const rechecking = holdExpired && checkedHold !== holdEnd
  useEffect(() => {
    if (!holdExpired || holdEnd === null) return
    let cancelled = false
    const id = offer.departure.id
    const read = hasOverlayChanges()
      ? import("@/lib/api/catalog").then(({ departuresApi }) => departuresApi.byId(id)).then((view) => (view ? Math.max(0, view.seatsLeft) : null))
      : fetch(`/api/checkout/seats/${id}`).then((response) => (response.ok ? (response.json() as Promise<{ seats: number }>) : null)).then((body) => body?.seats ?? null)
    void read
      .then((seats) => {
        if (!cancelled && seats !== null) setLiveSeats(seats)
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setCheckedHold(holdEnd)
      })
    return () => {
      cancelled = true
    }
  }, [holdExpired, holdEnd, offer.departure.id])

  const go = useCallback((next: CheckoutStep) => writeUrl({ step: next }, "pushState"), [])
  const setRooms = useCallback((rooms: number) => writeUrl({ rooms: String(rooms) }), [])
  const setParty = useCallback(
    (next: Omit<CheckoutParty, "rooms">, rooms?: number) => {
      writeUrl({ adults: String(next.adults), children: next.children ? String(next.children) : null, infants: next.infants ? String(next.infants) : null, rooms: String(clampRooms(rooms ?? party.rooms, next.adults, offer.tour.nights)) })
      store.update((current) => ({ ...current, travelers: reconcileTravelers(current.travelers, next) }))
    },
    [offer.tour.nights, party.rooms, store],
  )
  const writeExtras = (ids: string[]) => writeUrl({ extras: ids.length ? ids.join(",") : null })
  const toggleExtra = (id: string) => writeExtras(extraIds.includes(id) ? extraIds.filter((item) => item !== id) : [...extraIds, id])
  const setInsurance = (id: string | null) => {
    const others = extraIds.filter((item) => offer.extras.find((extra) => extra.id === item)?.type !== "insurance")
    writeExtras(id ? [...others, id] : others)
  }
  const setCoupon = useCallback((next: CheckoutCoupon | null, code: string | null, issue: CouponIssue | null) => {
    setCouponState(next)
    setCouponCode(code)
    setCouponIssue(issue)
    writeUrl({ coupon: code })
  }, [])

  const chosen = offer.extras.filter((extra) => extraIds.includes(extra.id))
  const dayToPrice = isClient ? today : seedDay
  // A plan that can't be had for this date falls to the nearest that can, and the page says why.
  const plan: PaymentPlan = !planProblem(draft.plan, dayToPrice, departure.start) ? draft.plan : !planProblem("deposit", dayToPrice, departure.start) ? "deposit" : "full"
  const price = useMemo(
    () =>
      priceBooking({
        departure: { startDate: departure.start, priceCents: departure.price, salePriceCents: departure.sale },
        today: dayToPrice,
        plan,
        singleSupplementCents: offer.tour.singleSupplement,
        rules: offer.tour.rules,
        depositPct: offer.tour.rules.depositPct,
        adults: party.adults,
        children: party.children,
        infants: party.infants,
        singleRooms: offer.tour.nights > 0 ? singleRoomsFor(party.adults, party.rooms) : 0,
        extras: chosen.map((extra) => ({ id: extra.id, name: { en: extra.name, fa: extra.name }, priceCents: extra.price, unit: extra.unit })),
        coupon,
      }),
    [departure.start, departure.price, departure.sale, dayToPrice, plan, offer.tour.singleSupplement, offer.tour.rules, offer.tour.nights, party, chosen, coupon],
  )
  const issueNow = coupon ? couponProblem(coupon, price.subtotalCents, dayToPrice) : couponIssue
  const giftCents = draft.gift ? Math.min(price.dueTodayCents, draft.gift.balanceCents) : 0

  const seatsGone = isClient && partyProblem(party, departure.seats, offer.tour.ageMin) === "not_enough_seats"

  const value: CheckoutContextValue = {
    offer,
    tour: offer.tour,
    departure,
    today: dayToPrice,
    ready,
    storageBlocked: isClient && !storageWorks(),
    draft,
    update: store.update,
    step,
    go,
    party,
    setParty,
    setRooms,
    extras: offer.extras,
    extraIds,
    toggleExtra,
    setInsurance,
    coupon,
    couponCode,
    couponIssue: issueNow,
    setCoupon,
    card,
    setCard,
    cardTouched,
    plan,
    price,
    giftCents,
    payNowCents: price.dueTodayCents - giftCents,
    holdEnd,
    holdExpired,
    rechecking,
    holdAgain: () => {
      renewHold(offer.departure.id)
      window.dispatchEvent(new Event(HOLD_EVENT))
    },
    done: doneRef ? { ref: doneRef } : null,
    forgetDone: () => {
      clearDone()
      store.forget(newDraft(party, DEFAULT_COUNTRY[locale], currentSearch()))
    },
    finish: store.finish,
    seatsGone,
  }
  return <Context.Provider value={value}>{children}</Context.Provider>
}
