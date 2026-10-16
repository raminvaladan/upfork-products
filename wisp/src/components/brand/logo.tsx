import { BRAND } from "@/config/brand"
import { cn } from "@/lib/utils"

/** The mark: a soft spark in the aurora gradient (a sheen sweeps across it on hover, in the sidebar). */
export function LogoMark({ className, mono }: { className?: string; mono?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-7 shrink-0", className)}>
      <defs>
        <linearGradient id="wisp-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--aurora-1)" />
          <stop offset=".5" stopColor="var(--aurora-2)" />
          <stop offset="1" stopColor="var(--aurora-3)" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={mono ? "var(--foreground)" : "url(#wisp-mark)"} />
      <path
        d="M16 6.5c.9 4.6 2.9 6.6 7.5 7.5-4.6.9-6.6 2.9-7.5 7.5-.9-4.6-2.9-6.6-7.5-7.5 4.6-.9 6.6-2.9 7.5-7.5Z"
        fill="var(--background)"
        opacity=".96"
      />
      <circle cx="23.2" cy="22.6" r="2.1" fill="var(--background)" opacity=".8" />
    </svg>
  )
}

export function Wordmark({ className }: { className?: string }) {
  return <span className={cn("text-[15px] font-semibold tracking-tight", className)}>{BRAND.name}</span>
}
