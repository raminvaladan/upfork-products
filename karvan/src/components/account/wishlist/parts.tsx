"use client"

import { ArrowDownRight, Check, GitCompareArrows, Heart } from "lucide-react"
import { useTranslations } from "next-intl"
import type { ReactNode } from "react"

import { useAccountMoney } from "@/components/account/parts"
import { KarvanImage } from "@/components/media/karvan-image"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { useRouter } from "@/lib/i18n/navigation"
import type { TourIndexItem } from "@/lib/site/shell-data"
import type { WishlistCollection } from "@/lib/schemas/people"
import { cn } from "@/lib/utils"
import { COMPARE_LIMIT, useCompareStore } from "@/stores/shell"

export const WISH_SORTS = ["added", "price-low", "price-high"] as const
export type WishSort = (typeof WISH_SORTS)[number]
export const isWishSort = (value: string | null): value is WishSort => WISH_SORTS.includes(value as WishSort)

/** A saved tour as the pages draw it: the index's public facts, when and where it was saved, and its note and alert on a board. */
export type SavedItem = { tour: TourIndexItem; addedAt: string | null; order: number; note: string | null; priceAlert: boolean; board: string | null }

/** Newest first by the day saved (hearts on this device have no day, only their order, newest first), or by today's price. */
export function sortSaved(items: readonly SavedItem[], sort: WishSort) {
  return [...items].sort((a, b) => {
    if (sort === "price-low") return a.tour.from - b.tour.from || a.order - b.order
    if (sort === "price-high") return b.tour.from - a.tour.from || a.order - b.order
    return (b.addedAt ?? "9999").localeCompare(a.addedAt ?? "9999") || a.order - b.order
  })
}

export const dropOf = (tour: TourIndexItem) => (tour.was !== null && tour.was > tour.from ? tour.was - tour.from : 0)

/** The board's items with their tours, in the board's own order; a tour the index doesn't know any more is left out. */
export function itemsOf(board: WishlistCollection, index: readonly TourIndexItem[], locale: "en" | "fa"): SavedItem[] {
  return board.items.flatMap((item, order) => {
    const tour = index.find((entry) => entry.id === item.tourId)
    return tour ? [{ tour, addedAt: item.addedAt, order, note: item.note?.[locale] ?? null, priceAlert: item.priceAlert, board: board.id }] : []
  })
}

/**
 * A board's cover: its first four trips' photos, laid out by how many there are (one fills it, two split it, three are one tall and two
 * small, four a square of four), so a board of one trip never shows three empty tiles.
 */
export function Mosaic({ photos, className }: { photos: readonly string[]; className?: string }) {
  const shown = photos.slice(0, 4)
  return (
    <div className={cn("wish-mosaic", className)} data-count={shown.length} aria-hidden="true">
      {shown.length === 0 ? (
        <span className="wish-mosaic-empty">
          <Heart className="size-8" />
        </span>
      ) : (
        shown.map((id, index) => <KarvanImage key={`${id}-${index}`} id={id} alt="" ratio="fill" sizes="(min-width: 1024px) 20vw, 50vw" className="wish-mosaic-tile" />)
      )}
    </div>
  )
}

/** Price today, and what it was when it has dropped: two real prices from the tour index (P6a's price drops). */
export function PriceLine({ tour, alert }: { tour: TourIndexItem; alert?: boolean }) {
  const t = useTranslations("account.wishlist")
  const { money } = useAccountMoney()
  const drop = dropOf(tour)
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[0.8125rem]" data-price-drop={drop > 0 ? drop : undefined}>
      <span className="font-semibold">{t("from", { price: money(tour.from) })}</span>
      {drop > 0 ? (
        <>
          <s className="text-muted-foreground">{money(tour.was as number)}</s>
          <span className="account-chip bg-success-soft text-success-text">
            <ArrowDownRight aria-hidden="true" className="size-3.5" />
            {t("dropped", { amount: money(drop) })}
          </span>
        </>
      ) : alert ? (
        <span className="text-xs text-muted-foreground">{t("watching")}</span>
      ) : null}
    </p>
  )
}

/** One saved trip: the whole card opens the tour (BUILD-RULES' clickable rows), and its own buttons sit above the stretched link. */
export function SavedTile({ item, actions, footer, compare }: { item: SavedItem; actions?: ReactNode; footer?: ReactNode; compare: { on: boolean; full: boolean; toggle: () => void } }) {
  const t = useTranslations("account.wishlist")
  const { tour } = item
  return (
    <article className="wish-tile" data-saved={tour.id}>
      <div className="relative">
        <KarvanImage id={tour.photoId} alt="" ratio="4 / 3" sizes="(min-width: 1280px) 22vw, (min-width: 640px) 45vw, 100vw" className="rounded-t-[inherit]" />
        <label className="wish-compare" data-compare-pick={tour.id}>
          <input type="checkbox" className="sr-only" checked={compare.on} disabled={!compare.on && compare.full} onChange={compare.toggle} aria-label={t("compareOne", { title: tour.title })} />
          <span aria-hidden="true" className="wish-compare-box">
            {compare.on ? <Check className="size-3.5" /> : null}
          </span>
          <span aria-hidden="true">{t("compareShort")}</span>
        </label>
      </div>
      <div className="wish-tile-body">
        <h3 className="text-[0.9375rem] leading-snug font-semibold">
          <IntentLink href={`/tours/${tour.slug}`} className="wish-tile-link">
            {tour.title}
          </IntentLink>
        </h3>
        <p className="text-xs text-muted-foreground">{t("meta", { place: tour.place, days: tour.days })}</p>
        <PriceLine tour={tour} alert={item.priceAlert} />
        {footer}
      </div>
      {actions ? <div className="wish-tile-actions">{actions}</div> : null}
    </article>
  )
}

/** Up to three picked trips, then the site's own compare page (§7.6) through its own store. */
export function CompareBar({ picked, clear }: { picked: readonly string[]; clear: () => void }) {
  const t = useTranslations("account.wishlist")
  const router = useRouter()
  const setCompare = useCompareStore.setState
  return (
    <div className="flex flex-wrap items-center gap-2" data-compare-bar={picked.length}>
      <span className="text-[0.8125rem] text-muted-foreground" aria-live="polite">
        {picked.length === 0 ? t("compareHint", { count: COMPARE_LIMIT }) : t("comparePicked", { count: picked.length, limit: COMPARE_LIMIT })}
      </span>
      <Button
        type="button"
        variant="outline"
        className="h-10"
        disabled={picked.length < 2}
        data-compare-go=""
        onClick={() => {
          setCompare({ ids: [...picked], trayOpen: false })
          clear()
          router.push("/compare")
        }}
      >
        <GitCompareArrows aria-hidden="true" className="size-4" />
        {t("compare", { count: picked.length })}
      </Button>
    </div>
  )
}
