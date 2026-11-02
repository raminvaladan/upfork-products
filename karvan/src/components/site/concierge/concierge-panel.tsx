"use client"

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { ArrowUp, Heart, Sparkles, Square, Star, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useCallback, useEffect, useRef, useState } from "react"

import { ArrowNext } from "@/components/icons/directional"
import { KarvanImage } from "@/components/media/karvan-image"
import { IntentLink } from "@/components/site/intent-link"
import type { PanelProps } from "@/components/site/panels/open"
import { useCurrency, useMoney } from "@/components/site/use-money"
import { buttonVariants } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { MockAIProvider } from "@/lib/ai/mock-provider"
import type { AiBlock, AiTour, AiTurn } from "@/lib/ai/types"
import { formatDays, formatNumber, formatRating } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"
import { useWishlistStore } from "@/stores/shell"
import { useShellUi } from "@/stores/shell-ui"

function TourRail({ tours, onNavigate }: { tours: AiTour[]; onNavigate: () => void }) {
  const t = useTranslations("concierge")
  const locale = useLocale() as Locale
  const money = useMoney()
  const saved = useWishlistStore((state) => state.ids)
  const toggle = useWishlistStore((state) => state.toggle)
  return (
    <ul tabIndex={0} aria-label={t("toursLabel")} data-concierge-tours="" className="fade-inline -mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
      {tours.map((tour) => (
        <li key={tour.id} className="relative w-52 shrink-0 snap-center overflow-hidden rounded-base border bg-card">
          <KarvanImage id={tour.photoId} alt="" sizes="208px" ratio="16 / 10" />
          <button
            type="button"
            aria-pressed={saved.includes(tour.id)}
            aria-label={t(saved.includes(tour.id) ? "unsave" : "save", { name: tour.title })}
            onClick={() => toggle(tour.id)}
            className="absolute end-2 top-2 z-20 grid size-9 place-items-center rounded-full bg-night/60 text-night-foreground transition-colors duration-150 hover:bg-night/80"
          >
            <Heart aria-hidden="true" className={cn("size-4", saved.includes(tour.id) && "fill-current")} />
          </button>
          <div className="flex flex-col gap-0.5 p-2.5">
            <IntentLink href={`/tours/${tour.slug}`} onClick={onNavigate} className="line-clamp-1 text-[0.8125rem] font-semibold after:absolute after:inset-0">
              {tour.title}
            </IntentLink>
            <span className="truncate text-xs text-muted-foreground">
              {tour.place}
              {" · "}
              {formatDays(locale, tour.days)}
            </span>
            <span className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-1 text-muted-foreground">
                <Star aria-hidden="true" className="size-3 fill-accent text-accent" />
                {formatRating(locale, tour.rating)}
                <span>{`(${formatNumber(locale, tour.reviews)})`}</span>
              </span>
              <span className="font-semibold">{money(tour.fromCents)}</span>
            </span>
          </div>
        </li>
      ))}
    </ul>
  )
}

