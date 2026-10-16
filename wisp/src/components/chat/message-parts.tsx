"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
import { BrainIcon, CheckIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, GlobeIcon, LibraryIcon, Loader2Icon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import type { Message, Source } from "@/lib/chat/types"
import { cn } from "@/lib/utils"

/** Reasoning mode: "Thinking…" with an aurora sweep while it thinks, then a collapsible "Thought for 12s". */
export function ThinkingPanel({ thinking }: { thinking: NonNullable<Message["thinking"]> }) {
  const t = useTranslations("chat")
  const [open, setOpen] = React.useState(!thinking.done)
  const [wasDone, setWasDone] = React.useState(thinking.done)
  if (thinking.done !== wasDone) {
    setWasDone(thinking.done)
    if (thinking.done) setOpen(false)
  }
  return (
    <div className="mb-3">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="inline-flex h-8 items-center gap-2 rounded-full border bg-muted/40 ps-2.5 pe-2 text-[13px] font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
      >
        <BrainIcon className={cn("size-3.5", thinking.done ? "text-muted-foreground" : "text-primary")} />
        {thinking.done ? <span className="text-muted-foreground">{t("thoughtFor", { seconds: thinking.seconds })}</span> : <span className="text-shimmer">{t("thinking")}</span>}
        <ChevronDownIcon className={cn("size-3.5 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
            <p className="mt-2 border-s-2 border-border ps-3 text-[13.5px] leading-relaxed text-muted-foreground">{thinking.summary}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Deep research: Searching 14 sources → Reading 6 → Writing report, live; then the Sources drawer. */
export function ResearchStepper({ research, streaming }: { research: NonNullable<Message["research"]>; streaming: boolean }) {
  const t = useTranslations("chat")
  const [open, setOpen] = React.useState(false)
  const allDone = research.steps.every((s) => s.done)
  return (
    <div className="mb-4 rounded-xl border bg-muted/30 p-3">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-2" aria-label={t("researching")}>
        {research.steps.map((s, i) => {
          const current = !s.done && (i === 0 || research.steps[i - 1].done)
          return (
            <li key={s.label} className="flex items-center gap-2 text-[13px]">
              <span className={cn("flex size-5 items-center justify-center rounded-full border", s.done ? "border-success-fill bg-success-fill/15 text-success" : current ? "border-primary text-primary" : "text-muted-foreground")}>
                {s.done ? <CheckIcon className="size-3" /> : current && streaming ? <Loader2Icon className="size-3 animate-spin motion-reduce:animate-none" /> : <span className="size-1.5 rounded-full bg-current" />}
              </span>
              <span className={cn(s.done ? "text-foreground" : current ? "text-shimmer font-medium" : "text-muted-foreground")}>
                {s.label}
                {s.detail && <span className="text-muted-foreground"> {s.detail}</span>}
              </span>
              {i < research.steps.length - 1 && <ChevronRightIcon aria-hidden className="size-3.5 text-muted-foreground/60 rtl:-scale-x-100" />}
            </li>
          )
        })}
      </ol>
      {research.sources.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="flex -space-x-1.5 rtl:space-x-reverse" aria-hidden>
            {research.sources.slice(0, 5).map((s) => (
              <span key={s.id} className="flex size-6 items-center justify-center rounded-full border bg-card text-muted-foreground">
                <GlobeIcon className="size-3" />
              </span>
            ))}
          </span>
          <button type="button" onClick={() => setOpen(true)} disabled={!allDone && streaming && research.sources.length === 0} className="inline-flex h-7 items-center gap-1.5 rounded-full border bg-card px-2.5 text-xs font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
            <LibraryIcon className="size-3.5" />
            {t("sourcesCount", { count: research.sources.length, n: String(research.sources.length) })}
          </button>
        </div>
      )}
      <SourcesDrawer open={open} onOpenChange={setOpen} sources={research.sources} />
    </div>
  )
}

export function SourcesDrawer({ open, onOpenChange, sources }: { open: boolean; onOpenChange: (o: boolean) => void; sources: Source[] }) {
  const t = useTranslations("chat")
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[min(26rem,100vw)] gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b p-5">
          <SheetTitle>{t("sourcesTitle")}</SheetTitle>
          <SheetDescription>{t("sourcesCount", { count: sources.length, n: String(sources.length) })}</SheetDescription>
        </SheetHeader>
        <ol className="grid gap-2 overflow-y-auto p-4">
          {sources.map((s) => (
            <li key={s.id}>
              <a href={s.url} target="_blank" rel="noreferrer" className="flex gap-3 rounded-xl border p-3 outline-none hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <GlobeIcon className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-mono">[{s.id}]</span>
                    {s.domain}
                  </span>
                  <span className="mt-0.5 block text-sm font-medium">{s.title}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{s.snippet}</span>
                </span>
              </a>
            </li>
          ))}
        </ol>
      </SheetContent>
    </Sheet>
  )
}

/** ‹ 2/3 › between versions of an edited question or a regenerated answer. */
export function BranchSwitcher({ index, total, onPrev, onNext }: { index: number; total: number; onPrev: () => void; onNext: () => void }) {
  const t = useTranslations("chat")
  if (total < 2) return null
  return (
    <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground" role="group" aria-label={t("branch", { current: index + 1, total })}>
      <button type="button" onClick={onPrev} disabled={index === 0} aria-label={t("prevBranch")} className="inline-flex size-7 items-center justify-center rounded-md outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40">
        <ChevronLeftIcon className="size-4 rtl:-scale-x-100" />
      </button>
      <span className="min-w-8 text-center font-mono tabular-nums" dir="ltr">
        {index + 1}/{total}
      </span>
      <button type="button" onClick={onNext} disabled={index === total - 1} aria-label={t("nextBranch")} className="inline-flex size-7 items-center justify-center rounded-md outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40">
        <ChevronRightIcon className="size-4 rtl:-scale-x-100" />
      </button>
    </span>
  )
}
