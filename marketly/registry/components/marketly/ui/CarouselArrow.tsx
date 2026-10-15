import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** The 48px white disc with a chevron that floats over a carousel's edge. Hidden when there is nowhere to go. */
export function CarouselArrow({ direction, onClick, disabled, className }: { direction: "prev" | "next"; onClick: () => void; disabled?: boolean; className?: string }) {
  const Chevron = direction === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={direction === "prev" ? "Previous" : "Next"}
      aria-hidden={disabled}
      tabIndex={disabled ? -1 : 0}
      className={cn(
        "absolute top-1/2 z-10 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-elevated text-fg-primary shadow-arrow transition-[opacity,transform] duration-150 ease-soft hover:scale-105 lg:flex",
        direction === "prev" ? "-start-6" : "-end-6",
        disabled && "pointer-events-none opacity-0",
        className,
      )}
    >
      <Chevron aria-hidden className="size-4" strokeWidth={2.5} />
    </button>
  );
}
