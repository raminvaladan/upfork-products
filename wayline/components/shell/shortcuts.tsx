"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Kbd } from "@/components/ui/kbd"
import { useShell } from "@/lib/shell-store"
import { useUi } from "@/lib/ui-store"
import { useClock } from "@/lib/data/store"
import { GO_KEYS } from "./nav"

const isTyping = (e: KeyboardEvent) => {
  const t = e.target as HTMLElement | null
  if (!t) return false
  return t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || !!t.closest("[role=dialog] [cmdk-input]")
}

/** Global shortcuts: ⌘K, ⌘B, g-then-x, ?, ., ⇧D, /. Pages add their own (j/k, o, [ ], e). */
export function GlobalShortcuts() {
  const router = useRouter()
  const goPending = useRef(0)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const shell = useShell.getState()
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        shell.setPalette(!shell.palette)
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault()
        if (window.matchMedia("(min-width: 1024px)").matches) useUi.getState().setRail(!useUi.getState().rail)
        else shell.setMobileNav(!shell.mobileNav)
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e)) return
      if (document.querySelector("[role=dialog][data-state=open]")) return
      if (goPending.current && Date.now() - goPending.current < 1200) {
        goPending.current = 0
        const href = GO_KEYS[e.key.toLowerCase()]
        if (href) {
          e.preventDefault()
          router.push(href)
        }
        return
      }
      if (e.key === "g") {
        goPending.current = Date.now()
        return
      }
      if (e.key === "?") {
        e.preventDefault()
        shell.setShortcuts(true)
      } else if (e.key === "/") {
        e.preventDefault()
        shell.setPalette(true)
      } else if (e.key === ".") {
        const c = useClock.getState()
        c.setPaused(!c.paused)
      } else if (e.key === "D" && e.shiftKey) {
        const ui = useUi.getState()
        ui.setUi({ mode: document.documentElement.classList.contains("dark") ? "light" : "dark" })
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [router])
  return null
}

const SECTIONS: Array<[string, Array<[string, string[]]>]> = [
  [
    "Everywhere",
    [
      ["Search and commands", ["⌘", "K"]],
      ["Focus search", ["/"]],
      ["Toggle sidebar", ["⌘", "B"]],
      ["Pause or resume the simulation", ["."]],
      ["Toggle Night Ops", ["⇧", "D"]],
      ["This cheat sheet", ["?"]],
    ],
  ],
  [
    "Go to",
    [
      ["Live map", ["G", "M"]],
      ["Operations", ["G", "H"]],
      ["Exceptions", ["G", "E"]],
      ["Orders", ["G", "O"]],
      ["Shipments", ["G", "S"]],
      ["Vehicles", ["G", "F"]],
      ["Drivers", ["G", "D"]],
      ["Route planner", ["G", "R"]],
      ["Inventory", ["G", "I"]],
      ["Products", ["G", "P"]],
      ["Warehouses", ["G", "W"]],
      ["Clients", ["G", "C"]],
    ],
  ],
  [
    "Lists",
    [
      ["Next / previous row", ["J", "K"]],
      ["Open row", ["Enter"]],
      ["Preview without leaving", ["O"]],
      ["Select row", ["Space"]],
    ],
  ],
  [
    "Records",
    [
      ["Previous / next record", ["[", "]"]],
      ["Edit", ["E"]],
      ["Close or clear", ["Esc"]],
    ],
  ],
  [
    "Live map",
    [
      ["Fit the fleet", ["F"]],
      ["Zoom in / out", ["+", "−"]],
      ["Pan", ["←", "→"]],
      ["Clear selection", ["Esc"]],
    ],
  ],
]

export function ShortcutsDialog() {
  const open = useShell((s) => s.shortcuts)
  const setOpen = useShell((s) => s.setShortcuts)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[720px]">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>Run the whole command center from the keyboard.</DialogDescription>
        </DialogHeader>
        <div className="grid max-h-[65vh] gap-x-8 gap-y-5 overflow-y-auto sm:grid-cols-2">
          {SECTIONS.map(([title, rows]) => (
            <section key={title}>
              <h3 className="micro mb-1.5 text-faint-foreground">{title}</h3>
              <ul>
                {rows.map(([label, keys]) => (
                  <li key={label} className="flex items-center justify-between border-b border-dashed py-1.5 text-[13px] last:border-0">
                    {label}
                    <span className="flex gap-1">
                      {keys.map((k) => (
                        <Kbd key={k}>{k}</Kbd>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