function Block({ block, onChip, onNavigate, disabled }: { block: AiBlock; onChip: (chip: string) => void; onNavigate: () => void; disabled: boolean }) {
  const t = useTranslations("concierge")
  const locale = useLocale() as Locale
  if (block.kind === "text") return <p className="text-sm leading-relaxed whitespace-pre-wrap">{block.text}</p>
  if (block.kind === "tours") return <TourRail tours={block.tours} onNavigate={onNavigate} />
  if (block.kind === "chips") {
    return (
      <div className="flex flex-wrap gap-1.5">
        {block.chips.map((chip) => (
          <button key={chip} type="button" disabled={disabled} onClick={() => onChip(chip)} className="min-h-9 rounded-full border border-input-strong/60 px-3 py-1 text-start text-[0.8125rem] transition-colors duration-150 hover:bg-muted disabled:opacity-50">
            {chip}
          </button>
        ))}
      </div>
    )
  }
  if (block.kind === "cta") {
    return (
      <IntentLink href={block.href} onClick={onNavigate} className={cn(buttonVariants({ size: "sm", variant: "secondary" }), "w-full justify-between")}>
        {block.label}
        <ArrowNext aria-hidden="true" className="size-4" />
      </IntentLink>
    )
  }
  if (block.kind === "plan") {
    return (
      <div className="rounded-base border bg-card p-3" data-concierge-plan="">
        <IntentLink href={block.href} onClick={onNavigate} className="text-[0.8125rem] font-semibold underline-offset-2 hover:underline">
          {block.title}
        </IntentLink>
        <ol className="mt-2 flex flex-col gap-1.5">
          {block.days.map((day) => (
            <li key={day.day} className="flex gap-2 text-[0.8125rem] leading-snug">
              <span className="w-12 shrink-0 text-xs font-medium text-muted-foreground">{t("day", { day: formatNumber(locale, day.day) })}</span>
              <span>{day.title}</span>
            </li>
          ))}
        </ol>
      </div>
    )
  }
  return (
    <div tabIndex={0} className="-mx-4 overflow-x-auto px-4" data-concierge-compare="">
      <table className="w-full min-w-96 border-separate border-spacing-0 overflow-hidden rounded-base border bg-card text-[0.8125rem]">
        <thead>
          <tr>
            <th scope="col" className="sr-only">
              {t("compareRow")}
            </th>
            {block.columns.map((column) => (
              <th key={column.href} scope="col" className="border-b p-2 text-start align-bottom font-semibold">
                <IntentLink href={column.href} onClick={onNavigate} className="line-clamp-2 underline-offset-2 hover:underline">
                  {column.title}
                </IntentLink>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row) => (
            <tr key={row.label}>
              <th scope="row" className="border-t p-2 text-start text-xs font-medium text-muted-foreground">
                {row.label}
              </th>
              {row.values.map((value, index) => (
                <td key={index} className="border-t p-2 align-top">
                  {value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * The Concierge (§7.4): a side panel that never blocks the page, so it's a non-modal dialog that stays open while you click around. It
 * says plainly that it's a demo with no model behind it, and that it can only speak from this site's tours.
 */
export function ConciergePanel({ open, onOpenChange }: PanelProps) {
  const t = useTranslations("concierge")
  const locale = useLocale() as Locale
  const currency = useCurrency()
  const question = useShellUi((state) => state.conciergeQuestion)
  const setQuestion = useShellUi((state) => state.setConciergeQuestion)
  const [turns, setTurns] = useState<AiTurn[]>([])
  const [draft, setDraft] = useState("")
  const [busy, setBusy] = useState(false)
  const abort = useRef<AbortController | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const providerRef = useRef<MockAIProvider | null>(null)
  // The provider reads its sentences through next-intl, whose keys are checked against literal strings; these are built at run time.
  const say = t as unknown as (key: string, values?: Record<string, string | number>) => string

  const toBottom = useCallback(() => {
    const element = scroller.current
    if (element) element.scrollTop = element.scrollHeight
  }, [])

  const send = useCallback(
    async (text: string) => {
      const asked = text.trim()
      if (!asked || abort.current) return
      const controller = new AbortController()
      abort.current = controller
      setBusy(true)
      setDraft("")
      providerRef.current ??= new MockAIProvider({
        locale,
        currency,
        say,
        typewriter: !matchMedia("(prefers-reduced-motion: reduce)").matches,
      })
      setTurns((list) => [...list, { role: "user", blocks: [{ kind: "text", text: asked }] }, { role: "assistant", blocks: [] }])
      const addToReply = (change: (blocks: AiBlock[]) => AiBlock[]) =>
        setTurns((list) => {
          const reply = list[list.length - 1] as AiTurn
          return [...list.slice(0, -1), { ...reply, blocks: change(reply.blocks) }]
        })
      try {
        for await (const event of providerRef.current.stream({ question: asked, history: [], signal: controller.signal })) {
          if (controller.signal.aborted) break
          if (event.type === "text") {
            addToReply((blocks) => {
              const last = blocks[blocks.length - 1]
              return last?.kind === "text" ? [...blocks.slice(0, -1), { kind: "text", text: last.text + event.delta }] : [...blocks, { kind: "text", text: event.delta }]
            })
          } else if (event.type === "block") {
            addToReply((blocks) => [...blocks, event.block])
          }
          requestAnimationFrame(toBottom)
        }
      } catch {
        addToReply((blocks) => [...blocks, { kind: "text", text: say("brain.failed") }])
      } finally {
        abort.current = null
        setBusy(false)
      }
    },
    [currency, locale, say, toBottom],
  )

  // A question handed over from the palette ("Ask Karvan AI").
  useEffect(() => {
    if (!open || !question) return
    setQuestion(null)
    void send(question)
  }, [open, question, send, setQuestion])

  const close = () => onOpenChange(false)
  const suggestions = [t("suggestions.japan"), t("suggestions.honeymoon"), t("suggestions.weekend"), t("suggestions.deals")]

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange} modal={false} disablePointerDismissal>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Popup
          data-concierge=""
          data-lenis-prevent=""
          initialFocus={false}
          className="fixed inset-y-0 end-0 z-45 flex w-full flex-col bg-popover text-popover-foreground shadow-xl outline-hidden transition-[translate,opacity] duration-300 ease-karvan data-ending-style:translate-x-[calc(var(--dir)*2rem)] data-ending-style:opacity-0 data-starting-style:translate-x-[calc(var(--dir)*2rem)] data-starting-style:opacity-0 sm:inset-y-3 sm:end-3 sm:w-[26rem] sm:rounded-card sm:ring-1 sm:ring-foreground/10"
        >
          <header className="flex shrink-0 items-start gap-2.5 border-b p-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-primary-soft-foreground">
              <Sparkles aria-hidden="true" className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <DialogPrimitive.Title className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                {t("title")}
                <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[0.6875rem] font-semibold text-accent-text">{t("demoBadge")}</span>
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-0.5 text-xs leading-snug text-muted-foreground">{t("honest")}</DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close aria-label={t("close")} className="-me-1.5 -mt-1 grid size-11 shrink-0 place-items-center rounded-control transition-colors duration-150 hover:bg-muted">
              <X aria-hidden="true" className="size-5" />
            </DialogPrimitive.Close>
          </header>

          <div ref={scroller} role="log" aria-live="polite" aria-label={t("logLabel")} tabIndex={0} className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain p-4 outline-offset-[-2px]">
            {turns.length === 0 ? (
              <div className="flex flex-col gap-3">
                <p className="text-sm leading-relaxed">{t("greeting")}</p>
                <div className="flex flex-col items-start gap-1.5">
                  {suggestions.map((chip) => (
                    <button key={chip} type="button" data-concierge-suggestion="" onClick={() => void send(chip)} className="min-h-10 rounded-control border border-input-strong/60 px-3 py-1.5 text-start text-[0.8125rem] transition-colors duration-150 hover:bg-muted">
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {turns.map((turn, index) =>
                  turn.role === "user" ? (
                    <div key={index} className="ms-8 self-end rounded-base rounded-ee-sm bg-primary px-3 py-2 text-sm text-primary-foreground">
                      {turn.blocks[0]?.kind === "text" ? turn.blocks[0].text : null}
                    </div>
                  ) : (
                    <div key={index} data-concierge-reply="" className="flex flex-col gap-2.5">
                      {turn.blocks.map((block, position) => (
                        <Block key={position} block={block} onChip={(chip) => void send(chip)} onNavigate={close} disabled={busy} />
                      ))}
                      {busy && index === turns.length - 1 && turn.blocks.length === 0 ? (
                        <span className="flex gap-1 py-1" role="status" aria-label={t("thinking")}>
                          <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground" />
                          <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground [animation-delay:150ms]" />
                          <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground [animation-delay:300ms]" />
                        </span>
                      ) : null}
                    </div>
                  ),
                )}
              </div>
            )}
          </div>

          <form
            className="flex shrink-0 items-end gap-2 border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            onSubmit={(event) => {
              event.preventDefault()
              void send(draft)
            }}
          >
            <Textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  void send(draft)
                }
              }}
              rows={1}
              aria-label={t("inputLabel")}
              placeholder={t("placeholder")}
              className="max-h-28 min-h-11 flex-1 resize-none text-base sm:text-sm"
            />
            {busy ? (
              <button type="button" aria-label={t("stop")} onClick={() => abort.current?.abort()} className={cn(buttonVariants({ size: "icon", variant: "secondary" }), "shrink-0")}>
                <Square aria-hidden="true" className="size-4 fill-current" />
              </button>
            ) : (
              <button type="submit" aria-label={t("send")} disabled={!draft.trim()} className={cn(buttonVariants({ size: "icon" }), "shrink-0")}>
                <ArrowUp aria-hidden="true" className="size-5" />
              </button>
            )}
          </form>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
