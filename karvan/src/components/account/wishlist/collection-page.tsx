"use client"

import { ArrowLeft, PencilLine, Share2, StickyNote, Trash2, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import { toast } from "sonner"

import { ConfirmInline, Toggle } from "@/components/account/kit"
import { AccountGate, AccountPageHead, Bone, EmptyState } from "@/components/account/parts"
import { IntentLink } from "@/components/site/intent-link"
import { useTourIndex } from "@/components/site/tour-index"
import { MiniSelect } from "@/components/site/tours/mini-select"
import { Button, buttonVariants } from "@/components/ui/button"
import type { AccountRows } from "@/lib/account/rows"
import { myKarvanApi } from "@/lib/api/people"
import { copyText } from "@/lib/copy-text"
import type { Locale } from "@/lib/i18n/locales"
import { useRouter } from "@/lib/i18n/navigation"
import { useUrlFilters } from "@/lib/site/use-url-filters"
import type { WishlistCollection } from "@/lib/schemas/people"
import { COMPARE_LIMIT, useWishlistStore } from "@/stores/shell"

import { CompareBar, isWishSort, itemsOf, Mosaic, SavedTile, sortSaved, WISH_SORTS, type SavedItem } from "./parts"
import { unsorted } from "./wishlist-page"

function Rename({ board, customerId, onDone }: { board: WishlistCollection; customerId: string; onDone: () => void }) {
  const t = useTranslations("account.wishlist")
  const locale = useLocale() as Locale
  const [name, setName] = useState(board.name[locale])
  const [busy, setBusy] = useState(false)
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      noValidate
      data-rename=""
      onSubmit={async (event) => {
        event.preventDefault()
        if (!name.trim()) return
        setBusy(true)
        try {
          await myKarvanApi.renameCollection(board.id, customerId, name)
          toast.success(t("renamed"))
          onDone()
        } catch {
          toast.error(t("failed"))
        } finally {
          setBusy(false)
        }
      }}
    >
      <label htmlFor="rename-collection" className="sr-only">
        {t("nameLabel")}
      </label>
      <input id="rename-collection" value={name} dir="auto" maxLength={60} autoFocus onChange={(event) => setName(event.target.value)} onKeyDown={(event) => event.key === "Escape" && onDone()} className="account-input type-h3 min-w-0 flex-1" data-rename-input="" />
      <Button type="submit" className="h-11" disabled={busy || !name.trim()} data-rename-save="">
        {t("save")}
      </Button>
      <Button type="button" variant="ghost" className="h-11" onClick={onDone}>
        {t("cancel")}
      </Button>
    </form>
  )
}

/** A note on one saved trip, written in place and kept on Save; a note is the traveler's own, never shown to anyone else. */
function Note({ item, board, customerId }: { item: SavedItem; board: string; customerId: string }) {
  const t = useTranslations("account.wishlist")
  const [open, setOpen] = useState(false)
  const [text, setText] = useState(item.note ?? "")
  const [busy, setBusy] = useState(false)
  if (!open) {
    return item.note ? (
      <button type="button" className="wish-note" onClick={() => setOpen(true)} data-note={item.tour.id}>
        <StickyNote aria-hidden="true" className="size-3.5 shrink-0" />
        <span dir="auto" className="line-clamp-2 text-start">
          {item.note}
        </span>
      </button>
    ) : (
      <button type="button" className="wish-note wish-note-add" onClick={() => setOpen(true)} data-note-add={item.tour.id}>
        <StickyNote aria-hidden="true" className="size-3.5 shrink-0" />
        {t("noteAdd")}
      </button>
    )
  }
  return (
    <form
      className="grid grid-cols-1 gap-2"
      onSubmit={async (event) => {
        event.preventDefault()
        setBusy(true)
        try {
          await myKarvanApi.setItem(board, customerId, item.tour.id, { note: text })
          setOpen(false)
        } catch {
          toast.error(t("failed"))
        } finally {
          setBusy(false)
        }
      }}
    >
      <label htmlFor={`note-${item.tour.id}`} className="sr-only">
        {t("noteLabel", { title: item.tour.title })}
      </label>
      <textarea id={`note-${item.tour.id}`} value={text} onChange={(event) => setText(event.target.value)} rows={2} dir="auto" maxLength={280} autoFocus placeholder={t("notePlaceholder")} className="account-composer-input text-[0.8125rem]" data-note-input={item.tour.id} />
      <div className="flex gap-2">
        <Button type="submit" size="sm" className="h-9" disabled={busy} data-note-save={item.tour.id}>
          {t("save")}
        </Button>
        <Button type="button" size="sm" variant="ghost" className="h-9" onClick={() => setOpen(false)}>
          {t("cancel")}
        </Button>
      </div>
    </form>
  )
}

