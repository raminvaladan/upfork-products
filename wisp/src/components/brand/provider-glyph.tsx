import type { ModelInfo } from "@/config/models"
import { cn } from "@/lib/utils"

/** Generic, monochrome provider glyphs (no third-party logos). */
export function ProviderGlyph({ glyph, className }: { glyph: ModelInfo["glyph"]; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={cn("size-4 shrink-0", className)} fill="none" stroke="currentColor" strokeWidth="1.4">
      {glyph === "spark" && <path d="M8 1.8v12.4M1.8 8h12.4M3.6 3.6l8.8 8.8M12.4 3.6l-8.8 8.8" strokeLinecap="round" />}
      {glyph === "hex" && <path d="M8 1.6 13.5 4.8v6.4L8 14.4 2.5 11.2V4.8Z M8 5.2l2.6 1.5v3L8 11.2 5.4 9.7v-3Z" strokeLinejoin="round" />}
      {glyph === "orbit" && (
        <>
          <circle cx="8" cy="8" r="2.4" />
          <ellipse cx="8" cy="8" rx="6.4" ry="3" transform="rotate(-30 8 8)" />
        </>
      )}
    </svg>
  )
}
