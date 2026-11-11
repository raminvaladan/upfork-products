"use client"

import { Archive, Copy, ExternalLink, Eye, LayoutGrid, Pencil, Plus, Rows3, Send, Undo2, EyeOff, Check, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { NuqsAdapter } from "nuqs/adapters/next/app"
import { parseAsStringLiteral, useQueryState } from "nuqs"
import { startTransition, Suspense, useMemo, useRef, useState, type KeyboardEvent } from "react"
import { toast } from "sonner"

import { useConsoleFormat } from "@/components/admin/dashboard/format"
import { PageHeader } from "@/components/admin/page-header"
import { col } from "@/components/data-table/columns"
import { DataTable } from "@/components/data-table/data-table"
import type { ColumnSpec, RowAction, TableView } from "@/components/data-table/types"
import { KarvanImage } from "@/components/media/karvan-image"
import { TourCard } from "@/components/site/cards/tour-card"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { hrefFor, routeById } from "@/config/routes"
import { catalogOpsApi, type CatalogTourRow } from "@/lib/api/catalog-ops"
import { useApiMutation, useApiQuery } from "@/lib/api/hooks"
import { formatRating } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { TOUR_VIEWS, type TourView } from "@/lib/admin/catalog"
import { toTourCardData } from "@/lib/site/tour-card-data"
import { cn } from "@/lib/utils"

import { moneyText, newDraftId, parseMoney, STATE_TONES, StateChip, useCatalogProblem, useStaffId } from "./shared"

type Row = CatalogTourRow
const LAYOUTS = ["table", "grid"] as const
const STATES = ["published", "draft", "scheduled", "archived"] as const

const consoleHref = (id: string) => hrefFor(routeById("admin.tours.detail"), { params: { id } })
const liveHref = (slug: string, locale: Locale) => `${locale === "fa" ? "/fa" : ""}/tours/${slug}`

/** §10.7's list: every tour with its state, KPIs, a table or Tour Card v2 grid of the same rows, bulk publish and quick price. */
export function ToursListPage() {
  // The layout is in the address, which a static page reads only in the browser: until then the same page in its table layout stands in, so
  // nothing moves when it resolves (useSearchParams needs a Suspense boundary to prerender).
  return (
    <NuqsAdapter>
      <Suspense fallback={<ToursList layout="table" setLayout={() => undefined} />}>
        <ToursListFromAddress />
      </Suspense>
    </NuqsAdapter>
  )
}

type Layout = (typeof LAYOUTS)[number]

function ToursListFromAddress() {
  const [layout, setLayout] = useQueryState("layout", parseAsStringLiteral(LAYOUTS).withDefault("table").withOptions({ history: "replace", scroll: false }))
  return <ToursList layout={layout} setLayout={(next) => void setLayout(next)} />
}

function ToursList({ layout, setLayout }: { layout: Layout; setLayout: (layout: Layout) => void }) {
  const t = useTranslations("adminCatalog.tours")
  const ts = useTranslations("adminCatalog.state")
  const tf = useTranslations("adminCatalog.styles")
  const locale = useLocale() as Locale
  const f = useConsoleFormat()
  const staffId = useStaffId()
  const problem = useCatalogProblem()
  const { data, status, refetch, dataUpdatedAt, isFetching } = useApiQuery(["catalog", "tourRows"], () => catalogOpsApi.tourRows())
  const [archiving, setArchiving] = useState<Row[] | null>(null)
  const status$ = useApiMutation((input: { ids: string[]; action: "publish" | "unpublish" | "archive" | "restore" }) => catalogOpsApi.setStatus(input.ids, input.action, staffId))
  const duplicate = useApiMutation((ids: string[]) => Promise.all(ids.map((id) => catalogOpsApi.duplicate(id, staffId, newDraftId()))))
  const rows = data?.rows

  const act = async (ids: string[], action: "publish" | "unpublish" | "archive" | "restore") => {
    try {
      const done = await status$.mutateAsync({ ids, action })
      toast.success(t(`done.${action}`, { count: done.changed.length, skipped: done.skipped.length }))
    } catch (error) {
      problem(error)
    }
  }
  const copy = async (ids: string[]) => {
    try {
      const made = await duplicate.mutateAsync(ids)
      toast.success(t("done.duplicate", { count: made.length }), made.length === 1 ? { action: { label: t("openCopy"), onClick: () => window.location.assign(hrefFor(routeById("admin.tours.edit"), { params: { id: (made[0] as { id: string }).id }, locale })) } } : undefined)
    } catch (error) {
      problem(error)
    }
  }

  const places = useMemo(() => {
    const seen = new Map<string, string>()
    for (const row of rows ?? []) seen.set(row.tour.destinationIds[0] as string, (row.card.destinationNames[0] as { en: string; fa: string })[locale])
    return seen
  }, [rows, locale])

  const columns = useMemo<ColumnSpec<Row>[]>(
    () => [
      col.text<Row>("name", {
        header: t("name"),
        value: (row) => row.tour.title[locale],
        primary: true,
        pin: "start",
        size: 300,
        search: (row) => `${row.tour.title.en} ${row.tour.title.fa} ${row.tour.slug} ${row.card.destinationNames.map((name) => `${name.en} ${name.fa}`).join(" ")}`,
        cell: (row) => (
          <span className="cat-name">
            <KarvanImage id={row.tour.photoIds[0] as string} alt="" sizes="48px" ratio="1 / 1" focal={row.tour.media?.[row.tour.photoIds[0] as string]?.focal} className="cat-thumb" />
            <span className="min-w-0">
              <bdi dir="auto" className="block truncate font-medium">
                {row.tour.title[locale]}
              </bdi>
              <bdi dir="ltr" className="block truncate font-mono text-[0.75rem] text-muted-foreground">
                {row.tour.slug}
              </bdi>
            </span>
          </span>
        ),
      }),
      col.status<Row>("state", { header: t("state"), value: (row) => row.state, label: (value) => ts(value as "draft"), tone: (value) => STATE_TONES[value as "draft"] ?? "neutral", facet: { label: (value) => ts(value as "draft"), order: STATES }, card: true, size: 130 }),
      col.text<Row>("place", { header: t("place"), value: (row) => row.tour.destinationIds[0] as string, label: (id) => places.get(id) ?? id, cell: (row) => <bdi dir="auto">{(row.card.destinationNames[0] as { en: string; fa: string })[locale]}</bdi>, csv: (row) => (row.card.destinationNames[0] as { en: string; fa: string })[locale], facet: { label: (id) => places.get(id) ?? id }, size: 170 }),
      col.text<Row>("style", { header: t("style"), value: (row) => row.tour.styles[0] as string, label: (value) => tf(value as "adventure"), cell: (row) => <span className="text-[0.8125rem]">{row.tour.styles.map((style) => tf(style as "adventure")).join(locale === "fa" ? "، " : ", ")}</span>, facet: { label: (value) => tf(value as "adventure") }, size: 170 }),
      col.number<Row>("days", { header: t("days"), value: (row) => row.tour.durationDays, size: 90 }),
      col.custom<Row>("price", { header: t("price"), value: (row) => row.tour.basePriceCents, cell: (row) => <PriceCell row={row} />, csv: (row) => row.tour.basePriceCents / 100, align: "end", size: 170, card: true }),
      col.money<Row>("from", { header: t("from"), value: (row) => row.card.fromPriceCents, size: 120, hidden: true }),
      col.number<Row>("upcoming", { header: t("upcoming"), value: (row) => row.upcoming, size: 110 }),
      col.number<Row>("bookings", { header: t("bookings"), value: (row) => row.bookings, size: 110, card: true }),
      col.money<Row>("revenue", { header: t("revenue"), value: (row) => row.revenueCents, size: 140 }),
      col.custom<Row>("rating", { header: t("rating"), value: (row) => row.card.rating, cell: (row) => (row.card.reviewCount ? <span className="dt-num">{formatRating(locale, row.card.rating)} <span className="text-muted-foreground">{`(${f.number(row.card.reviewCount)})`}</span></span> : <span className="text-muted-foreground">{t("noReviews")}</span>), size: 120 }),
      ...TOUR_VIEWS.map((view) => col.text<Row>(`q_${view}`, { header: t(`views.${view}`), value: (row) => (row.views.includes(view) ? "1" : "0"), hidden: true, required: true, search: () => "", facet: { label: (value) => value, hidden: true } })),
    ],
    [f, locale, places, t, tf, ts],
  )

  // null draws a count still coming; after a failed load there is none to wait for.
  const count = (view: TourView) => (rows ? rows.filter((row) => row.views.includes(view)).length : status === "error" ? undefined : null)
  const views: TableView[] = TOUR_VIEWS.map((view) => ({ id: view, label: t(`views.${view}`), filters: { [`q_${view}`]: ["1"] }, count: count(view) }))

  const actionsOf = (row: Row): RowAction<Row>[] => {
    const live = row.state === "published"
    return [
      { id: "view", label: t("actions.view"), Icon: Eye, link: { route: "admin.tours.detail", params: { id: row.tour.id } } },
      { id: "edit", label: t("actions.edit"), Icon: Pencil, link: { route: "admin.tours.edit", params: { id: row.tour.id } } },
      ...(live ? [{ id: "live", label: t("actions.live"), Icon: ExternalLink, run: () => window.open(liveHref(row.tour.slug, locale), "_blank", "noopener") }] : []),
      row.state === "archived"
        ? { id: "restore", label: t("actions.restore"), Icon: Undo2, run: () => void act([row.tour.id], "restore") }
        : live || row.state === "scheduled"
          ? { id: "unpublish", label: t("actions.unpublish"), Icon: EyeOff, run: () => void act([row.tour.id], "unpublish") }
          : { id: "publish", label: t("actions.publish"), Icon: Send, run: () => void act([row.tour.id], "publish") },
      { id: "duplicate", label: t("actions.duplicate"), Icon: Copy, run: () => void copy([row.tour.id]) },
      ...(row.state === "archived" ? [] : [{ id: "archive", label: t("actions.archive"), Icon: Archive, tone: "destructive" as const, run: () => setArchiving([row]) }]),
    ]
  }

  return (
    <div className="console-page" data-tours-list={layout}>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <>
            <div className="cat-layout" role="radiogroup" aria-label={t("layout")}>
              {LAYOUTS.map((item) => {
                const Icon = item === "table" ? Rows3 : LayoutGrid
                return (
                  <button key={item} type="button" role="radio" aria-checked={layout === item} className="cat-layout-option" onClick={() => startTransition(() => setLayout(item))} data-layout-option={item}>
                    <Icon aria-hidden="true" className="size-4" />
                    <span>{t(`layouts.${item}`)}</span>
                  </button>
                )
              })}
            </div>
            <Button render={<IntentLink href={hrefFor(routeById("admin.tours.new")) as never} />} nativeButton={false} data-new-tour="">
              <Plus aria-hidden="true" className="size-4" />
              {t("new")}
            </Button>
          </>
        }
        updatedAt={dataUpdatedAt || undefined}
        onRefresh={() => void refetch()}
        refreshing={isFetching}
      />
      <Kpis kpis={data?.kpis ?? null} failed={status === "error"} />
      <DataTable<Row>
        id="tours"
        label={t("title")}
        rows={rows}
        status={status}
        onRetry={() => void refetch()}
        columns={columns}
        getRowId={(row) => row.tour.id}
        rowLink={(row) => ({ route: "admin.tours.detail", params: { id: row.tour.id } })}
        views={views}
        searchPlaceholder={t("search")}
        empty={{ title: t("emptyTitle"), body: t("emptyBody") }}
        viewEmpty={(view) => (view === "draft" || view === "scheduled" || view === "archived" ? { title: t(`viewEmpty.${view}.title`), body: t(`viewEmpty.${view}.body`) } : null)}
        bulkActions={[
          { id: "publish", label: t("actions.publish"), Icon: Send, run: (chosen) => act(chosen.map((row) => row.tour.id), "publish") },
          { id: "unpublish", label: t("actions.unpublish"), Icon: EyeOff, run: (chosen) => act(chosen.map((row) => row.tour.id), "unpublish") },
          { id: "duplicate", label: t("actions.duplicate"), Icon: Copy, run: (chosen) => copy(chosen.map((row) => row.tour.id)) },
        ]}
        rowActions={actionsOf}
        layout={layout}
        renderGrid={(items) => (
          <ul className="cat-grid" data-tour-grid="">
            {items.map(({ row, selected, toggle }) => (
              <li key={row.tour.id} className="cat-grid-item" data-tour-card-id={row.tour.id} data-selected={selected ? "" : undefined}>
                <TourCard tour={toTourCardData(row.card, locale)} href={consoleHref(row.tour.id)} console sizes="(min-width: 1600px) 20vw, (min-width: 1100px) 25vw, (min-width: 700px) 45vw, 100vw" />
                <div className="cat-card-bar">
                  <label className="cat-card-select">
                    <Checkbox checked={selected} onCheckedChange={(value) => toggle(Boolean(value))} aria-label={t("select", { name: row.tour.title[locale] })} />
                    <StateChip state={row.state} />
                  </label>
                  <CardMenu row={row} actions={actionsOf(row)} />
                </div>
              </li>
            ))}
          </ul>
        )}
        countLabel={(shown, total) => (shown === total ? t("count", { count: total }) : t("countOf", { shown, total }))}
      />
      <ArchiveDialog rows={archiving} onClose={() => setArchiving(null)} onConfirm={async (chosen) => { await act(chosen.map((row) => row.tour.id), "archive"); setArchiving(null) }} />
    </div>
  )
}

