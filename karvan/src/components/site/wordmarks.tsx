import { cn } from "@/lib/utils"

/** §8.1 row 15 and §8.11. Invented names only (BUILD-RULES): no real publication or partner. Each has its own setting, as wordmarks do, in the fonts the template already ships. */
export const WORDMARKS = [
  { name: "Tessera Journal", className: "font-display text-2xl" },
  { name: "NORTHWAY MONTHLY", className: "text-sm font-semibold tracking-[0.2em]" },
  { name: "Orrin & Vale", className: "font-display text-[1.625rem] italic" },
  { name: "the longitude letter", className: "font-mono text-sm" },
  { name: "KESTREL", className: "text-xl font-bold tracking-[0.12em]" },
  { name: "Dunmore Gazette", className: "font-display text-2xl" },
  { name: "Atlas Lantern", className: "text-lg font-light tracking-wide" },
  { name: "SABLEWIND", className: "font-mono text-base font-medium tracking-[0.18em]" },
] as const

/** One name, in its setting, on a Persian page too: it's a Latin mark, so it stays Latin and reads left to right. */
export function Wordmark({ name, className }: { name: string; className?: string }) {
  const mark = WORDMARKS.find((item) => item.name === name)
  return (
    <span lang="en" dir="ltr" className={cn("inline-block whitespace-nowrap", mark?.className, className)}>
      {name}
    </span>
  )
}
