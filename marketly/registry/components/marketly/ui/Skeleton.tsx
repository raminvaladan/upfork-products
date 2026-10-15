import { cn } from "@/lib/utils";

/** A static gray placeholder block (no shimmer, so loading stays calm). Shape by radius: `xs`, `chip`, `full`. */
export function Skeleton({ className, radius = "xs", style }: { className?: string; radius?: "xs" | "chip" | "full"; style?: React.CSSProperties }) {
  return (
    <span
      aria-hidden
      style={style}
      className={cn("block bg-skeleton", radius === "full" ? "rounded-full" : radius === "chip" ? "rounded-chip" : "rounded-badge", className)}
    />
  );
}

/** A symbol row's skeleton: circle + two bars, the same 76px tall as the row it stands in for. */
export function SkeletonRow({ quote = false }: { quote?: boolean }) {
  return (
    <div className="flex min-h-[76px] items-center gap-3 border-b border-border-divider py-3 last:border-b-0" aria-hidden>
      <Skeleton className="size-9" radius="full" />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-4 w-16" />
      </div>
      {quote && (
        <>
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-16" />
        </>
      )}
    </div>
  );
}

/** A news item's skeleton: dot + three bars. */
export function SkeletonNews() {
  return (
    <div className="flex flex-col gap-2 py-1" aria-hidden>
      <div className="flex items-center gap-2">
        <Skeleton className="size-4" radius="full" />
        <Skeleton className="h-3.5 w-3/4" />
      </div>
      <Skeleton className="h-3.5 w-11/12" />
      <Skeleton className="h-3.5 w-full" />
      <Skeleton className="h-3.5 w-3/5" />
    </div>
  );
}
