"use client"

import { useEffect, useRef, useState } from "react"
import { Check, CircleAlert, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { useFormat } from "@/lib/format"
import { useNow } from "@/lib/data/store"

export interface FormSection {
  id: string
  title: string
  description?: string
  /** Section has everything it needs (tick in the nav). */
  complete?: boolean
  children: React.ReactNode
}

export interface ReadinessItem {
  ok: boolean
  label: string
  hint?: string
}

/**
 * One pattern for every create/edit screen: sections with a sticky nav on the left, a live summary and a
 * readiness checklist on the right, and the primary action. On phones the summary collapses into a sticky
 * bottom bar ("4 of 6 ready · Create order").
 */
export function FormPage({
  sections,
  summary,
  readiness,
  submitLabel,
  onSubmit,
  submitting,
  secondary,
  draftSavedAt,
  errors = [],
}: {
  sections: FormSection[]
  summary: React.ReactNode
  readiness: ReadinessItem[]
  submitLabel: string
  onSubmit: () => void
  submitting?: boolean
  secondary?: React.ReactNode
  draftSavedAt?: number | null
  errors?: Array<{ section: string; message: string }>
}) {
  const [active, setActive] = useState(sections[0]?.id)
  const f = useFormat()
  const now = useNow(5000)
  const ready = readiness.filter((r) => r.ok).length
  const allReady = ready === readiness.length
  useEffect(() => {
    const els = sections.map((s) => document.getElementById(`section-${s.id}`)).filter(Boolean) as HTMLElement[]
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (vis) setActive(vis.target.id.replace("section-", ""))
      },
      { rootMargin: "-80px 0px -55% 0px" },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [sections])

  return (
    <div className="grid gap-[var(--gutter)] pb-24 lg:grid-cols-[180px_minmax(0,1fr)_340px] lg:pb-0">
      <nav aria-label="Form sections" className="hidden lg:block">
        <ol className="sticky top-4 space-y-0.5">
          {sections.map((s, i) => (
            <li key={s.id}>
              <a
                href={`#section-${s.id}`}
                onClick={(e) => {
                  e.preventDefault()
                  document.getElementById(`section-${s.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" })
                }}
                className={cn("flex items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-[13px] text-muted-foreground transition-colors hover:text-foreground", active === s.id && "bg-accent font-medium text-foreground")}
              >
                <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border text-[10.5px] font-semibold", s.complete ? "border-success-line bg-success-line text-white" : "num")}>{s.complete ? <Check className="size-3" strokeWidth={3} /> : i + 1}</span>
                {s.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <form
        className="flex min-w-0 flex-col gap-[var(--gutter)]"
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit()
        }}
        noValidate
      >
        {errors.length > 0 && (
          <div role="alert" className="rounded-[var(--radius)] border border-critical-line/35 bg-critical-bg p-4 text-[13px]">
            <p className="flex items-center gap-2 font-semibold text-critical-fg">
              <CircleAlert className="size-4" /> {errors.length} thing{errors.length === 1 ? "" : "s"} to fix before saving
            </p>
            <ul className="mt-2 list-disc space-y-0.5 ps-6">
              {errors.map((e, i) => (
                <li key={i}>
                  <a href={`#section-${e.section}`} className="text-signal-ink underline-offset-2 hover:underline">
                    {e.message}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
        {sections.map((s) => (
          <section key={s.id} id={`section-${s.id}`} className="scroll-mt-20 rounded-[var(--radius)] border bg-surface p-[var(--card-p)] shadow-card" aria-labelledby={`h-${s.id}`}>
            <header className="mb-4">
              <h2 id={`h-${s.id}`} className="text-[15px] font-semibold">
                {s.title}
              </h2>
              {s.description && <p className="text-[13px] text-muted-foreground">{s.description}</p>}
            </header>
            <div className="space-y-4">{s.children}</div>
          </section>
        ))}
        <button type="submit" hidden />
      </form>
      <aside className="hidden lg:block">
        <div className="sticky top-4 space-y-4">
          <div className="rounded-[var(--radius)] border bg-surface shadow-card">
            <p className="micro border-b px-[var(--card-p)] py-3 text-faint-foreground">Summary</p>
            <div className="p-[var(--card-p)]">{summary}</div>
          </div>
          <Readiness items={readiness} />
          <div className="space-y-2">
            <Button className="w-full" size="lg" disabled={submitting} onClick={onSubmit}>
              {submitting ? <Loader2 className="animate-spin" /> : allReady ? <Check /> : null} {submitLabel}
            </Button>
            {secondary}
            {draftSavedAt ? <p className="text-center text-[12px] text-faint-foreground">Draft saved {f.relative(draftSavedAt, now)}</p> : null}
          </div>
        </div>
      </aside>
      {/* Phone: sticky bottom bar */}
      <div className="glass fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t px-4 py-3 lg:hidden">
        <span className="num text-[13px] text-muted-foreground">
          {ready} of {readiness.length} ready
        </span>
        <Button className="ms-auto" disabled={submitting} onClick={onSubmit}>
          {submitLabel}
        </Button>
      </div>
    </div>
  )
}

export function Readiness({ items }: { items: ReadinessItem[] }) {
  const ready = items.filter((r) => r.ok).length
  return (
    <div className="rounded-[var(--radius)] border bg-surface p-[var(--card-p)] shadow-card">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[13px] font-semibold">Readiness</p>
        <span className="num text-[12px] text-muted-foreground">
          {ready}/{items.length}
        </span>
      </div>
      <ul className="space-y-2.5">
        {items.map((r) => (
          <li key={r.label} className="flex gap-2.5">
            <span className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full transition-colors", r.ok ? "bg-success-line text-white" : "border border-dashed border-border-strong text-faint-foreground")}>{r.ok && <Check className="size-3" strokeWidth={3} />}</span>
            <div>
              <p className={cn("text-[13px]", r.ok ? "font-medium" : "text-muted-foreground")}>{r.label}</p>
              {r.hint && <p className="text-[12px] text-faint-foreground">{r.hint}</p>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** A labelled field with description and error, wired with aria-describedby. */
export function Field({ id, label, required, description, error, children, className }: { id: string; label: string; required?: boolean; description?: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id} className="text-[13px]">
        {label}
        {required ? <span className="font-normal text-muted-foreground"> (required)</span> : null}
      </Label>
      <div aria-describedby={[description ? `${id}-desc` : "", error ? `${id}-err` : ""].filter(Boolean).join(" ") || undefined}>{children}</div>
      {description && !error && (
        <p id={`${id}-desc`} className="text-[12px] text-muted-foreground">
          {description}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="flex items-center gap-1 text-[12px] font-medium text-critical-fg">
          <CircleAlert className="size-3.5" /> {error}
        </p>
      )}
    </div>
  )
}

/** Autosaves a draft per entity to localStorage and warns before leaving with unsaved changes. */
export function useDraft<T>(key: string, value: T, dirty: boolean) {
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    if (!dirty) return
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      try {
        localStorage.setItem(`wayline:draft:${key}`, JSON.stringify(value))
        setSavedAt(Date.now())
      } catch {}
    }, 800)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [key, value, dirty])
  useEffect(() => {
    if (!dirty) return
    const on = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    window.addEventListener("beforeunload", on)
    return () => window.removeEventListener("beforeunload", on)
  }, [dirty])
  const load = (): T | null => {
    try {
      const raw = localStorage.getItem(`wayline:draft:${key}`)
      return raw ? (JSON.parse(raw) as T) : null
    } catch {
      return null
    }
  }
  const clear = () => {
    try {
      localStorage.removeItem(`wayline:draft:${key}`)
    } catch {}
  }
  return { savedAt, load, clear }
}
