"use client"

import { LoaderCircle } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"

/**
 * Create / edit flows (§11.5): a 480px sheet from the right, a full-height drawer on phones, the form scrolling between
 * a header and a sticky footer (Cancel · primary). The footer submits the form by its id, so the form element stays in
 * the body and Enter submits it as usual.
 */
export function FormSheet({
  open,
  onOpenChange,
  title,
  description,
  formId,
  submitLabel = "Save",
  submitting = false,
  children,
  className,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: React.ReactNode
  description?: React.ReactNode
  /** The id of the <form> inside, which the footer's primary button submits. */
  formId: string
  submitLabel?: React.ReactNode
  submitting?: boolean
  children: React.ReactNode
  className?: string
}) {
  const mobile = useIsMobile()
  const footer = (
    <div className="flex items-center justify-end gap-2 border-t bg-popover px-5 py-4">
      <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
        Cancel
      </Button>
      <Button type="submit" form={formId} disabled={submitting}>
        {submitting && <LoaderCircle aria-hidden className="animate-spin" />}
        {submitLabel}
      </Button>
    </div>
  )

  if (mobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className={cn("h-[calc(100dvh-1.5rem)] max-h-none", className)}>
          {/* shadcn centres a bottom drawer's header with a group-data variant, which a plain text-left can't override */}
          <DrawerHeader className="border-b px-5 text-left group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left">
            <DrawerTitle className="text-h2">{title}</DrawerTitle>
            {description && <DrawerDescription>{description}</DrawerDescription>}
          </DrawerHeader>
          <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
          {footer}
        </DrawerContent>
      </Drawer>
    )
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className={cn("w-full gap-0 bg-popover p-0 sm:max-w-120", className)}>
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle className="text-h2">{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        {footer}
      </SheetContent>
    </Sheet>
  )
}
