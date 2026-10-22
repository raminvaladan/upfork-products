import type { DuetTint } from "./types";

/** The glass tints. Only the glass is coloured: the interface stays white (or ink) in every tint. */
export const TINTS = {
  crimson: "#d3122f",
  ocean: "#0f6fd6",
  violet: "#7a3cf0",
  graphite: "#6b6f78",
} as const;

export type TintPreset = keyof typeof TINTS | "clear";

export const TINT_NAMES: TintPreset[] = ["crimson", "ocean", "violet", "graphite", "clear"];

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/** "#abc" → "#aabbcc"; anything that isn't a hex colour → null. */
export function normalizeHex(value: string): string | null {
  const v = value.trim();
  if (!HEX.test(v)) return null;
  if (v.length === 4) return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`.toLowerCase();
  return v.toLowerCase();
}

/**
 * The colour of the glass for a tint: a preset's hex, a custom hex (normalised), or null for "clear".
 * Anything unrecognised falls back to crimson, so a typo never leaves the glass without a material.
 */
export function resolveTint(tint: DuetTint | undefined): string | null {
  if (tint === undefined) return TINTS.crimson;
  if (tint === "clear") return null;
  if (tint in TINTS) return TINTS[tint as keyof typeof TINTS];
  return normalizeHex(tint) ?? TINTS.crimson;
}

/** True for a preset name or a valid hex. */
export function isValidTint(tint: string): boolean {
  return tint === "clear" || tint in TINTS || normalizeHex(tint) !== null;
}
