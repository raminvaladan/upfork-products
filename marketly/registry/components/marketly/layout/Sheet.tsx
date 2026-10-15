import { cn } from "@/lib/utils";

/**
 * The white "sheet" the page content sits on: rounded top corners that overlap the dark stage above it by 32px.
 * The header watches for it (`data-sheet`) and turns white the moment the sheet reaches it.
 */
export function Sheet({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div data-sheet className={cn("relative z-10 -mt-8 rounded-t-sheet-m bg-page lg:rounded-t-sheet", className)}>
      {children}
    </div>
  );
}
