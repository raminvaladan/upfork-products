"use client"

import { BellRing } from "lucide-react"
import { useTranslations } from "next-intl"
import { useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useSavedSearchStore } from "@/stores/tours"

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** §8.2's price alert. There's no mail here: it's kept on this device, it says so, and a real back end takes the same record. */
export function PriceAlert({
  open,
  onOpenChange,
  queryKey,
  search,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  queryKey: string
  search: string
}) {
  const t = useTranslations("toursPanels.alert")
  const existing = useSavedSearchStore((state) => state.alerts.find((item) => item.key === queryKey))
  const setAlert = useSavedSearchStore((state) => state.setAlert)
  const removeAlert = useSavedSearchStore((state) => state.removeAlert)
  const [email, setEmail] = useState(existing?.email ?? "")
  const [error, setError] = useState(false)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!EMAIL.test(email.trim())) {
      setError(true)
      return
    }
    setAlert({ key: queryKey, search, email: email.trim(), maxUsd: null })
    onOpenChange(false)
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-alert-dialog="">
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BellRing aria-hidden="true" className="size-5 text-primary-text" />
              {t("title")}
            </DialogTitle>
            <DialogDescription>{t("body")}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="alert-email">{t("email")}</Label>
            <Input
              id="alert-email"
              type="email"
              dir="ltr"
              autoComplete="email"
              placeholder="info@example.com"
              value={email}
              aria-invalid={error}
              aria-describedby={error ? "alert-email-error" : undefined}
              onChange={(event) => {
                setEmail(event.target.value)
                setError(false)
              }}
            />
            {error ? (
              <p id="alert-email-error" role="alert" className="text-[0.8125rem] text-destructive-text">
                {t("emailError")}
              </p>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">{t("note")}</p>
          <DialogFooter>
            {existing ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  removeAlert(queryKey)
                  onOpenChange(false)
                }}
              >
                {t("remove")}
              </Button>
            ) : null}
            <Button type="submit" data-alert-submit="">
              {t("submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
