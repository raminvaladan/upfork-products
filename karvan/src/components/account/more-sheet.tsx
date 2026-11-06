"use client"

import { Globe, Plus } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"

import { IntentLink } from "@/components/site/intent-link"
import { togglePopover } from "@/components/site/panels/open"
import { useCurrency } from "@/components/site/use-money"
import { buttonVariants } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import type { Locale } from "@/lib/i18n/locales"
import { usePathname } from "@/lib/i18n/navigation"
import { cn } from "@/lib/utils"

import { ACCOUNT_NAV } from "./nav"
import { TierCard } from "./shell"

/** "More" on a phone: the six places the tab bar has no room for, the tier card, and what the top bar folds away there. Loaded on the first press. */
export function MoreSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useTranslations("account.shell")
  const tu = useTranslations("shell.utilities")
  const locale = useLocale() as Locale
  const currency = useCurrency()
  const pathname = usePathname()
  const rest = ACCOUNT_NAV.filter((item) => !item.tab)
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="account-more max-h-[85dvh] gap-0 rounded-t-card p-0" data-account-more="">
        <div className="flex items-baseline justify-between gap-3 px-4 pt-4">
          <SheetTitle className="type-h4">{t("moreTitle")}</SheetTitle>
          <SheetDescription className="sr-only">{t("moreBody")}</SheetDescription>
        </div>
        <nav aria-label={t("moreTitle")} className="overflow-y-auto px-2 py-2">
          <ul className="grid grid-cols-2 gap-1">
            {rest.map((item) => {
              const current = item.match(pathname)
              return (
                <li key={item.id} className="min-w-0">
                  <IntentLink href={item.href as never} onClick={() => onOpenChange(false)} aria-current={current ? "page" : undefined} className={cn("account-more-link", current && "text-primary-text")} data-nav={item.id}>
                    <item.Icon aria-hidden="true" className="size-5 shrink-0" />
                    <span className="min-w-0">{t(`nav.${item.id}`)}</span>
                  </IntentLink>
                </li>
              )
            })}
          </ul>
        </nav>
        <div className="grid grid-cols-1 gap-3 border-t px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <TierCard compact />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={buttonVariants({ variant: "outline", className: "h-11" })} onClick={(event) => void togglePopover("locale", event.currentTarget, locale)} aria-haspopup="dialog">
              <Globe aria-hidden="true" className="size-4" />
              {tu("locale", { currency })}
            </button>
            <IntentLink href="/tours" onClick={() => onOpenChange(false)} className={buttonVariants({ className: "h-11" })}>
              <Plus aria-hidden="true" className="size-4" />
              {t("book")}
            </IntentLink>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
