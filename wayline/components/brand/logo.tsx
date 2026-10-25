import { cn } from "@/lib/utils"

/** The Wayline mark: a route with three stops folding into a W, on a signal tile. */
export function LogoMark({ className, size = 28 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={cn("shrink-0", className)} aria-hidden>
      <rect width="32" height="32" rx="9" fill="var(--signal)" />
      <path d="M6.5 10.5 11 21.5l5-8 5 8 4.5-11" fill="none" stroke="var(--on-signal)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="6.5" cy="10.5" r="2" fill="var(--on-signal)" />
      <circle cx="16" cy="13.5" r="2" fill="var(--signal)" stroke="var(--on-signal)" strokeWidth="1.6" />
      <circle cx="25.5" cy="10.5" r="2" fill="var(--on-signal)" />
    </svg>
  )
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className="text-[15px] font-semibold tracking-[-0.02em]">Wayline</span>
    </span>
  )
}
