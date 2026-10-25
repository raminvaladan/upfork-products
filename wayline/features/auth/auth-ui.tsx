"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { Check, CircleAlert, Eye, EyeOff, Minus } from "lucide-react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { USERS } from "@/lib/data/seed/catalog"
import type { RoleId } from "@/lib/domain/types"

/** Simple, deliberately permissive email check for inline validation. */
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())

/** Shared control sizing: 44 px touch targets on phones, 40 px on desktop. */
export const CONTROL = "h-11 rounded-[10px] text-[14px] sm:h-10"

export function AuthHeading({ overline, title, description }: { overline?: string; title: string; description?: React.ReactNode }) {
  return (
    <header className="mb-7">
      {overline && <p className="micro mb-2 text-faint-foreground">{overline}</p>}
      <h1 tabIndex={-1} className="text-[26px] leading-[32px] font-semibold tracking-[-0.02em] outline-none">{title}</h1>
      {description && <p className="mt-1.5 text-[14px] text-muted-foreground">{description}</p>}
    </header>
  )
}

export function FieldError({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <p id={id} className="flex items-center gap-1 text-[12.5px] font-medium text-critical-fg">
      <CircleAlert className="size-3.5 shrink-0" /> {children}
    </p>
  )
}

/** A labelled text input whose description and error are wired to the input itself. */
export function TextField({
  id,
  label,
  error,
  hint,
  trailing,
  className,
  ...props
}: { id: string; label: string; error?: string; hint?: React.ReactNode; trailing?: React.ReactNode } & React.ComponentProps<"input">) {
  const describedBy = [hint ? `${id}-hint` : "", error ? `${id}-err` : ""].filter(Boolean).join(" ") || undefined
  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id} className="text-[13px]">
          {label}
        </Label>
        {trailing}
      </div>
      <Input id={id} aria-invalid={!!error || undefined} aria-describedby={describedBy} className={CONTROL} {...props} />
      {hint && !error && (
        <p id={`${id}-hint`} className="text-[12.5px] text-muted-foreground">
          {hint}
        </p>
      )}
      {error && <FieldError id={`${id}-err`}>{error}</FieldError>}
    </div>
  )
}

/** Password input with a show/hide toggle. */
export function PasswordField({
  id,
  label,
  value,
  onChange,
  error,
  autoComplete = "current-password",
  trailing,
  describedBy,
  autoFocus,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  error?: string
  autoComplete?: string
  trailing?: React.ReactNode
  describedBy?: string
  autoFocus?: boolean
}) {
  const [shown, setShown] = useState(false)
  const ids = [describedBy, error ? `${id}-err` : ""].filter(Boolean).join(" ") || undefined
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id} className="text-[13px]">
          {label}
        </Label>
        {trailing}
      </div>
      <div className="relative">
        <Input
          id={id}
          type={shown ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          aria-invalid={!!error || undefined}
          aria-describedby={ids}
          autoFocus={autoFocus}
          className={cn(CONTROL, "pe-11")}
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? "Hide password" : "Show password"}
          aria-pressed={shown}
          aria-controls={id}
          className="absolute inset-y-0 end-0 flex w-11 items-center justify-center rounded-e-[10px] text-muted-foreground transition-colors hover:text-foreground"
        >
          {shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {error && <FieldError id={`${id}-err`}>{error}</FieldError>}
    </div>
  )
}

export interface Strength {
  score: 0 | 1 | 2 | 3 | 4
  label: string
  checks: Array<{ key: string; label: string; ok: boolean }>
}

/** Four checks, one point each: length ≥ 12, upper + lower case, a number, a symbol. */
export function passwordStrength(pw: string): Strength {
  const checks = [
    { key: "length", label: "At least 12 characters", ok: pw.length >= 12 },
    { key: "case", label: "Upper and lower case letters", ok: /[a-z]/.test(pw) && /[A-Z]/.test(pw) },
    { key: "number", label: "A number", ok: /\d/.test(pw) },
    { key: "symbol", label: "A symbol", ok: /[^A-Za-z0-9]/.test(pw) },
  ]
  const score = (pw ? checks.filter((c) => c.ok).length : 0) as Strength["score"]
  const label = !pw ? "Not set" : ["Too weak", "Weak", "Fair", "Good", "Strong"][score]
  return { score, label, checks }
}

