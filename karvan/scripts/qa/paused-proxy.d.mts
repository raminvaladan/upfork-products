import type { Page } from "@playwright/test"

export const CUTS: readonly ["marker", "boundary"]
export function startPausedProxy(options: { target: string; port: number; hold: number }): Promise<{ close: () => Promise<void> }>
export function observeShifts(): void
export function readPausedPage(page: Page, options: { port: number; path: string; cut: "marker" | "boundary" }): Promise<{ total: number; sources: string[] }>
