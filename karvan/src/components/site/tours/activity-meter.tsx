import { cn } from "@/lib/utils"

/** The activity level as five rising bars (§12 row 25). A row of steps reads the same in both directions, so it doesn't mirror. No text: the words are the caller's. */
export function ActivityMeter({ level, className, large }: { level: number; className?: string; large?: boolean }) {
  return (
    <span
      aria-hidden="true"
      dir="ltr"
      data-activity={level}
      className={cn("inline-flex items-end gap-[2px]", large ? "h-5" : "h-3.5", className)}
    >
      {[1, 2, 3, 4, 5].map((step) => (
        <span
          key={step}
          className={cn(
            "w-[3px] rounded-[1px]",
            large && "w-1",
            step <= level ? "bg-primary-text" : "bg-muted-foreground/25",
          )}
          style={{ height: `${28 + step * 14.4}%` }}
        />
      ))}
    </span>
  )
}
