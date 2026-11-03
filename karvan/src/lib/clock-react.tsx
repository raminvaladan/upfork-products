"use client"

import * as React from "react"

import { demoToday, type ISODate } from "@/lib/clock"

/**
 * "Today" in a component (docs/DECISIONS.md, P2a.1). During hydration it is the day the server rendered, so the HTML and the
 * first client render agree; straight after, it's the real day, and whatever depends on it re-renders. That's the whole rule
 * that keeps a months-old static page from hydrating wrong or showing a departure that has left.
 */

const SeedDayContext = React.createContext<ISODate | null>(null)

/** Set once, in the root layout, with the server's `demoToday()`. */
export function ClockProvider({ seedDay, children }: { seedDay: ISODate; children: React.ReactNode }) {
  return <SeedDayContext.Provider value={seedDay}>{children}</SeedDayContext.Provider>
}

const MINUTE = 60_000

function subscribeToMinute(listener: () => void) {
  const timer = setInterval(listener, MINUTE)
  document.addEventListener("visibilitychange", listener)
  return () => {
    clearInterval(timer)
    document.removeEventListener("visibilitychange", listener)
  }
}

/** The server's day during hydration, the operator's real day after it. Rolls over at midnight on an open tab. */
export function useToday(): ISODate {
  const seedDay = React.useContext(SeedDayContext)
  return React.useSyncExternalStore(subscribeToMinute, demoToday, () => seedDay ?? demoToday())
}

/** The day the server rendered this page, for comparing with `useToday()`. */
export const useSeedDay = () => React.useContext(SeedDayContext)

const minuteNow = () => Math.floor(Date.now() / MINUTE) * MINUTE

const SECOND = 1000
const secondNow = () => Math.floor(Date.now() / SECOND) * SECOND
const secondListeners = new Set<() => void>()
let secondTimer: ReturnType<typeof setInterval> | undefined
function subscribeToSecond(listener: () => void) {
  secondListeners.add(listener)
  secondTimer ??= setInterval(() => {
    if (!document.hidden) for (const each of secondListeners) each()
  }, SECOND)
  return () => {
    secondListeners.delete(listener)
    if (secondListeners.size === 0) {
      clearInterval(secondTimer)
      secondTimer = undefined
    }
  }
}

/** The moment, to the second, on one shared timer that stops when nothing is reading it and skips hidden tabs. Null until hydration is over: render a placeholder of the same size. */
export const useSecondNow = (): number | null => React.useSyncExternalStore(subscribeToSecond, secondNow, () => null)

/** The moment, to the minute, for countdowns and "5 minutes ago". Null until hydration is over: render a placeholder for it. */
export const useNow = (): number | null => React.useSyncExternalStore(subscribeToMinute, minuteNow, () => null)
