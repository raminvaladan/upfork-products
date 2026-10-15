import { cn } from "@/lib/utils";
import { formatPct, signClass } from "@/lib/marketly/format";

/** A percentage change, green when positive, red when negative, plain at zero; always a real minus sign. */
export function Change({ value, digits = 2, className }: { value: number; digits?: number; className?: string }) {
  return (
    <span className={cn("tnum", signClass(value), className)}>
      {formatPct(value, digits)}
    </span>
  );
}
