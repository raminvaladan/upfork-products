"use client"

import { LoaderCircle } from "lucide-react"
import { useTranslations } from "next-intl"
import { useState } from "react"
import { toast } from "sonner"

import { Toggle } from "@/components/account/kit"
import { CardForm, firstCardProblem } from "@/components/site/checkout/card-form"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { myKarvanApi } from "@/lib/api/people"
import { cardBrand, cardDigits, cardVerdict, readExpiry, type CardFields } from "@/lib/site/card"

const EMPTY: CardFields = { number: "", name: "", expiry: "", cvc: "" }
const KEPT = ["visa", "mastercard", "amex"] as const

/**
 * "Add a card" (§9.5, row 38): P5a's card form with its live preview and demo cards. The number, the name and the code stay in this
 * dialog's memory and go when it closes; what's saved is the brand, the last four and the expiry, through a type that has room for
 * nothing else (`NewSavedCard`). The demo's declining card is refused as a bank would refuse it.
 */
export default function AddCardDialog({ open, onOpenChange, customerId, today, first }: { open: boolean; onOpenChange: (open: boolean) => void; customerId: string; today: string; first: boolean }) {
  const t = useTranslations("account.payments.add")
  const [card, setCard] = useState<CardFields>(EMPTY)
  const [attempted, setAttempted] = useState(false)
  const [makeDefault, setMakeDefault] = useState(first)
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const close = (next: boolean) => {
    if (!next) {
      setCard(EMPTY)
      setAttempted(false)
      setProblem(null)
    }
    onOpenChange(next)
  }
  const save = async () => {
    setAttempted(true)
    setProblem(null)
    const wrong = firstCardProblem(card, today)
    if (wrong) {
      document.querySelector<HTMLInputElement>(`[data-add-card-form] [data-card-field="${wrong}"]`)?.focus()
      return
    }
    const digits = cardDigits(card.number)
    const brand = cardBrand(digits)
    const expiry = readExpiry(card.expiry)
    if (!KEPT.includes(brand as (typeof KEPT)[number])) return setProblem(t("brandRefused"))
    if (cardVerdict(digits)) return setProblem(t("declined"))
    if (!expiry) return
    setBusy(true)
    try {
      await myKarvanApi.addCard(customerId, { brand: brand as (typeof KEPT)[number], last4: digits.slice(-4), expiryMonth: expiry.month, expiryYear: expiry.year }, makeDefault)
      toast.success(t("added", { last4: digits.slice(-4) }))
      close(false)
    } catch {
      setProblem(t("failed"))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl" data-add-card-dialog="">
        <DialogTitle>{t("title")}</DialogTitle>
        <DialogDescription>{t("lead")}</DialogDescription>
        <form
          className="grid grid-cols-1 gap-4"
          noValidate
          autoComplete="off"
          data-add-card-form=""
          onSubmit={(event) => {
            event.preventDefault()
            void save()
          }}
        >
          <CardForm card={card} onChange={setCard} attempted={attempted} today={today} keptNote={t("kept")} />
          <div className="flex items-center justify-between gap-3 rounded-control bg-muted/60 px-3 py-2.5">
            <span id="add-card-default" className="text-[0.875rem]">
              {first ? t("firstDefault") : t("makeDefault")}
            </span>
            <Toggle checked={makeDefault || first} disabled={first} onChange={setMakeDefault} label={t("makeDefault")} describedBy="add-card-default" data-add-default="" />
          </div>
          {problem ? (
            <p role="alert" className="text-[0.875rem] text-destructive-text" data-add-card-problem="">
              {problem}
            </p>
          ) : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="ghost" className="h-11" onClick={() => close(false)}>
              {t("cancel")}
            </Button>
            <Button type="submit" className="h-11" disabled={busy} aria-busy={busy || undefined} data-add-card-save="">
              {busy ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : null}
              {t("save")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
