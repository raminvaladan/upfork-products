import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

/** A calm placeholder: an icon in a soft circle, a title, a line of help and an optional action. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  children,
  className,
}: {
  icon: LucideIcon
  title: React.ReactNode
  description?: React.ReactNode
  children?: React.ReactNode
  className?: string
}) {
  return (
    <div role="status" className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <div className="relative mb-4 flex size-14 items-center justify-center rounded-full bg-muted ring-8 ring-muted/40">
        <Icon className="size-6 text-muted-foreground" strokeWidth={1.75} />
      </div>
      <h3 className="text-sm font-semibold tracking-tight text-balance">{title}</h3>
      {description ? <p className="mt-1 max-w-[34ch] text-sm text-balance text-muted-foreground">{description}</p> : null}
      {children ? <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{children}</div> : null}
    </div>
  )
}
