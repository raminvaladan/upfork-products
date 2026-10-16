"use client"

import * as React from "react"
import { AlertTriangleIcon, Trash2Icon } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { guard } from "./commands"
import { ContactForm } from "./contact-form"
import { book, useContacts } from "./store"

/** Every delete, and "Discard changes?", asks here (never window.confirm). */
export function ConfirmDialog() {
  const confirm = useContacts((s) => s.confirm)
  const [shown, setShown] = React.useState(confirm)
  if (confirm && confirm !== shown) setShown(confirm)
  const destructive = shown?.tone !== "default"
  return (
    <AlertDialog open={!!confirm} onOpenChange={(o) => !o && book.ui({ confirm: null })}>
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogMedia className={cn(destructive ? "bg-destructive/10 text-destructive dark:bg-destructive/20" : "bg-muted text-foreground")}>
            {destructive ? <Trash2Icon /> : <AlertTriangleIcon />}
          </AlertDialogMedia>
          <AlertDialogTitle>{shown?.title}</AlertDialogTitle>
          <AlertDialogDescription>{shown?.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{destructive ? "Cancel" : "Keep editing"}</AlertDialogCancel>
          <AlertDialogAction
            variant={destructive ? "destructive" : "default"}
            onClick={() => {
              const run = confirm?.onConfirm
              book.ui({ confirm: null })
              run?.()
            }}
          >
            {shown?.action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

const SHORTCUTS: [string[][], string][] = [
  [[["/"]], "Search"],
  [[["N"]], "New contact"],
  [[["↑"], ["↓"]], "Move through the list"],
  [[["Enter"]], "Open"],
  [[["J"], ["K"]], "Next / previous contact"],
  [[["E"]], "Edit"],
  [[["F"]], "Favourite"],
  [[["X"]], "Select"],
  [[["Space"]], "Select the focused row"],
  [[["Shift", "click"]], "Select a range"],
  [[["Delete"]], "Delete (asks first)"],
  [[["Esc"]], "Close or clear"],
  [[["G", "A"], ["G", "F"], ["G", "S"], ["G", "B"]], "All / Favourites / Spam / Blocked"],
  [[["1"], ["2"], ["3"]], "List / Grid / Table"],
  [[["Ctrl", "Enter"]], "Save a form"],
  [[["?"]], "This list"],
]

export function ShortcutsDialog() {
  const open = useContacts((s) => s.shortcutsOpen)
  return (
    <Dialog open={open} onOpenChange={(o) => book.ui({ shortcutsOpen: o })}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>They pause while you type in a field.</DialogDescription>
        </DialogHeader>
        <dl className="grid gap-0.5 text-sm">
          {SHORTCUTS.map(([combos, what]) => (
            <div key={what} className="flex items-center justify-between gap-4 rounded-md px-2 py-1.5 odd:bg-muted/50">
              <dt className="text-foreground/85">{what}</dt>
              <dd className="flex flex-wrap items-center justify-end gap-1.5">
                {combos.map((keys, i) => (
                  <React.Fragment key={i}>
                    {i > 0 && <span className="text-xs text-muted-foreground">/</span>}
                    <KbdGroup>
                      {keys.map((k) => (
                        <Kbd key={k}>{k}</Kbd>
                      ))}
                    </KbdGroup>
                  </React.Fragment>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  )
}

/** New Contact: a focused dialog on wider screens, a full-screen sheet on phones. */
export function NewContactDialog({ phone }: { phone: boolean }) {
  const composing = useContacts((s) => s.composing)
  const close = (o: boolean) => !o && guard(() => book.ui({ composing: { open: false } }))
  const form = composing.open && <ContactForm defaults={composing.defaults} variant="dialog" />
  if (phone)
    return (
      <Sheet open={composing.open} onOpenChange={close}>
        <SheetContent side="right" className="w-full gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-none">
          <SheetHeader className="border-b px-6 py-4">
            <SheetTitle>New Contact</SheetTitle>
            <SheetDescription className="sr-only">Add someone to your contacts.</SheetDescription>
          </SheetHeader>
          {form}
        </SheetContent>
      </Sheet>
    )
  return (
    <Dialog open={composing.open} onOpenChange={close}>
      <DialogContent className="flex max-h-[min(52rem,calc(100dvh-2rem))] flex-col gap-0 p-0 sm:max-w-xl">
        <DialogHeader className="border-b px-6 pt-5 pb-4">
          <DialogTitle>New Contact</DialogTitle>
          <DialogDescription>Fields marked * are required.</DialogDescription>
        </DialogHeader>
        {form}
      </DialogContent>
    </Dialog>
  )
}
