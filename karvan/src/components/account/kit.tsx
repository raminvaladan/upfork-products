"use client"

import { LoaderCircle } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * Small parts P6b's pages share. A switch that is a button with `role="switch"`, not Base UI's (a fair weight for a page with a budget,
 * and the preferences matrix has 24 of them); its thumb slides on `inset-inline-start`, so it reads the right way in Persian too.
 */
export function Toggle({ checked, onChange, label, disabled, className, describedBy, ...data }: { checked: boolean; onChange: (next: boolean) => void; label: string; disabled?: boolean; className?: string; describedBy?: string } & { [key: `data-${string}`]: string | undefined }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} aria-describedby={describedBy} disabled={disabled} onClick={() => onChange(!checked)} className={cn("account-switch", className)} {...data}>
      <span aria-hidden="true" className="account-switch-thumb" />
    </button>
  )
}

/** A short id for one press: a write sent twice with it (a double click, a retry) is the same write (`redeemReward`). */
export const requestId = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), (byte) => "abcdefghijklmnopqrstuvwxyz0123456789"[byte % 36]).join("")

/**
 * "Remove" that asks once, in place: the button becomes a sentence with Confirm and Keep, so nothing leaves on one stray click and no
 * dialog opens for a small thing. Escape keeps it; focus goes to Keep, the safe answer.
 */
export function ConfirmInline({ label, question, confirm, keep, onConfirm, icon, className, ...data }: { label: ReactNode; question: string; confirm: string; keep: string; onConfirm: () => Promise<unknown> | void; icon?: ReactNode; className?: string } & { [key: `data-${string}`]: string | undefined }) {
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const keepButton = useRef<HTMLButtonElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (asking) keepButton.current?.focus()
  }, [asking])
  if (!asking) {
    return (
      <Button ref={opener} type="button" variant="ghost" size="sm" className={cn("h-10", className)} onClick={() => setAsking(true)} {...data}>
        {icon}
        {label}
      </Button>
    )
  }
  return (
    <div
      role="group"
      aria-label={question}
      className="account-confirm"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return
        event.stopPropagation()
        setAsking(false)
        requestAnimationFrame(() => opener.current?.focus())
      }}
    >
      <span className="text-[0.8125rem]">{question}</span>
      <Button
        type="button"
        variant="destructive"
        size="sm"
        className="h-9"
        disabled={busy}
        aria-busy={busy || undefined}
        data-confirm-yes=""
        onClick={async () => {
          setBusy(true)
          try {
            await onConfirm()
          } finally {
            setBusy(false)
            setAsking(false)
          }
        }}
      >
        {busy ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : null}
        {confirm}
      </Button>
      <Button ref={keepButton} type="button" variant="ghost" size="sm" className="h-9" onClick={() => setAsking(false)} data-confirm-no="">
        {keep}
      </Button>
    </div>
  )
}

/** A section of a page: a heading, its line, and its own action at the far end. */
export function Section({ id, title, lead, action, children, className, ...data }: { id: string; title: ReactNode; lead?: ReactNode; action?: ReactNode; children: ReactNode; className?: string } & { [key: `data-${string}`]: string | undefined }) {
  return (
    <section aria-labelledby={`${id}-title`} className={cn("grid grid-cols-1 gap-3", className)} {...data}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="type-h3">
            {title}
          </h2>
          {lead ? <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">{lead}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}
