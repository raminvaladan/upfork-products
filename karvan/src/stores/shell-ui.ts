"use client"

import { create } from "zustand"

/** Panels that load on intent. Each has its own chunk and its own strings (`components/site/panels/panels-host.tsx`). */
export type PanelName = "palette" | "concierge" | "demo" | "customizer" | "mobileMenu" | "searchSheet" | "consolePalette" | "consoleShortcuts"
/** The site header's popovers (P3), and the console's (P7a), each set in its own chunk. */
export type SitePopoverName = "locale" | "wishlist" | "app" | "notifications" | "account"
export type ConsolePopoverName = "consoleInbox"
export type PopoverName = SitePopoverName | ConsolePopoverName

type ShellUi = {
  /** Which panels are open. Several can be: the concierge doesn't block anything. */
  panels: Partial<Record<PanelName, boolean>>
  /** The one open utility popover and the button it hangs from, so focus can go back to it. */
  popover: { name: PopoverName; anchor: HTMLElement } | null
  /** What was typed while the palette was still loading: at 8 KB/s that's a whole word, and it belongs in the box. */
  paletteSeed: string
  /** A question handed over from the palette ("Ask Karvan AI") or a chip. */
  conciergeQuestion: string | null
  /** True while the page's Trip Search Console is off screen: the header shows its compact pill (§7.2). */
  consoleAway: boolean
  setPanel: (name: PanelName, open: boolean) => void
  setPaletteSeed: (seed: string) => void
  setPopover: (popover: ShellUi["popover"]) => void
  setConciergeQuestion: (question: string | null) => void
  setConsoleAway: (away: boolean) => void
}

export const useShellUi = create<ShellUi>((set, get) => ({
  panels: {},
  popover: null,
  paletteSeed: "",
  conciergeQuestion: null,
  consoleAway: false,
  setPanel: (name, open) => set({ panels: { ...get().panels, [name]: open } }),
  setPopover: (popover) => set({ popover }),
  setPaletteSeed: (paletteSeed) => set({ paletteSeed }),
  setConciergeQuestion: (conciergeQuestion) => set({ conciergeQuestion }),
  setConsoleAway: (consoleAway) => set({ consoleAway }),
}))
