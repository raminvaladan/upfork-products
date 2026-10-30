import {
  ArrowDownRight,
  ArrowUpRight,
  CircleCheck,
  CircleMinus,
  CircleX,
  Clock,
  Eye,
  FileText,
  LoaderCircle,
  RefreshCw,
  Repeat,
  Send,
  Snowflake,
  Star,
  TriangleAlert,
  WalletCards,
  Zap,
  type LucideIcon,
} from "lucide-react"

/**
 * Every status in the app (§9.4, fixes D28): a tone, an icon and a label, rendered by <StatusBadge>. Never
 * colour-only, never icon-only. Direction (Long/Short) is not good or bad, so it never uses green or red.
 */

export type StatusTone = "positive" | "warning" | "negative" | "info" | "neutral" | "gold" | "primary" | "outline"

type StatusDef = { label: string; tone: StatusTone; icon: LucideIcon }

export const statusMap = {
  // positive
  completed: { label: "Completed", tone: "positive", icon: CircleCheck },
  paid: { label: "Paid", tone: "positive", icon: CircleCheck },
  active: { label: "Active", tone: "positive", icon: CircleCheck },
  connected: { label: "Connected", tone: "positive", icon: CircleCheck },
  running: { label: "Running", tone: "positive", icon: CircleCheck },
  "on-track": { label: "On track", tone: "positive", icon: CircleCheck },
  sent: { label: "Sent", tone: "positive", icon: CircleCheck },
  "closed-won": { label: "Closed-won", tone: "positive", icon: CircleCheck },
  // warning
  pending: { label: "Pending", tone: "warning", icon: Clock },
  "due-soon": { label: "Due soon", tone: "warning", icon: Clock },
  scheduled: { label: "Scheduled", tone: "warning", icon: Clock },
  "partially-paid": { label: "Partially paid", tone: "warning", icon: Clock },
  paused: { label: "Paused", tone: "warning", icon: Clock },
  "needs-review": { label: "Needs review", tone: "warning", icon: Clock },
  expiring: { label: "Expiring", tone: "warning", icon: Clock },
  // budget health (§12.6 "Needs attention"): ≥ 60% watch, ≥ 90% at risk, over 100% over budget, else OK (neutral)
  watch: { label: "Watch", tone: "warning", icon: Eye },
  // negative
  overdue: { label: "Overdue", tone: "negative", icon: TriangleAlert },
  failed: { label: "Failed", tone: "negative", icon: CircleX },
  lapsed: { label: "Lapsed", tone: "negative", icon: CircleX },
  declined: { label: "Declined", tone: "negative", icon: CircleX },
  "needs-reauth": { label: "Needs re-auth", tone: "negative", icon: TriangleAlert },
  "over-budget": { label: "Over budget", tone: "negative", icon: TriangleAlert },
  stopped: { label: "Stopped", tone: "negative", icon: CircleX },
  "at-risk": { label: "At risk", tone: "negative", icon: TriangleAlert },
  // info
  frozen: { label: "Frozen", tone: "info", icon: Snowflake },
  processing: { label: "Processing", tone: "info", icon: LoaderCircle },
  syncing: { label: "Syncing", tone: "info", icon: RefreshCw },
  draft: { label: "Draft", tone: "info", icon: FileText },
  // an overpaid invoice (D25): the client is owed, which is information, not a loss
  credit: { label: "Credit", tone: "info", icon: WalletCards },
  // an invoice that went out and waits for payment (not done, not late): "Sent" in lists, "Unpaid" on the invoice
  awaiting: { label: "Sent", tone: "info", icon: Send },
  // neutral
  closed: { label: "Closed", tone: "neutral", icon: CircleMinus },
  inactive: { label: "Inactive", tone: "neutral", icon: CircleMinus },
  cancelled: { label: "Cancelled", tone: "neutral", icon: CircleMinus },
  archived: { label: "Archived", tone: "neutral", icon: CircleMinus },
  void: { label: "Void", tone: "neutral", icon: CircleMinus },
  ok: { label: "OK", tone: "neutral", icon: CircleCheck },
  // gold: rare distinction
  primary: { label: "Primary", tone: "gold", icon: Star },
  default: { label: "Default", tone: "gold", icon: Star },
  premium: { label: "Premium", tone: "gold", icon: Star },
  // direction and automation: sapphire, never green/red
  long: { label: "Long", tone: "primary", icon: ArrowUpRight },
  recurring: { label: "Recurring", tone: "primary", icon: Repeat },
  "auto-pay": { label: "Auto-pay", tone: "primary", icon: Zap },
  short: { label: "Short", tone: "outline", icon: ArrowDownRight },
} as const satisfies Record<string, StatusDef>

export type Status = keyof typeof statusMap

/** Chip colours per tone: soft background, `-text` foreground (all pairs measured ≥ 4.5:1 in both modes). */
export const statusToneClasses: Record<StatusTone, string> = {
  positive: "bg-positive-soft text-positive-text",
  warning: "bg-warning-soft text-warning-text",
  negative: "bg-negative-soft text-negative-text",
  info: "bg-info-soft text-info-text",
  neutral: "bg-muted text-muted-foreground",
  gold: "bg-gold-soft text-gold-foreground",
  primary: "bg-primary-soft text-primary-soft-foreground",
  outline: "bg-transparent text-foreground ring-1 ring-inset ring-border",
}

export const statusTones: readonly StatusTone[] = [
  "positive",
  "warning",
  "negative",
  "info",
  "neutral",
  "gold",
  "primary",
  "outline",
]

export function statusesByTone(tone: StatusTone): Status[] {
  return (Object.keys(statusMap) as Status[]).filter((status) => statusMap[status].tone === tone)
}
