import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

export type IconChipTone = "neutral" | "primary" | "positive" | "warning" | "negative" | "info" | "gold"

const toneClass: Record<IconChipTone, string> = {
  neutral: "bg-muted text-muted-foreground",
  primary: "bg-primary-soft text-primary-soft-foreground",
  positive: "bg-positive-soft text-positive-text",
  warning: "bg-warning-soft text-warning-text",
  negative: "bg-negative-soft text-negative-text",
  info: "bg-info-soft text-info-text",
  gold: "bg-gold-soft text-gold-foreground",
}

const sizeClass = { sm: "size-7 rounded-md [&>svg]:size-3.5", md: "size-8 rounded-lg [&>svg]:size-4", lg: "size-10 rounded-[10px] [&>svg]:size-5" } as const

/**
 * The 32px icon chip of KPIs and lists (§7.5): neutral by default. Colour only when the icon itself carries a status
 * (an overdue alert, a reached milestone) — categories are never told apart by colour outside charts.
 */
export function IconChip({
  icon: Icon,
  tone = "neutral",
  size = "md",
  className,
}: {
  icon: LucideIcon
  tone?: IconChipTone
  size?: keyof typeof sizeClass
  className?: string
}) {
  return (
    <span aria-hidden className={cn("inline-flex shrink-0 items-center justify-center", sizeClass[size], toneClass[tone], className)}>
      <Icon strokeWidth={1.75} />
    </span>
  )
}
