import { cn } from "@/lib/utils"

/**
 * An endless strip for press and partner wordmarks (brief §13: rails reverse in RTL). The content is doubled and the
 * second copy hidden from assistive tech; the edges fade through a mask. Reduced motion stops it (utilities.css).
 */
export function Marquee({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("fade-inline overflow-hidden", className)}>
      <div className="marquee">
        <div className="flex shrink-0 items-center">{children}</div>
        <div aria-hidden="true" className="flex shrink-0 items-center">
          {children}
        </div>
      </div>
    </div>
  )
}
