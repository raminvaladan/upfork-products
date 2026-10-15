import { sections } from "@/lib/marketly/data/copy";
import { cn } from "@/lib/utils";

/** The empty state every list shares: a quiet centered line. */
export function Empty({ className, children = sections.empty }: { className?: string; children?: React.ReactNode }) {
  return (
    <p className={cn("flex min-h-[76px] items-center justify-center text-legal text-fg-muted", className)}>{children}</p>
  );
}
