import "flag-icons/css/flag-icons.min.css"

import { cn } from "@/lib/utils"

/** A country's flag from `flag-icons` (local SVG, no request). Flags are one of the marks the brief allows (BUILD-RULES); `label` is the country's name in the page's language, or omit it when the name is beside it. */
export function Flag({ code, label, className }: { code: string; label?: string; className?: string }) {
  return <span className={cn(`fi fi-${code.toLowerCase()} inline-block h-[0.75em] w-[1em] rounded-[2px] bg-cover shadow-xs`, className)} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />
}