/** Strength meter: four segments, a label and the checklist (never colour-only). */
export function StrengthMeter({ password, id }: { password: string; id: string }) {
  const s = passwordStrength(password)
  const tone = s.score <= 1 ? "bg-critical-line" : s.score === 2 ? "bg-warning-line" : s.score === 3 ? "bg-info-line" : "bg-success-line"
  const text = s.score <= 1 ? "text-critical-fg" : s.score === 2 ? "text-warning-fg" : s.score === 3 ? "text-info-fg" : "text-success-fg"
  return (
    <div id={id} className="space-y-2" aria-live="polite">
      <div className="flex items-center gap-3">
        <div className="grid flex-1 grid-cols-4 gap-1" role="meter" aria-valuemin={0} aria-valuemax={4} aria-valuenow={s.score} aria-label="Password strength">
          {[1, 2, 3, 4].map((i) => (
            <span key={i} className={cn("h-1.5 rounded-full transition-colors duration-300", password && s.score >= i ? tone : "bg-surface-sunken hairline")} />
          ))}
        </div>
        <span className={cn("min-w-16 text-end text-[12.5px] font-medium", password ? text : "text-faint-foreground")}>{s.label}</span>
      </div>
      <ul className="grid gap-1 sm:grid-cols-2">
        {s.checks.map((c) => (
          <li key={c.key} className={cn("flex items-center gap-1.5 text-[12.5px]", c.ok ? "text-foreground" : "text-muted-foreground")}>
            <span className={cn("flex size-4 items-center justify-center rounded-full", c.ok ? "bg-success-bg text-success-fg" : "bg-surface-sunken text-faint-foreground")}>
              {c.ok ? <Check className="size-3" strokeWidth={3} /> : <Minus className="size-3" />}
            </span>
            {c.label}
            <span className="sr-only">{c.ok ? "(met)" : "(not met)"}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Divider({ children }: { children: React.ReactNode }) {
  return (
    <div className="my-5 flex items-center gap-3 text-[12px] text-faint-foreground">
      <span className="h-px flex-1 bg-border" />
      {children}
      <span className="h-px flex-1 bg-border" />
    </div>
  )
}

export function AltLink({ prompt, href, label }: { prompt: string; href: string; label: string }) {
  return (
    <p className="mt-8 text-center text-[13.5px] text-muted-foreground">
      {prompt}{" "}
      <Link href={href} className="font-medium text-signal-ink underline-offset-4 hover:underline">
        {label}
      </Link>
    </p>
  )
}

/** Initials avatar on the user's hue (same formula as the app shell), without pulling in the data store. */
export function Initials({ name, size = 28 }: { name: string; size?: number }) {
  const hue = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 360
  const letters = name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold"
      style={{ width: size, height: size, fontSize: size * 0.38, background: `oklch(var(--avatar-l, 0.92) 0.05 ${hue})`, color: `oklch(var(--avatar-fl, 0.38) 0.09 ${hue})` }}
    >
      {letters}
    </span>
  )
}

/** The three demo identities offered on the sign-in page. */
export const DEMO_IDENTITIES: Array<{ userId: string; role: RoleId; label: string; name: string; title: string }> = (
  [
    ["USR-01", "admin", "Admin"],
    ["USR-03", "dispatcher", "Dispatcher"],
    ["USR-09", "viewer", "Viewer"],
  ] as const
).map(([userId, role, label]) => {
  const row = USERS.find((u) => u[0] === userId)!
  return { userId, role, label, name: row[1], title: row[3] }
})

/** The identity a password sign-in continues with until the second step completes. */
const PENDING_KEY = "wayline:auth:pending"
export function setPending(p: { userId: string; role: RoleId; email: string }) {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(p))
  } catch {}
}
export function getPending(): { userId: string; role: RoleId; email: string } | null {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}
export function clearPending() {
  try {
    sessionStorage.removeItem(PENDING_KEY)
  } catch {}
}

/** True when the OS or the customizer asks for reduced motion (checked after mount). */
export function useReducedMotion() {
  const [reduce, setReduce] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const read = () => setReduce(mq.matches || document.documentElement.dataset.motion === "reduce")
    read()
    mq.addEventListener("change", read)
    const mo = new MutationObserver(read)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] })
    return () => {
      mq.removeEventListener("change", read)
      mo.disconnect()
    }
  }, [])
  return reduce
}

/** A seconds countdown for "Resend" buttons. */
export function useCooldown(seconds: number) {
  const [left, setLeft] = useState(0)
  useEffect(() => {
    if (left <= 0) return
    const t = setTimeout(() => setLeft((l) => l - 1), 1000)
    return () => clearTimeout(t)
  }, [left])
  return { left, start: () => setLeft(seconds), label: `0:${String(left).padStart(2, "0")}` }
}

/** "Sent" confirmation block used by magic link, forgot password and verify email. */
export function SentNotice({ icon: Icon, title, children }: { icon: React.ComponentType<{ className?: string }>; title: string; children: React.ReactNode }) {
  return (
    <div className="fade-up rounded-[var(--radius)] border bg-surface p-5 shadow-card" role="status">
      <span className="mb-3 flex size-10 items-center justify-center rounded-[12px] bg-success-bg text-success-fg">
        <Icon className="size-5" />
      </span>
      <p className="text-[15px] font-semibold">{title}</p>
      <div className="mt-1 text-[13.5px] text-muted-foreground">{children}</div>
    </div>
  )
}
