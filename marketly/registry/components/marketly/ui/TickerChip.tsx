import { cn } from "@/lib/utils";

/** `US500`-style ticker chip: 12px bold uppercase on the chip background, 4px radius. */
export function TickerChip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-5 items-center rounded-badge bg-chip px-1.5 text-chip uppercase text-fg-primary tnum", className)}>
      {children}
    </span>
  );
}
