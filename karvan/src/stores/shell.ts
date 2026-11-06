"use client"

import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

import type { DemoRole } from "@/config/routes"
import { STORE_KEYS } from "@/config/theme"
import { DEMO_PEOPLE } from "@/lib/auth/demo-people"
import { safeStorage } from "@/lib/safe-storage"
import type { DisplayCurrency } from "@/lib/schemas/common"
import { nowMs } from "@/lib/clock"

/**
 * What the site keeps for a visitor: ids and choices, never a copy of a record. Cards come from the tour index on intent
 * (`useTourIndex`), so nothing here can go stale and these stores stay a few hundred bytes.
 *
 * Every `persist` uses `safeStorage` (blocked storage would otherwise take the page down, lesson P2a.3) and `skipHydration`:
 * the server has no storage and the first client render must match it, so `StoreHydrator` reads them right after mount.
 */

const storage = createJSONStorage(() => safeStorage)

/**
 * The session: who's signed in, as which role, and until when (DECISIONS P5b.1). One store for the whole site: the sign-in pages,
 * the account menu's sign-out and the Demo Navigator's role switch all write here, and the boot script reads the same key before the
 * first paint, so the header never jumps. `account` is a customer id for a traveler and a staff id for an admin. `until` is when the
 * session ends: 30 days with "Keep me signed in", 12 hours without. An ended session reads as a guest everywhere, the boot script
 * included. Nothing secret is in it: no password, no token, no e-mail.
 */
export type Session = { role: DemoRole; account: string | null; until: number | null }
type RoleState = Session & {
  /** The Demo Navigator's switch: a role, as the demo's own person for it. */
  setRole: (role: DemoRole) => void
  signIn: (session: { role: Exclude<DemoRole, "guest">; account: string; remember: boolean }) => void
  signOut: () => void
}
export const SESSION_DAYS = 30
export const SESSION_HOURS_SHORT = 12
const GUEST: Session = { role: "guest", account: null, until: null }
const ended = (session: Partial<Session>) => typeof session.until === "number" && session.until <= nowMs()
export const useRoleStore = create<RoleState>()(
  persist(
    (set) => ({
      ...GUEST,
      setRole: (role) => set(role === "guest" ? GUEST : { role, account: DEMO_PEOPLE[role], until: nowMs() + SESSION_DAYS * 86_400_000 }),
      signIn: ({ role, account, remember }) => set({ role, account, until: nowMs() + (remember ? SESSION_DAYS * 86_400_000 : SESSION_HOURS_SHORT * 3_600_000) }),
      signOut: () => set(GUEST),
    }),
    {
      name: STORE_KEYS.role,
      storage,
      skipHydration: true,
      partialize: ({ role, account, until }) => ({ role, account, until }),
      // A session that has ended, or an older demo's `{ role }` with no person, reads as what it now is.
      merge: (stored, current) => {
        const saved = (stored ?? {}) as Partial<Session>
        if (!saved.role || saved.role === "guest" || ended(saved)) return { ...current, ...GUEST }
        return { ...current, role: saved.role, account: saved.account ?? DEMO_PEOPLE[saved.role], until: saved.until ?? null }
      },
    },
  ),
)

if (typeof window !== "undefined") {
  // The page follows the store: `data-role` on <html> picks the header's buttons, and another tab signing in or out is read at once.
  useRoleStore.subscribe((state, previous) => {
    if (state.role === previous.role) return
    if (state.role === "guest") document.documentElement.removeAttribute("data-role")
    else document.documentElement.setAttribute("data-role", state.role)
  })
  window.addEventListener("storage", (event) => {
    if (event.key === STORE_KEYS.role) void useRoleStore.persist.rehydrate()
  })
}

/** Tours by id, destinations by slug (§12 row 7's save on a Destination Card). */
type WishlistState = { ids: string[]; places: string[]; toggle: (id: string) => boolean; remove: (id: string) => void; togglePlace: (slug: string) => void; removePlace: (slug: string) => void }
export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      ids: [],
      places: [],
      toggle: (id) => {
        const saved = get().ids.includes(id)
        set({ ids: saved ? get().ids.filter((item) => item !== id) : [id, ...get().ids] })
        return !saved
      },
      remove: (id) => set({ ids: get().ids.filter((item) => item !== id) }),
      togglePlace: (slug) => set({ places: get().places.includes(slug) ? get().places.filter((item) => item !== slug) : [slug, ...get().places] }),
      removePlace: (slug) => set({ places: get().places.filter((item) => item !== slug) }),
    }),
    { name: STORE_KEYS.wishlist, storage, skipHydration: true, partialize: ({ ids, places }) => ({ ids, places }) },
  ),
)

