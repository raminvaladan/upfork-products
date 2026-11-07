"use client"

import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

/**
 * The one frame behind every header popover, the site's (P3) and the console's (P7a): it hangs from the button that asked, closes on an
 * outside press and on Escape, and hands focus back to that button. A press on the button itself is its toggle, so it doesn't close here.
 */
export function PopoverFrame({ anchor, onClose, label, name, className, children }: { anchor: HTMLElement; onClose: () => void; label: string; name: string; className?: string; children: ReactNode }) {
  return (
    <PopoverPrimitive.Root
      open
      modal={false}
      onOpenChange={(open, details) => {
        if (open) return
        if (details.reason === "outside-press" && anchor.contains(details.event.target as Node)) return
        onClose()
      }}
    >
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Positioner anchor={anchor} side="bottom" align="end" sideOffset={8} collisionPadding={12} className="isolate z-50">
          <PopoverPrimitive.Popup
            data-slot="popover-content"
            data-utility-popover={name}
            aria-label={label}
            finalFocus={() => anchor}
            className={cn(
              "max-h-[calc(100dvh-5.5rem)] max-w-[calc(100vw-1.5rem)] origin-(--transform-origin) overflow-y-auto rounded-card bg-popover p-3.5 text-sm text-popover-foreground shadow-xl ring-1 ring-foreground/10 outline-hidden transition-[opacity,scale] duration-150 ease-karvan data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:scale-[0.98] data-starting-style:opacity-0",
              className,
            )}
            data-lenis-prevent=""
          >
            {children}
          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}
