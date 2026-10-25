import type { VehicleType } from "@/lib/domain/types"

/** The vehicle glyphs as SVG strings, for DOM map markers (same drawings as <VehicleGlyph>). */
const PATHS: Record<VehicleType, string> = {
  truck: '<path d="M2.5 6.5h11v9h-11z"/><path d="M13.5 9.5h4.2l2.8 3.2v2.8h-7"/><circle cx="6.5" cy="17" r="1.8"/><circle cx="17" cy="17" r="1.8"/><path d="M15.5 9.5v3h5"/>',
  van: '<path d="M2.5 15.5v-7a2 2 0 0 1 2-2h9.5l3.2 3.3 2.3.7a1.5 1.5 0 0 1 1 1.4v3.6"/><path d="M2.5 15.5h18"/><circle cx="6.8" cy="16.8" r="1.8"/><circle cx="16.6" cy="16.8" r="1.8"/><path d="M13.5 6.5v3.5h4"/>',
  reefer: '<path d="M2.5 6.5h11v9h-11z"/><path d="M13.5 9.5h4.2l2.8 3.2v2.8h-7"/><circle cx="6.5" cy="17" r="1.8"/><circle cx="17" cy="17" r="1.8"/><path d="M8 8.6v4.8M5.9 9.8l4.2 2.4M10.1 9.8l-4.2 2.4"/>',
  bike: '<circle cx="5.5" cy="16" r="3"/><circle cx="18.5" cy="16" r="3"/><path d="M5.5 16l3.4-6h5.6l4 6"/><path d="M8.9 10l-1.2-2.5H6"/><path d="M12 16l2.5-6"/><path d="M14.5 6.5h4v3.5h-4z"/>',
}

export function glyphSvg(type: VehicleType) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[type]}</svg>`
}

export const warehouseSvg =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21V8.5L12 3l9 5.5V21"/><path d="M7 21v-8h10v8"/><path d="M7 17h10"/></svg>'
