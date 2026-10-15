/**
 * Materials for the room, drawn as SVG patterns from the theme tokens (never fixed colours), so the plan
 * reads as a warm architectural drawing in light and dark: honey wood planks, porcelain tiles, light stone
 * pavers on the terrace, a soft carpet in the private room, and a dotted drafting sheet outside.
 */
import type { CSSProperties } from "react";
import type { Zone } from "@/mock/types";

/** Material colours, mixed from tokens; put on the <svg> (or any ancestor). */
export const floorVars = {
  "--fl-sheet": "var(--background)",
  "--fl-sheet-dot": "color-mix(in oklch, var(--border) 85%, var(--muted-foreground))",
  "--fl-wood": "color-mix(in oklch, var(--primary) 11%, var(--card))",
  "--fl-wood-line": "color-mix(in oklch, var(--primary) 24%, var(--card))",
  "--fl-porcelain": "var(--card)",
  "--fl-porcelain-line": "color-mix(in oklch, var(--border) 80%, var(--card))",
  "--fl-stone": "color-mix(in oklch, var(--muted) 88%, var(--muted-foreground))",
  "--fl-stone-line": "color-mix(in oklch, var(--muted) 62%, var(--muted-foreground))",
  "--fl-carpet": "color-mix(in oklch, var(--plum) 7%, var(--card))",
  "--fl-carpet-dot": "color-mix(in oklch, var(--plum) 16%, var(--card))",
  "--fl-wall": "color-mix(in oklch, var(--foreground) 64%, var(--background))",
  "--fl-threshold": "color-mix(in oklch, var(--muted) 70%, var(--card))",
  "--fl-glass": "color-mix(in oklch, var(--info) 40%, var(--card))",
  "--fl-counter": "color-mix(in oklch, var(--primary) 30%, var(--card))",
  "--fl-counter-edge": "color-mix(in oklch, var(--warning-ink) 55%, var(--card))",
  "--fl-steel": "color-mix(in oklch, var(--muted-foreground) 16%, var(--card))",
  "--fl-steel-edge": "color-mix(in oklch, var(--muted-foreground) 45%, var(--card))",
  "--fl-leaf": "color-mix(in oklch, var(--success) 58%, var(--card))",
  "--fl-leaf-light": "color-mix(in oklch, var(--success) 34%, var(--card))",
  "--fl-pot": "color-mix(in oklch, var(--muted-foreground) 22%, var(--card))",
  "--fl-column": "color-mix(in oklch, var(--foreground) 16%, var(--card))",
} as CSSProperties;

export const floorFill = (floor: Zone["floor"], prefix: string) => `url(#${prefix}-${floor})`;

/** Pattern definitions. `prefix` keeps ids unique when several maps share a page. */
export function FloorDefs({ prefix }: { prefix: string }) {
  return (
    <defs>
      <pattern id={`${prefix}-sheet`} width="24" height="24" patternUnits="userSpaceOnUse">
        <rect width="24" height="24" fill="var(--fl-sheet)" />
        <circle cx="12" cy="12" r="1" fill="var(--fl-sheet-dot)" />
      </pattern>
      <pattern id={`${prefix}-wood`} width="132" height="28" patternUnits="userSpaceOnUse">
        <rect width="132" height="28" fill="var(--fl-wood)" />
        <path d="M0 13.5H132M0 27.5H132M0 0V14M66 14V28M100 0V14M30 14V28" stroke="var(--fl-wood-line)" strokeWidth="1" fill="none" />
      </pattern>
      <pattern id={`${prefix}-porcelain`} width="48" height="48" patternUnits="userSpaceOnUse">
        <rect width="48" height="48" fill="var(--fl-porcelain)" />
        <path d="M0 0.5H48M0.5 0V48" stroke="var(--fl-porcelain-line)" strokeWidth="1" fill="none" />
      </pattern>
      <pattern id={`${prefix}-stone`} width="120" height="80" patternUnits="userSpaceOnUse">
        <rect width="120" height="80" fill="var(--fl-stone)" />
        <path d="M0 0.5H120M0 40.5H120M0.5 0V40M70.5 0V40M34.5 40V80M96.5 40V80" stroke="var(--fl-stone-line)" strokeWidth="1.2" fill="none" />
      </pattern>
      <pattern id={`${prefix}-carpet`} width="12" height="12" patternUnits="userSpaceOnUse">
        <rect width="12" height="12" fill="var(--fl-carpet)" />
        <circle cx="3" cy="3" r="1" fill="var(--fl-carpet-dot)" />
        <circle cx="9" cy="9" r="1" fill="var(--fl-carpet-dot)" />
      </pattern>
    </defs>
  );
}
