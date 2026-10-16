"use client"

import * as React from "react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

/**
 * The header's icon buttons: transparent until hovered (in dark mode too — no light squares), a tooltip and an
 * aria-label from `label`, 40 px on touch screens.
 */
export const HeaderButton = React.forwardRef<HTMLButtonElement, React.ComponentProps<"button"> & { label: string; active?: boolean }>(function HeaderButton(
  { label, active, className, children, ...props },
  ref
) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          ref={ref}
          type="button"
          aria-label={label}
          className={cn(
            "inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-accent data-[state=open]:text-accent-foreground pointer-coarse:size-10 [&_svg]:size-[18px]",
            active && "bg-accent text-accent-foreground",
            className
          )}
          {...props}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
})
