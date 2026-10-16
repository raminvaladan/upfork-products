"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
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
import { buttonVariants } from "@/components/ui/button"
import { useUi } from "@/lib/ui"

/** Every destructive action asks here (never window.confirm). */
export function ConfirmDialog() {
  const tc = useTranslations("common")
  const confirm = useUi((s) => s.confirm)
  const [shown, setShown] = React.useState(confirm)
  if (confirm && confirm !== shown) setShown(confirm)
  return (
    <AlertDialog open={!!confirm} onOpenChange={(o) => !o && useUi.setState({ confirm: null })}>
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>{shown?.title}</AlertDialogTitle>
          <AlertDialogDescription>{shown?.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{tc("cancel")}</AlertDialogCancel>
          <AlertDialogAction
            className={buttonVariants({ variant: "destructive" })}
            onClick={() => {
              const run = confirm?.onConfirm
              useUi.setState({ confirm: null })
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
