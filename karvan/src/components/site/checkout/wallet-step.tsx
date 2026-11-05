"use client"

import { Wallet } from "lucide-react"
import { useTranslations } from "next-intl"
import type { RefObject } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import type { MethodId } from "@/lib/site/checkout"

/**
 * PayPal, Apple Pay and Google Pay, as our own step: never their page, their colours or their script. It says what a real site would do here and lets the demo say yes or no. Loads on the first reach for one of them.
 */
export function WalletStep({ method, amount, open, onOpenChange, onApprove, onDecline, returnFocus }: { method: MethodId; amount: string; open: boolean; onOpenChange: (open: boolean) => void; onApprove: () => void; onDecline: () => void; returnFocus: RefObject<HTMLElement | null> }) {
  const t = useTranslations("checkout.wallet")
  const name = t(`names.${method as "paypal"}`)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-wallet-step={method} finalFocus={returnFocus}>
        <DialogHeader>
          <span className="mb-1 grid size-11 place-items-center rounded-full bg-primary-soft text-primary-text" aria-hidden="true">
            <Wallet className="size-5" />
          </span>
          <DialogTitle>{t("title", { name })}</DialogTitle>
          <DialogDescription>{t(`body.${method as "paypal"}`, { name, amount })}</DialogDescription>
        </DialogHeader>
        <p className="checkout-note text-sm">{t("demo", { name })}</p>
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" className="h-11" onClick={onDecline} data-wallet-decline="">
            {t("decline")}
          </Button>
          <Button type="button" className="h-11" onClick={onApprove} data-wallet-approve="">
            {t("approve", { amount })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
