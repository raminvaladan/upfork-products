"use client"

import { useSyncExternalStore } from "react"

import { safeStorage } from "@/lib/safe-storage"

/**
 * A sidebar folded to its icons, for both app shells (My Karvan, P6a; the console, P7a). The boot script (`config/theme.ts`) sets the
 * attribute on <html> before the first paint from the same key, CSS draws the fold from it, and React only reads it: no layout shift on a
 * reload, and reading the session moves nothing. One mechanism, so neither shell keeps a copy of it.
 */
export type Rail = { useRail: () => boolean; setRail: (folded: boolean) => void; readRail: () => boolean }

export function createRail({ attribute, key, event }: { attribute: string; key: string; event: string }): Rail {
  const readRail = () => document.documentElement.hasAttribute(attribute)
  const subscribe = (listener: () => void) => {
    window.addEventListener(event, listener)
    return () => window.removeEventListener(event, listener)
  }
  function setRail(folded: boolean) {
    document.documentElement.toggleAttribute(attribute, folded)
    if (folded) safeStorage.setItem(key, "1")
    else safeStorage.removeItem(key)
    window.dispatchEvent(new Event(event))
  }
  return { readRail, setRail, useRail: () => useSyncExternalStore(subscribe, readRail, () => false) }
}

/**
 * A sidebar's width, dragged or keyed, kept in the same way: the boot script writes the saved width into `--<name>` on <html> before the
 * first paint, so the column starts at its width. Values outside `[min, max]` are ignored, which also covers a value edited by hand.
 */
export type SidebarWidth = { useWidth: () => number; setWidth: (px: number, save?: boolean) => void; min: number; max: number; initial: number }

export function createSidebarWidth({ variable, key, event, min, max, initial }: { variable: string; key: string; event: string; min: number; max: number; initial: number }): SidebarWidth {
  const read = () => {
    const value = Number.parseFloat(document.documentElement.style.getPropertyValue(variable))
    return Number.isFinite(value) ? value : initial
  }
  const subscribe = (listener: () => void) => {
    window.addEventListener(event, listener)
    return () => window.removeEventListener(event, listener)
  }
  function setWidth(px: number, save = true) {
    const clamped = Math.round(Math.min(max, Math.max(min, px)))
    if (clamped === initial) document.documentElement.style.removeProperty(variable)
    else document.documentElement.style.setProperty(variable, `${clamped}px`)
    if (save) {
      if (clamped === initial) safeStorage.removeItem(key)
      else safeStorage.setItem(key, String(clamped))
    }
    window.dispatchEvent(new Event(event))
  }
  return { min, max, initial, setWidth, useWidth: () => useSyncExternalStore(subscribe, read, () => initial) }
}