/** Brief §7.6: up to three tours. */
export const COMPARE_LIMIT = 3
type CompareState = {
  ids: string[]
  trayOpen: boolean
  toggle: (id: string) => "added" | "removed" | "full"
  remove: (id: string) => void
  clear: () => void
  setTrayOpen: (open: boolean) => void
}
export const useCompareStore = create<CompareState>()(
  persist(
    (set, get) => ({
      ids: [],
      trayOpen: true,
      toggle: (id) => {
        const { ids } = get()
        if (ids.includes(id)) {
          set({ ids: ids.filter((item) => item !== id) })
          return "removed"
        }
        if (ids.length >= COMPARE_LIMIT) return "full"
        set({ ids: [...ids, id], trayOpen: true })
        return "added"
      },
      remove: (id) => set({ ids: get().ids.filter((item) => item !== id) }),
      clear: () => set({ ids: [] }),
      setTrayOpen: (trayOpen) => set({ trayOpen }),
    }),
    { name: STORE_KEYS.compare, storage, skipHydration: true, partialize: ({ ids, trayOpen }) => ({ ids, trayOpen }) },
  ),
)

export const RECENT_LIMIT = 12
type RecentState = { ids: string[]; view: (id: string) => void; clear: () => void }
export const useRecentStore = create<RecentState>()(
  persist(
    (set, get) => ({
      ids: [],
      view: (id) => set({ ids: [id, ...get().ids.filter((item) => item !== id)].slice(0, RECENT_LIMIT) }),
      clear: () => set({ ids: [] }),
    }),
    { name: STORE_KEYS.recent, storage, skipHydration: true, partialize: ({ ids }) => ({ ids }) },
  ),
)

/** `null` means this language's default (`fa` opens in tomans, brief §4), so switching language still does the right thing. */
type CurrencyState = { currency: DisplayCurrency | null; recent: DisplayCurrency[]; setCurrency: (currency: DisplayCurrency) => void }
export const useCurrencyStore = create<CurrencyState>()(
  persist(
    (set, get) => ({
      currency: null,
      recent: [],
      setCurrency: (currency) => set({ currency, recent: [currency, ...get().recent.filter((item) => item !== currency)].slice(0, 3) }),
    }),
    { name: STORE_KEYS.currency, storage, skipHydration: true },
  ),
)

/** Privacy first (brief §7.6): nothing optional is on until someone says so, and `decided` stays false until then. */
export type ConsentChoices = { preferences: boolean; analytics: boolean; marketing: boolean }
type ConsentState = ConsentChoices & { decided: boolean; decide: (choices: ConsentChoices) => void; reopen: () => void }
export const useConsentStore = create<ConsentState>()(
  persist(
    (set) => ({
      preferences: false,
      analytics: false,
      marketing: false,
      decided: false,
      decide: (choices) => set({ ...choices, decided: true }),
      reopen: () => set({ decided: false }),
    }),
    { name: STORE_KEYS.consent, storage, skipHydration: true },
  ),
)

/** The dismissed announcement's id. A new message shows again; the boot script hides the bar before it can flash. */
type AnnounceState = { dismissed: string | null; dismiss: (id: string) => void }
export const useAnnounceStore = create<AnnounceState>()(
  persist((set) => ({ dismissed: null, dismiss: (dismissed) => set({ dismissed }) }), { name: STORE_KEYS.announce, storage, skipHydration: true }),
)

export type RecentSearch = { where: string; label: string }
type SearchesState = {
  recent: RecentSearch[]
  remember: (entry: RecentSearch) => void
  queries: string[]
  rememberQuery: (query: string) => void
}
export const useSearchesStore = create<SearchesState>()(
  persist(
    (set, get) => ({
      recent: [],
      remember: (entry) => set({ recent: [entry, ...get().recent.filter((item) => item.where !== entry.where)].slice(0, 4) }),
      queries: [],
      rememberQuery: (query) => set({ queries: [query, ...get().queries.filter((item) => item !== query)].slice(0, 5) }),
    }),
    { name: STORE_KEYS.searches, storage, skipHydration: true },
  ),
)

const STORES = [useRoleStore, useWishlistStore, useCompareStore, useRecentStore, useCurrencyStore, useConsentStore, useAnnounceStore, useSearchesStore]

/** Reads every store once, after mount (`ShellEffects`). Safe with blocked storage: `safeStorage` never throws. */
export const rehydrateShellStores = () => {
  for (const store of STORES) void store.persist.rehydrate()
}