/** §10.7's four KPIs, each a button that opens its view: what they count is what the view lists. */
function Kpis({ kpis, failed }: { kpis: { total: number; published: number; draft: number; premium: number; archived: number } | null; failed: boolean }) {
  const t = useTranslations("adminCatalog.tours")
  const f = useConsoleFormat()
  const items = [
    { id: "total", view: "all", value: kpis?.total },
    { id: "published", view: "published", value: kpis?.published },
    { id: "draft", view: "draft", value: kpis?.draft },
    { id: "premium", view: "signature", value: kpis?.premium },
  ] as const
  // The view's own tab does the work: its filters, its sort and the address, exactly as pressing it would (P7b.4).
  const open = (view: string) => document.querySelector<HTMLButtonElement>(`[data-table="tours"] [data-view="${view}"]`)?.click()
  return (
    <ul className="cat-kpis" aria-label={t("kpisLabel")} data-tour-kpis="">
      {items.map((item) => (
        <li key={item.id} className="min-w-0">
          <button type="button" className="kpi-card cat-kpi" onClick={() => open(item.view)} data-kpi={item.id} data-kpi-value={item.value ?? ""}>
            <span className="kpi-label">{t(`kpis.${item.id}`)}</span>
            {item.value !== undefined ? <span className="kpi-value">{f.number(item.value)}</span> : failed ? <span className="kpi-value text-muted-foreground">{"—"}</span> : <Skeleton className="h-7 w-16" />}
            <span className="cat-kpi-foot">{item.id === "total" && kpis ? t("kpis.archivedNote", { count: kpis.archived }) : t(`kpis.${item.id}Note` as "kpis.draftNote")}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

/** Quick edit (§10.7): the base per person, typed in place. Enter saves through the builder's own mutation (`setTourBasePrice`), Escape puts it back. */
function PriceCell({ row }: { row: Row }) {
  const t = useTranslations("adminCatalog.tours")
  const f = useConsoleFormat()
  const staffId = useStaffId()
  const problem = useCatalogProblem()
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState("")
  const [wrong, setWrong] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const save = useApiMutation((cents: number) => catalogOpsApi.setBasePrice(row.tour.id, cents, staffId))
  const open = () => {
    setText(moneyText(row.tour.basePriceCents))
    setWrong(false)
    setEditing(true)
    requestAnimationFrame(() => input.current?.select())
  }
  const commit = async () => {
    const cents = parseMoney(text)
    if (cents === null || cents < 10_000) {
      setWrong(true)
      input.current?.focus()
      return
    }
    if (cents === row.tour.basePriceCents) {
      setEditing(false)
      return
    }
    try {
      const done = await save.mutateAsync(cents)
      setEditing(false)
      toast.success(t("priceSaved", { price: f.money(cents), count: done.dates }))
    } catch (error) {
      problem(error)
    }
  }
  const onKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault()
      void commit()
    } else if (event.key === "Escape") {
      event.preventDefault()
      event.stopPropagation()
      setEditing(false)
    }
  }
  if (!editing)
    return (
      <span className="cat-price" data-no-row-click="">
        <span className="dt-num" data-base-price={row.tour.basePriceCents}>
          {f.money(row.tour.basePriceCents)}
        </span>
        <button type="button" className="cat-price-edit" onClick={open} aria-label={t("editPrice", { name: row.tour.title.en === row.tour.title.fa ? row.tour.title.en : row.tour.title[f.locale] })} data-price-edit={row.tour.id}>
          <Pencil aria-hidden="true" className="size-3.5" />
        </button>
      </span>
    )
  return (
    <span className="cat-price is-editing" data-no-row-click="">
      <input
        ref={input}
        className={cn("cat-price-input", wrong && "is-wrong")}
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          setWrong(false)
        }}
        onKeyDown={onKey}
        inputMode="decimal"
        dir="ltr"
        aria-label={t("priceLabel")}
        aria-invalid={wrong || undefined}
        aria-describedby={wrong ? `price-wrong-${row.tour.id}` : undefined}
        data-price-input={row.tour.id}
      />
      <button type="button" className="cat-price-edit" onClick={() => void commit()} aria-label={t("savePrice")} disabled={save.isPending} data-price-save="">
        <Check aria-hidden="true" className="size-3.5" />
      </button>
      <button type="button" className="cat-price-edit" onClick={() => setEditing(false)} aria-label={t("cancelPrice")}>
        <X aria-hidden="true" className="size-3.5" />
      </button>
      {wrong ? (
        <span id={`price-wrong-${row.tour.id}`} className="sr-only" role="alert">
          {t("priceWrong")}
        </span>
      ) : null}
    </span>
  )
}

function CardMenu({ row, actions }: { row: Row; actions: RowAction<Row>[] }) {
  const t = useTranslations("adminCatalog.tours")
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size="sm" data-card-actions={row.tour.id} />}>{t("cardActions")}</DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {actions.map((action) => {
          const Icon = action.Icon
          return action.link ? (
            <DropdownMenuItem key={action.id} render={<IntentLink href={hrefFor(routeById(action.link.route), { params: action.link.params }) as never} />}>
              {Icon ? <Icon aria-hidden="true" className="size-4" /> : null}
              {action.label}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem key={action.id} onClick={() => action.run?.(row)} variant={action.tone === "destructive" ? "destructive" : "default"} data-card-action={action.id}>
              {Icon ? <Icon aria-hidden="true" className="size-4" /> : null}
              {action.label}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Archive asks first, and says what it keeps: a tour with bookings is never deleted (DECISIONS P7c.5). */
function ArchiveDialog({ rows, onClose, onConfirm }: { rows: Row[] | null; onClose: () => void; onConfirm: (rows: Row[]) => Promise<void> }) {
  const t = useTranslations("adminCatalog.tours.archive")
  const locale = useLocale() as Locale
  const [busy, setBusy] = useState(false)
  const row = rows?.[0]
  return (
    <Dialog open={Boolean(rows)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md" data-archive-dialog="">
        <DialogHeader>
          <DialogTitle>{t("title", { name: row?.tour.title[locale] ?? "" })}</DialogTitle>
          <DialogDescription>{row && row.bookings > 0 ? t("withBookings", { count: row.bookings }) : t("body")}</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={async (event) => {
            event.preventDefault()
            if (!rows) return
            setBusy(true)
            await onConfirm(rows)
            setBusy(false)
          }}
        >
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              {t("keep")}
            </Button>
            <Button type="submit" variant="destructive" disabled={busy} autoFocus data-archive-confirm="">
              {t("confirm")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
