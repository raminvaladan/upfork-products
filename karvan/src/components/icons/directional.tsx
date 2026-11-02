import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, type LucideIcon, type LucideProps } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * Icons that point along the reading direction (brief §13): drawn for LTR and mirrored in RTL by the direction variable,
 * so an LTR island inside a Persian page keeps its own arrows. Play, media and brand icons never go through this.
 */
export function mirrored(Icon: LucideIcon) {
  function MirroredIcon({ className, ...props }: LucideProps) {
    return <Icon className={cn("mirror-rtl", className)} {...props} />
  }
  return MirroredIcon
}

export const ArrowNext = mirrored(ArrowRight)
export const ArrowPrev = mirrored(ArrowLeft)
export const ChevronNext = mirrored(ChevronRight)
export const ChevronPrev = mirrored(ChevronLeft)
