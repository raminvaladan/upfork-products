"use client"

import { ArrowRight, BellRing, FolderPlus, Heart, MapPin, Plus, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import { toast } from "sonner"

import { Section } from "@/components/account/kit"
import { AccountGate, AccountPageHead, Bone, EmptyState } from "@/components/account/parts"
import { IntentLink } from "@/components/site/intent-link"
import { useTourIndex } from "@/components/site/tour-index"
import { MiniSelect } from "@/components/site/tours/mini-select"
import { Button, buttonVariants } from "@/components/ui/button"
import type { AccountRows } from "@/lib/account/rows"
import { useTripCatalog } from "@/lib/account/use-account"
import { myKarvanApi } from "@/lib/api/people"
import { formatDay } from "@/lib/format"
import { separator, type Locale } from "@/lib/i18n/locales"
import { useRouter } from "@/lib/i18n/navigation"
import type { TourIndexItem } from "@/lib/site/shell-data"
import { useUrlFilters } from "@/lib/site/use-url-filters"
import { COMPARE_LIMIT, useWishlistStore } from "@/stores/shell"

import { CompareBar, dropOf, isWishSort, itemsOf, Mosaic, SavedTile, sortSaved, WISH_SORTS, type SavedItem } from "./parts"

/** Hearts on this device that no board holds yet: the guest's list, kept as it was when they signed in (DECISIONS P6b.1). */
export function unsorted(hearts: readonly string[], rows: AccountRows, index: readonly TourIndexItem[]): SavedItem[] {
  const boarded = new Set(rows.collections.flatMap((board) => board.items.map((item) => item.tourId)))
  return hearts.flatMap((id, order) => {
    const tour = index.find((entry) => entry.id === id)
    return tour && !boarded.has(id) ? [{ tour, addedAt: null, order, note: null, priceAlert: false, board: null }] : []
  })
}

/** A new board's name, typed in place: one field and one button, Enter sends it (no form needs two clicks). */
export function NewCollectionForm({ customerId, tourId, onDone, autoFocus = true }: { customerId: string; tourId?: string; onDone: (id: string | null) => void; autoFocus?: boolean }) {
  const t = useTranslations("account.wishlist")
  const [name, setName] = useState("")
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState(false)
  return (
    <form
      className="flex flex-wrap items-start gap-2"
      noValidate
      data-new-collection=""
      onSubmit={async (event) => {
        event.preventDefault()
        if (!name.trim()) return setProblem(true)
        setBusy(true)
        try {
          const board = await myKarvanApi.createCollection(customerId, name, tourId)
          toast.success(t("created", { name: board.name.en }))
          onDone(board.id)
        } catch {
          toast.error(t("failed"))
        } finally {
          setBusy(false)
        }
      }}
    >
      <div className="grid min-w-0 flex-1 grid-cols-1 gap-1">
        <label htmlFor="new-collection-name" className="sr-only">
          {t("nameLabel")}
        </label>
        <input
          id="new-collection-name"
          value={name}
          dir="auto"
          maxLength={60}
          autoFocus={autoFocus}
          onChange={(event) => {
            setName(event.target.value)
            setProblem(false)
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") onDone(null)
          }}
          placeholder={t("namePlaceholder")}
          aria-invalid={problem || undefined}
          aria-describedby={problem ? "new-collection-problem" : undefined}
          className="account-input"
          data-collection-name=""
        />
        {problem ? (
          <p id="new-collection-problem" className="text-xs text-destructive-text">
            {t("nameNeeded")}
          </p>
        ) : null}
      </div>
      <Button type="submit" className="h-11" disabled={busy} aria-busy={busy || undefined} data-collection-create="">
        {t("create")}
      </Button>
      <Button type="button" variant="ghost" className="h-11" onClick={() => onDone(null)}>
        {t("cancel")}
      </Button>
    </form>
  )
}

function Skeleton() {
  return (
    <div className="account-page">
      <Bone className="h-16 w-full max-w-lg" />
      <div className="wish-boards">
        {[0, 1, 2].map((key) => (
          <Bone key={key} className="aspect-[4/3] w-full" />
        ))}
      </div>
    </div>
  )
}

function Wishlist({ rows, customerId, initial }: { rows: AccountRows; customerId: string; initial: { sort: string | null } }) {
  const t = useTranslations("account.wishlist")
  const locale = useLocale() as Locale
  const router = useRouter()
  const index = useTourIndex({ enabled: true })
  const catalog = useTripCatalog()
  const hearts = useWishlistStore((state) => state.ids)
  const places = useWishlistStore((state) => state.places)
  const removeHeart = useWishlistStore((state) => state.remove)
  const removePlace = useWishlistStore((state) => state.removePlace)
  const [values, set] = useUrlFilters(["sort"] as const, initial)
  const sort = isWishSort(values.sort) ? values.sort : "added"
  const [creating, setCreating] = useState(false)
  const [picked, setPicked] = useState<string[]>([])
  const tours = index.data?.tours ?? []
  const loose = sortSaved(unsorted(hearts, rows, tours), sort)
  const boards = rows.collections
  const savedPlaces = places.flatMap((slug) => {
    const place = catalog.data?.destinations.find((item) => item.slug === slug)
    return place ? [place] : []
  })
  const toggle = (id: string) => setPicked((current) => (current.includes(id) ? current.filter((item) => item !== id) : current.length >= COMPARE_LIMIT ? current : [...current, id]))
  const moveOptions = [...boards.map((board) => ({ id: board.id, label: board.name[locale] })), { id: "new", label: t("moveNew") }]
  const move = async (tourId: string, to: string) => {
    if (to === "new") {
      const board = await myKarvanApi.createCollection(customerId, t("defaultName"), tourId)
      toast.success(t("movedNew", { name: board.name[locale] }))
      router.push(`/account/wishlist/${board.id}` as never)
      return
    }
    await myKarvanApi.moveItem(customerId, tourId, null, to)
    toast.success(t("moved", { name: boards.find((board) => board.id === to)?.name[locale] ?? "" }))
  }
  const nothing = boards.length === 0 && hearts.length === 0 && places.length === 0
  const alerts = boards.reduce((sum, board) => sum + board.items.filter((item) => item.priceAlert).length, 0)
  const drops = [...boards.flatMap((board) => itemsOf(board, tours, locale)), ...loose].filter((item) => dropOf(item.tour) > 0)

  return (
    <div className="account-page" data-wishlist-page="">
      <AccountPageHead
        title={t("title")}
        lead={t("lead")}
        actions={
          <Button type="button" className="h-11" onClick={() => setCreating(true)} data-collection-new="">
            <FolderPlus aria-hidden="true" className="size-4" />
            {t("new")}
          </Button>
        }
      />
      {creating ? (
        <div className="account-card">
          <NewCollectionForm
            customerId={customerId}
            onDone={(id) => {
              setCreating(false)
              if (id) router.push(`/account/wishlist/${id}` as never)
            }}
          />
        </div>
      ) : null}
      {nothing && !creating ? (
        <div className="account-card">
          <EmptyState
            illustration="map-pin"
            name="wishlist"
            title={t("empty.title")}
            body={t("empty.body")}
            actions={
              <>
                <IntentLink href="/tours" className={buttonVariants({ className: "h-11" })}>
                  {t("empty.browse")}
                </IntentLink>
                <Button type="button" variant="outline" className="h-11" onClick={() => setCreating(true)}>
                  {t("new")}
                </Button>
              </>
            }
          />
        </div>
      ) : null}
      {!nothing ? (
        <div className="wish-summary" data-wish-summary="">
          <p>
            <Heart aria-hidden="true" className="size-4 text-primary-text" />
            {t("summary.saved", { count: loose.length + boards.reduce((sum, board) => sum + board.items.length, 0) })}
          </p>
          <p>
            <BellRing aria-hidden="true" className="size-4 text-primary-text" />
            {t("summary.alerts", { count: alerts })}
          </p>
          <p data-drop-count={drops.length}>
            <span aria-hidden="true" className="size-2 rounded-full bg-success-text" />
            {drops.length ? t("summary.drops", { count: drops.length }) : t("summary.noDrops")}
          </p>
        </div>
      ) : null}
      {boards.length ? (
        <Section id="boards" title={t("boards.title")} lead={t("boards.lead")} data-boards={boards.length}>
          <ul className="wish-boards">
            {boards.map((board) => {
              const items = itemsOf(board, tours, locale)
              const last = board.items.reduce((top, item) => (item.addedAt > top ? item.addedAt : top), board.createdAt)
              return (
                <li key={board.id} className="wish-board" data-board={board.id}>
                  <Mosaic photos={items.map((item) => item.tour.photoId)} />
                  <div className="wish-board-body">
                    <h3 className="text-[0.9375rem] font-semibold">
                      <IntentLink href={`/account/wishlist/${board.id}` as never} className="wish-tile-link" data-board-open={board.id}>
                        <bdi>{board.name[locale]}</bdi>
                      </IntentLink>
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {t("boards.count", { count: board.items.length })}
                      {separator(locale)}
                      {t("boards.updated", { date: formatDay(locale, last) })}
                    </p>
                  </div>
                  <span className="wish-board-go" aria-hidden="true">
                    <ArrowRight className="size-4 rtl:-scale-x-100" />
                  </span>
                </li>
              )
            })}
            <li className="wish-board wish-board-new">
              <button type="button" className="wish-board-new-button" onClick={() => setCreating(true)}>
                <Plus aria-hidden="true" className="size-6" />
                {t("new")}
              </button>
            </li>
          </ul>
        </Section>
      ) : null}
      {loose.length || (hearts.length && !index.data) ? (
        <Section
          id="loose"
          title={t("loose.title")}
          lead={t("loose.lead")}
          action={<MiniSelect label={t("sort.label")} prefix={t("sort.prefix")} value={sort} options={WISH_SORTS.map((id) => ({ id, label: t(`sort.${id}`) }))} onChange={(id) => set({ sort: id === "added" ? null : id })} className="w-full sm:w-60" />}
          data-loose={loose.length}
        >
          <CompareBar picked={picked} clear={() => setPicked([])} />
          <ul className="wish-grid">
            {loose.map((item) => (
              <li key={item.tour.id}>
                <SavedTile
                  item={item}
                  compare={{ on: picked.includes(item.tour.id), full: picked.length >= COMPARE_LIMIT, toggle: () => toggle(item.tour.id) }}
                  actions={
                    <>
                      {boards.length ? (
                        <MiniSelect label={t("moveTo", { title: item.tour.title })} value={null} placeholder={t("move")} options={moveOptions} onChange={(to) => void move(item.tour.id, to)} className="min-w-0 flex-1" align="start" />
                      ) : (
                        <Button type="button" variant="outline" size="sm" className="h-10 flex-1" onClick={() => void move(item.tour.id, "new")} data-move-new={item.tour.id}>
                          <FolderPlus aria-hidden="true" className="size-4" />
                          {t("startBoard")}
                        </Button>
                      )}
                      <Button type="button" variant="ghost" size="icon" className="size-10" aria-label={t("unsave", { title: item.tour.title })} onClick={() => removeHeart(item.tour.id)} data-unsave={item.tour.id}>
                        <X aria-hidden="true" className="size-4" />
                      </Button>
                    </>
                  }
                />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      {savedPlaces.length ? (
        <Section id="places" title={t("places.title")} lead={t("places.lead")} data-places={savedPlaces.length}>
          <ul className="flex flex-wrap gap-2">
            {savedPlaces.map((place) => (
              <li key={place.slug} className="wish-place">
                <IntentLink href={`/destinations/${place.slug}`} className="wish-place-link">
                  <MapPin aria-hidden="true" className="size-4 text-primary-text" />
                  <span>
                    {place.name}
                    <span className="text-muted-foreground">
                      {separator(locale)}
                      {place.country}
                    </span>
                  </span>
                </IntentLink>
                <button type="button" className="wish-place-remove" aria-label={t("places.remove", { name: place.name })} onClick={() => removePlace(place.slug)}>
                  <X aria-hidden="true" className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </div>
  )
}

/** §9.4: boards with cover mosaics, the hearts on this device not yet on a board, and saved places. */
export function WishlistPage({ initial }: { initial: { sort: string | null } }) {
  return <AccountGate skeleton={<Skeleton />}>{(rows, customerId) => <Wishlist rows={rows} customerId={customerId} initial={initial} />}</AccountGate>
}