/** "Share": there's no server to hold a public page in the demo, so it sends the trips' own public links, and the page says so (DECISIONS P6b.2). */
async function share(board: WishlistCollection, items: readonly SavedItem[], locale: Locale, words: { title: string; copied: string; failed: string }) {
  const origin = window.location.origin
  const prefix = locale === "fa" ? "/fa" : ""
  const text = [board.name[locale], ...items.map((item) => `${item.tour.title}: ${origin}${prefix}/tours/${item.tour.slug}`)].join("\n")
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title: words.title, text })
      return
    } catch (error) {
      if ((error as Error).name === "AbortError") return
    }
  }
  if (await copyText(text)) toast.success(words.copied)
  else toast.error(words.failed)
}

function Collection({ rows, customerId, id, initial }: { rows: AccountRows; customerId: string; id: string; initial: { sort: string | null } }) {
  const t = useTranslations("account.wishlist")
  const locale = useLocale() as Locale
  const router = useRouter()
  const index = useTourIndex({ enabled: true })
  const hearts = useWishlistStore((state) => state.ids)
  const [values, set] = useUrlFilters(["sort"] as const, initial)
  const sort = isWishSort(values.sort) ? values.sort : "added"
  const [renaming, setRenaming] = useState(false)
  const [picked, setPicked] = useState<string[]>([])
  // Only the session's own boards are here (`useAccount`): another customer's id and a made-up one fall to the same answer (DECISIONS P6a.3).
  const board = rows.collections.find((item) => item.id === id) ?? null
  if (!board) {
    return (
      <div className="account-page" data-collection-page="missing">
        <div className="account-card">
          <EmptyState
            illustration="compass"
            name="collection-missing"
            heading="h1"
            title={t("missing.title")}
            body={t("missing.body")}
            actions={
              <IntentLink href={"/account/wishlist" as never} className={buttonVariants({ className: "h-11" })}>
                {t("missing.back")}
              </IntentLink>
            }
          />
        </div>
      </div>
    )
  }
  const tours = index.data?.tours ?? []
  const items = sortSaved(itemsOf(board, tours, locale), sort)
  const others = rows.collections.filter((item) => item.id !== board.id)
  const fromDevice = unsorted(hearts, rows, tours)
  const toggle = (tourId: string) => setPicked((current) => (current.includes(tourId) ? current.filter((item) => item !== tourId) : current.length >= COMPARE_LIMIT ? current : [...current, tourId]))
  const run = async (work: () => Promise<unknown>, done?: string) => {
    try {
      await work()
      if (done) toast.success(done)
    } catch {
      toast.error(t("failed"))
    }
  }
  return (
    <div className="account-page" data-collection-page={board.id}>
      <IntentLink href={"/account/wishlist" as never} className="link-arrow inline-flex items-center gap-1.5 text-sm font-medium">
        <ArrowLeft aria-hidden="true" className="size-4 rtl:-scale-x-100" />
        {t("back")}
      </IntentLink>
      <div className="wish-head">
        <Mosaic photos={items.map((item) => item.tour.photoId)} className="wish-head-mosaic" />
        <div className="grid min-w-0 flex-1 grid-cols-1 content-center gap-3">
          {renaming ? (
            <Rename board={board} customerId={customerId} onDone={() => setRenaming(false)} />
          ) : (
            <AccountPageHead title={<bdi data-collection-title="">{board.name[locale]}</bdi>} lead={t("boards.count", { count: board.items.length })} />
          )}
          <div className="flex flex-wrap gap-2">
            {!renaming ? (
              <Button type="button" variant="outline" className="h-10" onClick={() => setRenaming(true)} data-rename-open="">
                <PencilLine aria-hidden="true" className="size-4" />
                {t("rename")}
              </Button>
            ) : null}
            <Button type="button" variant="outline" className="h-10" disabled={items.length === 0} onClick={() => void share(board, items, locale, { title: board.name[locale], copied: t("shareCopied"), failed: t("failed") })} data-share="">
              <Share2 aria-hidden="true" className="size-4" />
              {t("share")}
            </Button>
            <ConfirmInline
              label={t("delete")}
              icon={<Trash2 aria-hidden="true" className="size-4" />}
              question={t("deleteAsk")}
              confirm={t("deleteYes")}
              keep={t("keep")}
              data-delete-collection=""
              onConfirm={() =>
                run(async () => {
                  await myKarvanApi.removeCollection(board.id, customerId)
                  router.replace("/account/wishlist" as never)
                }, t("deleted"))
              }
            />
          </div>
          <p className="text-xs text-muted-foreground" data-share-note="">
            {t("shareNote")}
          </p>
        </div>
      </div>
      {items.length === 0 && index.data ? (
        <div className="account-card">
          <EmptyState
            illustration="suitcase"
            name="collection-empty"
            title={t("emptyBoard.title")}
            body={fromDevice.length ? t("emptyBoard.fromDevice", { count: fromDevice.length }) : t("emptyBoard.body")}
            actions={
              <IntentLink href="/tours" className={buttonVariants({ className: "h-11" })}>
                {t("empty.browse")}
              </IntentLink>
            }
          />
        </div>
      ) : (
        <>
          <div className="account-toolbar">
            <CompareBar picked={picked} clear={() => setPicked([])} />
            <MiniSelect label={t("sort.label")} prefix={t("sort.prefix")} value={sort} options={WISH_SORTS.map((key) => ({ id: key, label: t(`sort.${key}`) }))} onChange={(key) => set({ sort: key === "added" ? null : key })} className="w-full sm:ms-auto sm:w-60" />
          </div>
          <ul className="wish-grid" data-items={items.length}>
            {items.map((item) => (
              <li key={item.tour.id}>
                <SavedTile
                  item={item}
                  compare={{ on: picked.includes(item.tour.id), full: picked.length >= COMPARE_LIMIT, toggle: () => toggle(item.tour.id) }}
                  footer={
                    <div className="grid grid-cols-1 gap-2 pt-1">
                      <Note item={item} board={board.id} customerId={customerId} />
                      <div className="flex items-center justify-between gap-2">
                        <span id={`alert-${item.tour.id}`} className="text-[0.8125rem]">
                          {t("alert")}
                        </span>
                        <Toggle checked={item.priceAlert} label={t("alertOf", { title: item.tour.title })} describedBy={`alert-${item.tour.id}`} onChange={(on) => void run(() => myKarvanApi.setItem(board.id, customerId, item.tour.id, { priceAlert: on }), on ? t("alertOn") : t("alertOff"))} data-alert={item.tour.id} />
                      </div>
                    </div>
                  }
                  actions={
                    <>
                      {others.length ? (
                        <MiniSelect
                          label={t("moveTo", { title: item.tour.title })}
                          value={null}
                          placeholder={t("move")}
                          options={others.map((other) => ({ id: other.id, label: other.name[locale] }))}
                          onChange={(to) => void run(() => myKarvanApi.moveItem(customerId, item.tour.id, board.id, to), t("moved", { name: others.find((other) => other.id === to)?.name[locale] ?? "" }))}
                          className="min-w-0 flex-1"
                          align="start"
                        />
                      ) : (
                        <span className="flex-1" />
                      )}
                      <Button type="button" variant="ghost" size="icon" className="size-10" aria-label={t("removeFrom", { title: item.tour.title })} onClick={() => void run(() => myKarvanApi.setItem(board.id, customerId, item.tour.id, null), t("removed"))} data-item-remove={item.tour.id}>
                        <X aria-hidden="true" className="size-4" />
                      </Button>
                    </>
                  }
                />
              </li>
            ))}
          </ul>
        </>
      )}
      {fromDevice.length ? (
        <section className="account-card grid grid-cols-1 gap-3" aria-labelledby="add-from-device" data-add-from-device={fromDevice.length}>
          <h2 id="add-from-device" className="type-h4">
            {t("addFromDevice")}
          </h2>
          <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {fromDevice.map((item) => (
              <li key={item.tour.id}>
                <button
                  type="button"
                  className="account-row-link w-full text-start"
                  onClick={() =>
                    void run(() => myKarvanApi.moveItem(customerId, item.tour.id, null, board.id), t("moved", { name: board.name[locale] }))
                  }
                  data-add-item={item.tour.id}
                >
                  <span className="min-w-0 flex-1 truncate text-sm">{item.tour.title}</span>
                  <span className="text-xs text-primary-text">{t("add")}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}

function Skeleton() {
  return (
    <div className="account-page">
      <Bone className="h-5 w-32" />
      <div className="wish-head">
        <Bone className="wish-head-mosaic" />
        <div className="grid flex-1 content-center gap-3">
          <Bone className="h-9 w-64" />
          <Bone className="h-10 w-80" />
        </div>
      </div>
      <div className="wish-grid">
        {[0, 1, 2].map((key) => (
          <Bone key={key} className="aspect-[3/4] w-full" />
        ))}
      </div>
    </div>
  )
}

/** §9.4's collection page. The id comes from the address but is only looked for among the session's own boards. */
export function CollectionPage({ id, initial }: { id: string; initial: { sort: string | null } }) {
  return <AccountGate skeleton={<Skeleton />}>{(rows, customerId) => <Collection rows={rows} customerId={customerId} id={id} initial={initial} />}</AccountGate>
}

