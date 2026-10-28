"use client"

import * as React from "react"

const subscribeNothing = () => () => {}

/**
 * True on macOS and iOS, where shortcuts use ⌘; elsewhere they use Ctrl. The server and the hydrating render assume a
 * Mac (the brief writes ⌘K), and Windows or Linux readers see "Ctrl" right after hydration.
 */
export function useIsMac() {
  return React.useSyncExternalStore(
    subscribeNothing,
    () => /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent),
    () => true,
  )
}

/** The label of the platform's shortcut modifier: "⌘" or "Ctrl". */
export function useModKey() {
  return useIsMac() ? "⌘" : "Ctrl"
}
