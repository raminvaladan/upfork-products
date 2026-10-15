"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

export interface IconButtonProps extends Omit<React.ComponentProps<typeof Button>, "children"> {
  /** Accessible name, also shown as the tooltip. */
  label: string
  icon: React.ReactNode
  shortcut?: string
  side?: "top" | "bottom" | "left" | "right"
  /** Tooltip text when it should differ from the label. */
  hint?: string
}

/** An icon-only button: always an aria-label, a tooltip on hover/focus, 40 px on touch screens. */
export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, icon, shortcut, side = "bottom", hint, className, variant = "ghost", size = "icon", ...props },
  ref
) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            ref={ref}
            variant={variant}
            size={size}
            aria-label={label}
            className={cn("text-muted-foreground hover:text-foreground aria-expanded:text-foreground pointer-coarse:size-10", className)}
            {...props}
          />
        }
      >
        {icon}
      </TooltipTrigger>
      <TooltipContent side={side}>
        {hint ?? label}
        {shortcut && <Kbd className="ml-1">{shortcut}</Kbd>}
      </TooltipContent>
    </Tooltip>
  )
})
