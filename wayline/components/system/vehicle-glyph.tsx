import type { VehicleType } from "@/lib/domain/types"
import { cn } from "@/lib/utils"

/**
 * Custom vehicle glyphs, drawn on a 24-unit grid with the same 1.75 stroke as the icon set. Seen from the side
 * in tables and lists; the map uses the top-down variants in `map/markers`.
 */
const PATHS: Record<VehicleType, React.ReactNode> = {
  truck: (
    <>
      <path d="M2.5 6.5h11v9h-11z" />
      <path d="M13.5 9.5h4.2l2.8 3.2v2.8h-7" />
      <circle cx="6.5" cy="17" r="1.8" />
      <circle cx="17" cy="17" r="1.8" />
      <path d="M15.5 9.5v3h5" />
    </>
  ),
  van: (
    <>
      <path d="M2.5 15.5v-7a2 2 0 0 1 2-2h9.5l3.2 3.3 2.3.7a1.5 1.5 0 0 1 1 1.4v3.6" />
      <path d="M2.5 15.5h18" />
      <circle cx="6.8" cy="16.8" r="1.8" />
      <circle cx="16.6" cy="16.8" r="1.8" />
      <path d="M13.5 6.5v3.5h4" />
    </>
  ),
  reefer: (
    <>
      <path d="M2.5 6.5h11v9h-11z" />
      <path d="M13.5 9.5h4.2l2.8 3.2v2.8h-7" />
      <circle cx="6.5" cy="17" r="1.8" />
      <circle cx="17" cy="17" r="1.8" />
      <path d="M8 8.6v4.8M5.9 9.8l4.2 2.4M10.1 9.8l-4.2 2.4" />
    </>
  ),
  bike: (
    <>
      <circle cx="5.5" cy="16" r="3" />
      <circle cx="18.5" cy="16" r="3" />
      <path d="M5.5 16l3.4-6h5.6l4 6" />
      <path d="M8.9 10l-1.2-2.5H6" />
      <path d="M12 16l2.5-6" />
      <path d="M14.5 6.5h4v3.5h-4z" />
    </>
  ),
}

export const VEHICLE_TYPE_LABEL: Record<VehicleType, string> = { truck: "Box truck", van: "Cargo van", reefer: "Reefer truck", bike: "Cargo bike" }

export function VehicleGlyph({ type, className, title }: { type: VehicleType; className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-4 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {PATHS[type]}
    </svg>
  )
}

/** A rounded tile with the glyph, tinted by status family. */
export function VehicleTile({ type, className }: { type: VehicleType; className?: string }) {
  return (
    <span className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-[10px] border bg-surface-sunken text-foreground", className)}>
      <VehicleGlyph type={type} className="size-[18px]" />
    </span>
  )
}
