"use client"

import { useTranslations } from "next-intl"
import { useState, type RefObject } from "react"
import { toast } from "sonner"

import { SignInMark } from "@/components/icons/marks/sign-in"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DEMO_ACCOUNTS } from "@/lib/auth/accounts"
import { finishSignIn } from "@/lib/auth/sign-in"
import { useRouter } from "@/lib/i18n/navigation"

import type { Provider } from "./social"

/**
 * The step behind a Google, Apple or Facebook button (DECISIONS P5b.5), in its own file so the dialog's script loads on the first press
 * (or hover, or focus), not with the page: nobody needs it to read or fill the form (LESSONS P5b.13).
 */
export default function SocialStep({
  provider,
  mode,
  next,
  opener,
  onClose,
}: {
  provider: Provider | null
  mode: "in" | "up"
  next: string | null
  opener: RefObject<HTMLElement | null>
  onClose: () => void
}) {
  const t = useTranslations("auth.social")
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const name = provider ? t(`names.${provider}`) : ""
  const traveler = DEMO_ACCOUNTS.find((item) => item.role === "traveler")
  return (
    <Dialog open={provider !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent data-social-step={provider ?? undefined} finalFocus={opener}>
        <DialogHeader>
          <span className="mb-1 grid size-11 place-items-center rounded-full border bg-card" aria-hidden="true">
            {provider ? <SignInMark name={provider} className="size-5" /> : null}
          </span>
          <DialogTitle>{t("title", { name })}</DialogTitle>
          <DialogDescription>{t(mode === "in" ? "bodyIn" : "bodyUp", { name })}</DialogDescription>
        </DialogHeader>
        <p className="checkout-note text-sm">{t("demo", { name })}</p>
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" className="h-11" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            type="button"
            className="h-11"
            loading={pending}
            data-social-continue=""
            onClick={async () => {
              if (!traveler || pending) return
              setPending(true)
              await new Promise((resolve) => setTimeout(resolve, 500))
              const to = finishSignIn({ role: "traveler", account: traveler.account, remember: true, next })
              toast.success(t("done", { name }))
              router.replace(to as never)
            }}
          >
            {t("go")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
