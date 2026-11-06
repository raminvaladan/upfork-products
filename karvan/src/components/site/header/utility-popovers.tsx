"use client"

import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import { Heart, Play, Settings, ShieldCheck, Luggage, Sparkles, X, LogOut } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { toast } from "sonner"

import { BrandMark } from "@/components/icons/marks"
import { KarvanImage } from "@/components/media/karvan-image"
import { IntentLink } from "@/components/site/intent-link"
import { useShellData } from "@/components/site/shell-context"
import { useTourIndex } from "@/components/site/tour-index"
import { useMoney } from "@/components/site/use-money"
import { Illustration } from "@/components/media/illustrations"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatDays } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { guardFor } from "@/lib/auth/guard"
import { usePathname, useRouter } from "@/lib/i18n/navigation"
import { cn } from "@/lib/utils"
import { useRoleStore, useWishlistStore } from "@/stores/shell"
import type { PopoverName } from "@/stores/shell-ui"

import { LocaleCurrency } from "./locale-currency"

const AppQr = dynamic(() => import("./app-qr").then((module) => module.AppQr), { ssr: false, loading: () => <Skeleton className="size-36 rounded-control" /> })
const NotificationsPanel = dynamic(() => import("./notifications-panel").then((module) => module.NotificationsPanel), {
  ssr: false,
  loading: () => (
    <div className="flex flex-col gap-2">
      <Skeleton className="h-9" />
      <Skeleton className="h-16" />
      <Skeleton className="h-16" />
    </div>
  ),
})

const WIDTHS: Record<PopoverName, string> = { locale: "w-80", wishlist: "w-96", app: "w-80", notifications: "w-[26rem]", account: "w-64" }

