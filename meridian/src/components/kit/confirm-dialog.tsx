"use client"

import * as React from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

/**
 * Destructive confirmations (§11.5): an alert dialog whose confirm button is the solid negative one (the only place
 * it appears). `confirmText` makes the reader type a word ("DELETE") before it unlocks, for things that can't be undone.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Delete",
  confirmText,
  tone = "destructive",
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: React.ReactNode
  description: React.ReactNode
  confirmLabel?: string
  /** A word to type before confirming. */
  confirmText?: string
  /** "default" for a confirmed action that destroys nothing (sell, square off): the primary button, not the red one. */
  tone?: "destructive" | "default"
  onConfirm: () => void
}) {
  const [typed, setTyped] = React.useState("")
  const id = React.useId()
  const locked = Boolean(confirmText) && typed !== confirmText

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setTyped("")
        onOpenChange(next)
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-h2">{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {confirmText && (
          <div className="flex flex-col gap-2">
            <Label htmlFor={id} className="text-small font-normal text-muted-foreground">
              Type <span className="font-mono font-semibold text-foreground">{confirmText}</span> to confirm
            </Label>
            <Input id={id} value={typed} onChange={(event) => setTyped(event.target.value)} autoComplete="off" className="font-mono" />
          </div>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel variant="secondary">Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={locked}
            onClick={onConfirm}
            variant={tone === "destructive" ? "destructive-solid" : "default"}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
