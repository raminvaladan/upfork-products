import { statusMap, statusToneClasses, type Status } from "@/lib/status"
import { cn } from "@/lib/utils"

export type StatusBadgeProps = {
  status: Status
  /** Overrides the standard label where the context needs its own word (the tone and icon stay). */
  label?: string
  className?: string
}

/** A status chip (§9.4): soft pill, 14px icon and a label — never colour-only, never icon-only. */
export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const { label: standardLabel, tone, icon: Icon } = statusMap[status]
  return (
    <span
      data-status={status}
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded-full pr-2.5 pl-2 text-caption whitespace-nowrap",
        statusToneClasses[tone],
        className,
      )}
    >
      <Icon
        aria-hidden
        strokeWidth={1.75}
        className={cn("size-3.5 shrink-0", tone === "gold" && "fill-gold text-gold")}
      />
      {label ?? standardLabel}
    </span>
  )
}