function WishlistPanel({ onClose }: { onClose: () => void }) {
  const t = useTranslations("popovers.wishlist")
  const locale = useLocale() as Locale
  const ids = useWishlistStore((state) => state.ids)
  const remove = useWishlistStore((state) => state.remove)
  const places = useWishlistStore((state) => state.places)
  const removePlace = useWishlistStore((state) => state.removePlace)
  const { destinations } = useShellData()
  const money = useMoney()
  const { data, isPending, isError, refetch } = useTourIndex({ enabled: ids.length > 0 })

  if (ids.length === 0 && places.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 px-2 py-4 text-center">
        <Illustration name="suitcase" className="size-20" />
        <p className="text-sm font-medium">{t("emptyTitle")}</p>
        <p className="text-[0.8125rem] leading-snug text-muted-foreground">{t("emptyBody")}</p>
        <IntentLink href="/tours" onClick={onClose} className={buttonVariants({ size: "sm" })}>
          {t("browse")}
        </IntentLink>
      </div>
    )
  }
  const tours = ids.flatMap((id) => data?.tours.find((tour) => tour.id === id) ?? [])
  const savedPlaces = places.flatMap((slug) => destinations.find((place) => place.slug === slug) ?? [])
  return (
    <div className="flex flex-col gap-2" data-wishlist-panel="">
      <h3 className="text-sm font-semibold">{t("title", { count: ids.length + savedPlaces.length })}</h3>
      {savedPlaces.length > 0 ? (
        <ul className="-mx-1 flex flex-col gap-0.5" data-saved-places="">
          {savedPlaces.slice(0, 4).map((place) => (
            <li key={place.slug} className="group relative flex items-center gap-3 rounded-control p-1 transition-colors duration-150 hover:bg-muted">
              <KarvanImage id={`dest-${place.slug}-cover`} alt="" sizes="64px" ratio="1 / 1" className="size-11 shrink-0 rounded-control" />
              <IntentLink href={`/destinations/${place.slug}`} onClick={onClose} className="min-w-0 flex-1 after:absolute after:inset-0 after:rounded-control">
                <span className="block truncate text-sm font-medium">{place.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{place.country}</span>
              </IntentLink>
              <button type="button" aria-label={t("remove", { name: place.name })} onClick={() => removePlace(place.slug)} className="relative grid size-9 shrink-0 place-items-center rounded-control text-muted-foreground transition-colors duration-150 hover:bg-background hover:text-foreground">
                <X aria-hidden="true" className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {ids.length === 0 ? null : isPending ? (
        <div className="flex flex-col gap-2">
          {ids.slice(0, 3).map((id) => (
            <Skeleton key={id} className="h-16" />
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center gap-2 py-3 text-center text-sm">
          <p>{t("loadFailed")}</p>
          <button type="button" onClick={() => void refetch()} className={buttonVariants({ size: "sm", variant: "outline" })}>
            {t("retry")}
          </button>
        </div>
      ) : (
        <ul className="-mx-1 flex max-h-80 flex-col gap-0.5 overflow-y-auto" data-lenis-prevent="">
          {tours.slice(0, 6).map((tour) => (
            <li key={tour.id} className="group relative flex items-center gap-3 rounded-control p-1 transition-colors duration-150 hover:bg-muted">
              <KarvanImage id={tour.photoId} alt="" sizes="64px" ratio="1 / 1" className="size-14 shrink-0 rounded-control" />
              <IntentLink href={`/tours/${tour.slug}`} onClick={onClose} className="min-w-0 flex-1 after:absolute after:inset-0 after:rounded-control">
                <span className="block truncate text-sm font-medium">{tour.title}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {formatDays(locale, tour.days)}
                  {" · "}
                  {money(tour.from)}
                </span>
              </IntentLink>
              <button type="button" aria-label={t("remove", { name: tour.title })} onClick={() => remove(tour.id)} className="relative grid size-9 shrink-0 place-items-center rounded-control text-muted-foreground transition-colors duration-150 hover:bg-background hover:text-foreground">
                <X aria-hidden="true" className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <IntentLink href="/account/wishlist" onClick={onClose} className={cn(buttonVariants({ size: "sm", variant: "secondary" }), "w-full")}>
        {t("viewAll")}
      </IntentLink>
    </div>
  )
}

function StoreBadges() {
  const t = useTranslations("popovers.app")
  return (
    <div className="grid grid-cols-2 gap-2">
      <a href="https://www.apple.com/app-store/" target="_blank" rel="noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-control bg-foreground px-3 text-background transition-opacity duration-150 hover:opacity-90">
        <BrandMark name="apple" className="size-5" />
        <span className="flex flex-col text-start leading-tight">
          <span className="text-[0.625rem] opacity-80">{t("appStoreOver")}</span>
          <span className="text-[0.8125rem] font-semibold">{t("appStore")}</span>
        </span>
      </a>
      <a href="https://play.google.com/store" target="_blank" rel="noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-control bg-foreground px-3 text-background transition-opacity duration-150 hover:opacity-90">
        <Play aria-hidden="true" className="size-5 fill-current" />
        <span className="flex flex-col text-start leading-tight">
          <span className="text-[0.625rem] opacity-80">{t("playOver")}</span>
          <span className="text-[0.8125rem] font-semibold">{t("play")}</span>
        </span>
      </a>
    </div>
  )
}

function AppPanel() {
  const t = useTranslations("popovers.app")
  return (
    <div className="flex flex-col items-center gap-3 text-center" data-app-panel="">
      <h3 className="text-sm font-semibold">{t("title")}</h3>
      <p className="text-[0.8125rem] leading-snug text-muted-foreground">{t("body")}</p>
      <AppQr label={t("qrLabel")} />
      <StoreBadges />
    </div>
  )
}

function AccountPanel({ onClose }: { onClose: () => void }) {
  const t = useTranslations("popovers.account")
  const role = useRoleStore((state) => state.role)
  const signOut = useRoleStore((state) => state.signOut)
  const router = useRouter()
  const pathname = usePathname()
  const { people } = useShellData()
  const links = [
    { href: "/account/trips", label: t("trips"), Icon: Luggage },
    { href: "/account/wishlist", label: t("wishlist"), Icon: Heart },
    { href: "/account/rewards", label: t("rewards"), Icon: Sparkles, chip: people.traveler.tier },
    { href: "/account/settings/profile", label: t("settings"), Icon: Settings },
  ]
  return (
    <nav aria-label={t("label")} className="flex flex-col gap-0.5" data-account-panel="">
      {links.map(({ href, label, Icon, chip }) => (
        <IntentLink key={href} href={href} onClick={onClose} className="flex min-h-11 items-center gap-2.5 rounded-control px-2 text-sm transition-colors duration-150 hover:bg-muted">
          <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
          <span className="min-w-0 flex-1">{label}</span>
          {chip ? <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[0.6875rem] font-semibold text-accent-text">{chip}</span> : null}
        </IntentLink>
      ))}
      {role === "admin" ? (
        <IntentLink href="/admin" onClick={onClose} className="flex min-h-11 items-center gap-2.5 rounded-control px-2 text-sm transition-colors duration-150 hover:bg-muted">
          <ShieldCheck aria-hidden="true" className="size-4 text-muted-foreground" />
          {t("admin")}
        </IntentLink>
      ) : null}
      <button
        type="button"
        onClick={() => {
          // The session store takes data-role off <html> itself (P5b). A private page can't stay on screen; a public one can.
          signOut()
          onClose()
          toast.success(t("signedOut"))
          if (guardFor(pathname)) router.push("/")
        }}
        data-sign-out=""
        className="mt-1 flex min-h-11 items-center gap-2.5 rounded-control border-t px-2 pt-1 text-start text-sm transition-colors duration-150 hover:bg-muted"
      >
        <LogOut aria-hidden="true" className="size-4 text-muted-foreground" />
        {t("signOut")}
      </button>
    </nav>
  )
}

/** The one popover behind the header's buttons. It hangs from the button that asked and hands focus back to it. */
export function UtilityPopovers({ name, anchor, onClose }: { name: PopoverName; anchor: HTMLElement; onClose: () => void }) {
  const t = useTranslations("popovers")
  return (
    <PopoverPrimitive.Root
      open
      modal={false}
      onOpenChange={(open, details) => {
        if (open) return
        // A press on the button that opened it is its own toggle: let the click do that, or it would close and reopen.
        if (details.reason === "outside-press" && anchor.contains(details.event.target as Node)) return
        onClose()
      }}
    >
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Positioner anchor={anchor} side="bottom" align="end" sideOffset={8} collisionPadding={12} className="isolate z-50">
          <PopoverPrimitive.Popup
            data-slot="popover-content"
            data-utility-popover={name}
            aria-label={t(`titles.${name}`)}
            finalFocus={() => anchor}
            className={cn(
              "max-h-[calc(100dvh-5.5rem)] max-w-[calc(100vw-1.5rem)] origin-(--transform-origin) overflow-y-auto rounded-card bg-popover p-3.5 text-sm text-popover-foreground shadow-xl ring-1 ring-foreground/10 outline-hidden transition-[opacity,scale] duration-150 ease-karvan data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:scale-[0.98] data-starting-style:opacity-0",
              WIDTHS[name],
            )}
            data-lenis-prevent=""
          >
            {name === "locale" ? <LocaleCurrency /> : name === "wishlist" ? <WishlistPanel onClose={onClose} /> : name === "app" ? <AppPanel /> : name === "notifications" ? <NotificationsPanel onClose={onClose} /> : <AccountPanel onClose={onClose} />}
          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}
