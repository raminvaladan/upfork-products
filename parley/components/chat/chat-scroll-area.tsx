"use client"

import * as React from "react"
import { ScrollArea as ScrollAreaPrimitive } from "@base-ui/react/scroll-area"
import { cn } from "@/lib/utils"

/**
 * The chat's scroll area: Base UI's ScrollArea with a thin scrollbar that shows only while you hover or scroll,
 * and a ref to the viewport (the message list scrolls it by hand).
 */
export function ChatScrollArea({
  className,
  viewportClassName,
  viewportRef,
  onViewportScroll,
  children,
  ...props
}: ScrollAreaPrimitive.Root.Props & {
  viewportClassName?: string
  viewportRef?: React.Ref<HTMLDivElement>
  onViewportScroll?: React.UIEventHandler<HTMLDivElement>
}) {
  return (
    <ScrollAreaPrimitive.Root data-slot="scroll-area" className={cn("group/scroll relative min-h-0 overflow-hidden", className)} {...props}>
      <ScrollAreaPrimitive.Viewport
        ref={viewportRef}
        onScroll={onViewportScroll}
        data-slot="scroll-area-viewport"
        className={cn(
          "size-full overscroll-contain rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset",
          viewportClassName
        )}
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      <ScrollAreaPrimitive.Scrollbar
        orientation="vertical"
        className="z-20 flex w-2 touch-none p-0.5 opacity-0 transition-opacity duration-200 select-none group-hover/scroll:opacity-100 data-scrolling:opacity-100 data-hovering:opacity-100"
      >
        <ScrollAreaPrimitive.Thumb className="w-full rounded-full bg-foreground/15 transition-colors hover:bg-foreground/25" />
      </ScrollAreaPrimitive.Scrollbar>
    </ScrollAreaPrimitive.Root>
  )
}
