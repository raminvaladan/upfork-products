"use client"

import * as React from "react"

import { PRIVACY_KEY, parsePrivacy } from "@/lib/appearance"
import { createPersistedStore } from "@/lib/persisted-store"

/**
 * Privacy mode (§9.1, §10.2): hides every amount rendered by <Money>. Persisted like the appearance (localStorage
 * plus a cookie the root layout reads), so a reload during a screen share never flashes the real figures.
 * <html data-privacy="on|off"> mirrors it for CSS (the `privacy:` variant).
 */
const privacyStore = createPersistedStore<boolean>({
  key: PRIVACY_KEY,
  parse: parsePrivacy,
  serialize: (hidden) => (hidden ? "1" : "0"),
  onChange: (hidden) => document.documentElement.setAttribute("data-privacy", hidden ? "on" : "off"),
})

const InitialPrivacy = React.createContext<boolean | null>(null)

export function PrivacyProvider({ initial, children }: { initial: boolean; children: React.ReactNode }) {
  return <InitialPrivacy value={initial}>{children}</InitialPrivacy>
}

export type Privacy = { hidden: boolean; setHidden: (hidden: boolean) => void; toggle: () => void }

export function usePrivacy(): Privacy {
  const initial = React.useContext(InitialPrivacy)
  if (initial === null) throw new Error("usePrivacy must be used inside <PrivacyProvider>")
  const hidden = React.useSyncExternalStore(privacyStore.subscribe, privacyStore.get, () => initial)
  return React.useMemo(
    () => ({
      hidden,
      setHidden: (next: boolean) => privacyStore.set(next),
      toggle: () => privacyStore.set(!privacyStore.get()),
    }),
    [hidden],
  )
}
