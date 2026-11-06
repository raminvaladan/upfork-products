"use client"

import { Dialog as SheetPrimitive } from "@base-ui/react/dialog"
import { LifeBuoy, Mail, MapPin, MessageCircle, Phone, Ticket, Gift, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"

import { Logo } from "@/components/brand/logo"
import { ArrowNext } from "@/components/icons/directional"
import { KarvanImage } from "@/components/media/karvan-image"
import { IntentLink } from "@/components/site/intent-link"
import type { PanelProps } from "@/components/site/panels/open"
import { useShellData } from "@/components/site/shell-context"
import { useMoney } from "@/components/site/use-money"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { buttonVariants } from "@/components/ui/button"
import { siteConfig } from "@/config/site"
import type { Locale } from "@/lib/i18n/locales"
import { toursHref } from "@/lib/site/tour-links"
import { usePathname } from "@/lib/i18n/navigation"
import { cn } from "@/lib/utils"

import { LocaleCurrency } from "./locale-currency"

/** A big row with room for a thumb: the whole width is the target. */
const bigRow = "flex min-h-14 w-full items-center justify-between gap-3 py-2 type-h3"

/**
 * The phone's whole navigation (§7.1): large type, accordions with photographs, and what a thumb needs at the bottom edge rather than
 * at the far end of a long list. It opens from the end side and fills the screen.
 */
export function MobileMenu({ open, onOpenChange }: PanelProps) {
  const t = useTranslations("menus")
  const locale = useLocale() as Locale
  const { destinations, regions, styles, tours, trending } = useShellData()
  const money = useMoney()
  const close = () => onOpenChange(false)
  const pathname = usePathname()
  const popular = trending.flatMap((slug) => destinations.find((item) => item.slug === slug) ?? [])

  return (
    <SheetPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <SheetPrimitive.Portal>
        <SheetPrimitive.Backdrop className="fixed inset-0 z-50 bg-night/45 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <SheetPrimitive.Popup
          data-mobile-menu=""
          data-lenis-prevent=""
          className="fixed inset-y-0 end-0 z-50 flex w-full flex-col bg-background text-foreground shadow-xl outline-hidden transition-[translate,opacity] duration-300 ease-karvan data-ending-style:translate-x-[calc(var(--dir)*2.5rem)] data-ending-style:opacity-0 data-starting-style:translate-x-[calc(var(--dir)*2.5rem)] data-starting-style:opacity-0 sm:max-w-md"
        >
          <SheetPrimitive.Title className="sr-only">{t("mobileTitle")}</SheetPrimitive.Title>
          <div className="flex h-16 shrink-0 items-center justify-between border-b px-4">
            <IntentLink href="/" onClick={close} aria-label={t("home")} className="flex h-11 items-center">
              <Logo locale={locale} size={1.75} />
            </IntentLink>
            <SheetPrimitive.Close aria-label={t("close")} className="grid size-11 place-items-center rounded-control transition-colors duration-150 hover:bg-muted">
              <X aria-hidden="true" className="size-5" />
            </SheetPrimitive.Close>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
            <Accordion>
              <AccordionItem value="destinations">
                <AccordionTrigger className="min-h-14 items-center py-2 text-xl font-(--heading-weight)">{t("destinations")}</AccordionTrigger>
                <AccordionContent>
                  <ul className="grid grid-cols-2 gap-3 pb-3">
                    {popular.slice(0, 4).map((destination) => (
                      <li key={destination.slug}>
                        <IntentLink href={`/destinations/${destination.slug}`} onClick={close} className="flex flex-col gap-1.5">
                          <KarvanImage id={`dest-${destination.slug}-cover`} alt="" sizes="45vw" ratio="4 / 3" className="rounded-base" />
                          <span className="text-sm font-medium">{destination.name}</span>
                          <span className="text-xs text-muted-foreground">{destination.from !== null ? t("fromPrice", { price: money(destination.from) }) : destination.country}</span>
                        </IntentLink>
                      </li>
                    ))}
                  </ul>
                  <ul className="flex flex-col pb-2">
                    {regions.map((region) => (
                      <li key={region.id}>
                        <IntentLink href={toursHref({ region: region.id })} onClick={close} className="flex min-h-11 items-center justify-between gap-2 text-sm">
                          {region.name}
                          <span className="text-xs text-muted-foreground">{t("destinationCount", { count: destinations.filter((item) => item.region === region.id).length })}</span>
                        </IntentLink>
                      </li>
                    ))}
                    <li>
                      <IntentLink href="/destinations" onClick={close} className="flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary-text">
                        {t("allDestinations", { count: destinations.length })}
                        <ArrowNext aria-hidden="true" className="size-4" />
                      </IntentLink>
                    </li>
                  </ul>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="tours">
                <AccordionTrigger className="min-h-14 items-center py-2 text-xl font-(--heading-weight)">{t("tours")}</AccordionTrigger>
                <AccordionContent>
                  <ul className="flex flex-col gap-1 pb-2">
                    {tours.byLength.map((bucket) => (
                      <li key={bucket.id}>
                        <IntentLink href={toursHref({ minDays: bucket.min, maxDays: bucket.max === 99 ? undefined : bucket.max })} onClick={close} className="flex items-center gap-3 py-1.5">
                          <KarvanImage id={bucket.photoId} alt="" sizes="72px" ratio="1 / 1" className="size-14 shrink-0 rounded-control" />
                          <span className="flex min-w-0 flex-col">
                            <span className="text-sm font-medium">{t(`length.${bucket.id}`)}</span>
                            <span className="text-xs text-muted-foreground">{t("tourCount", { count: bucket.count })}</span>
                          </span>
                        </IntentLink>
                      </li>
                    ))}
                    {tours.byGroup.map((bucket) => (
                      <li key={bucket.id}>
                        <IntentLink href={toursHref({ group: bucket.id })} onClick={close} className="flex min-h-11 items-center justify-between gap-2 text-sm">
                          {t(`group.${bucket.id}`)}
                          <span className="text-xs text-muted-foreground">{t("tourCount", { count: bucket.count })}</span>
                        </IntentLink>
                      </li>
                    ))}
                    <li>
                      <IntentLink href="/tours" onClick={close} className="flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary-text">
                        {t("allTours", { count: tours.total })}
                        <ArrowNext aria-hidden="true" className="size-4" />
                      </IntentLink>
                    </li>
                  </ul>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="styles">
                <AccordionTrigger className="min-h-14 items-center py-2 text-xl font-(--heading-weight)">{t("styles")}</AccordionTrigger>
                <AccordionContent>
                  <ul className="grid grid-cols-2 gap-3 pb-3">
                    {styles.map((style) => (
                      <li key={style.slug}>
                        <IntentLink href={`/travel-styles/${style.slug}`} onClick={close} className="flex flex-col gap-1.5">
                          <KarvanImage id={style.photoId} alt="" sizes="45vw" ratio="4 / 3" className="rounded-base" />
                          <span className="text-sm font-medium">{style.name}</span>
                        </IntentLink>
                      </li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
            <IntentLink href="/deals" onClick={close} className={cn(bigRow, "border-t")}>
              {t("deals")}
            </IntentLink>
            <IntentLink href="/plan-a-trip" onClick={close} className={cn(bigRow, "border-t")}>
              {t("plan")}
            </IntentLink>
            <IntentLink href="/journal" onClick={close} className={cn(bigRow, "border-y")}>
              {t("journal")}
            </IntentLink>

            <ul className="grid grid-cols-2 gap-x-3 py-3">
              {[
                { href: "/track-booking", label: t("quick.track"), Icon: Ticket },
                { href: "/help", label: t("quick.help"), Icon: LifeBuoy },
                { href: "/gift-cards", label: t("quick.gift"), Icon: Gift },
                { href: "/contact", label: t("quick.contact"), Icon: Mail },
              ].map(({ href, label, Icon }) => (
                <li key={href}>
                  <IntentLink href={href} onClick={close} className="flex min-h-11 items-center gap-2 text-sm">
                    <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
                    {label}
                  </IntentLink>
                </li>
              ))}
            </ul>

            <div className="rounded-card bg-muted p-3.5">
              <LocaleCurrency />
            </div>

            <div className="mt-3 flex flex-col gap-0.5 text-sm">
              <a href={`tel:${siteConfig.company.phone.replace(/\s/g, "")}`} className="flex min-h-11 items-center gap-2">
                <Phone aria-hidden="true" className="size-4 text-muted-foreground" />
                <span dir="ltr">{siteConfig.company.phone}</span>
              </a>
              <a href={siteConfig.social.whatsapp} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-2">
                <MessageCircle aria-hidden="true" className="size-4 text-muted-foreground" />
                {t("whatsapp")}
              </a>
              <p className="flex min-h-11 items-center gap-2 text-muted-foreground">
                <MapPin aria-hidden="true" className="size-4 shrink-0" />
                {siteConfig.company.address[locale]}
              </p>
            </div>
          </div>

          {/* The two things most people came here for, at the edge a thumb reaches first. */}
          <div className="grid shrink-0 grid-cols-2 gap-2 border-t bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <IntentLink href={pathname === "/" ? "/login" : `/login?next=${encodeURIComponent(pathname)}`} onClick={close} className={cn(buttonVariants({ variant: "outline" }), "when-guest w-full")}>
              {t("signIn")}
            </IntentLink>
            <IntentLink href="/account" onClick={close} className={cn(buttonVariants({ variant: "outline" }), "when-member w-full")}>
              {t("account")}
            </IntentLink>
            <IntentLink href="/plan-a-trip" onClick={close} className={cn(buttonVariants(), "w-full")}>
              {t("planMyTrip")}
            </IntentLink>
          </div>
        </SheetPrimitive.Popup>
      </SheetPrimitive.Portal>
    </SheetPrimitive.Root>
  )
}
