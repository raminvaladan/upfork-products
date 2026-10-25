import { cn } from "@/lib/utils"
import { ALL_VOCABS, DELAYED, type Family, type StatusDef, type VocabName } from "@/lib/domain/status"

/** Classes for a status family: text-safe foreground on its own tint, plus the line colour for dots. */
export const FAMILY_CLASS: Record<Family, { badge: string; text: string; dot: string; line: string; bg: string }> = {
  info: { badge: "bg-info-bg text-info-fg", text: "text-info-fg", dot: "bg-info-line", line: "var(--info-line)", bg: "bg-info-bg" },
  warning: { badge: "bg-warning-bg text-warning-fg", text: "text-warning-fg", dot: "bg-warning-line", line: "var(--warning-line)", bg: "bg-warning-bg" },
  critical: { badge: "bg-critical-bg text-critical-fg", text: "text-critical-fg", dot: "bg-critical-line", line: "var(--critical-line)", bg: "bg-critical-bg" },
  success: { badge: "bg-success-bg text-success-fg", text: "text-success-fg", dot: "bg-success-line", line: "var(--success-line)", bg: "bg-success-bg" },
  planned: { badge: "bg-planned-bg text-planned-fg", text: "text-planned-fg", dot: "bg-planned-line", line: "var(--planned-line)", bg: "bg-planned-bg" },
  neutral: { badge: "bg-neutral-bg text-neutral-fg", text: "text-neutral-fg", dot: "bg-neutral-line", line: "var(--neutral-line)", bg: "bg-neutral-bg" },
}

interface Props<V extends VocabName> {
  vocab: V
  status: keyof (typeof ALL_VOCABS)[V] & string
  size?: "sm" | "md"
  /** Pulse for live states (on by default where the vocabulary marks them live). */
  live?: boolean
  label?: string
  className?: string
}

/** The one status badge: icon + label, coloured by family. Never colour-only. */
export function StatusBadge<V extends VocabName>({ vocab, status, size = "sm", live, label, className }: Props<V>) {
  const def = (ALL_VOCABS[vocab] as Record<string, StatusDef>)[status]
  if (!def) return null
  return <Badge def={def} size={size} live={live ?? !!def.live} label={label} className={className} />
}

export function DelayedBadge({ minutes, size = "sm", className }: { minutes?: number; size?: "sm" | "md"; className?: string }) {
  return <Badge def={DELAYED} size={size} live={false} label={minutes ? `+${minutes} min` : undefined} className={className} />
}

export function Badge({ def, size = "sm", live, label, className }: { def: StatusDef; size?: "sm" | "md"; live?: boolean; label?: string; className?: string }) {
  const f = FAMILY_CLASS[def.family]
  const Icon = def.icon
  return (
    <span
      title={def.hint}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full font-medium leading-none",
        size === "sm" ? "h-[22px] ps-1.5 pe-2 text-[12px]" : "h-7 ps-2 pe-2.5 text-[13px]",
        f.badge,
        className,
      )}
    >
      {live ? (
        <span className="relative flex size-3.5 items-center justify-center" aria-hidden>
          <span className={cn("absolute size-2 rounded-full opacity-60 motion-safe:animate-[live-ping_2.4s_cubic-bezier(0.2,0.8,0.2,1)_infinite]", f.dot)} />
          <span className={cn("relative size-1.5 rounded-full", f.dot)} />
        </span>
      ) : (
        <Icon className={size === "sm" ? "size-3.5" : "size-4"} strokeWidth={2} aria-hidden />
      )}
      {label ?? def.label}
    </span>
  )
}

/** A bare coloured dot with an accessible label, for dense places like map legends and chart keys. */
export function FamilyDot({ family, className }: { family: Family; className?: string }) {
  return <span aria-hidden className={cn("inline-block size-2 shrink-0 rounded-full", FAMILY_CLASS[family].dot, className)} />
}
