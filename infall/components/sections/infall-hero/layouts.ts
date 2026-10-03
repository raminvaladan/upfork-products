import type { BlackHoleSettings } from "@/components/black-hole/engine/settings";

export type HeroLayout = "wide" | "tall" | "phone";

export function layoutFor(width: number, height: number): HeroLayout {
  const aspect = width / Math.max(height, 1);
  if (aspect >= 1.25) return "wide";
  if (aspect >= 0.8) return "tall";
  return "phone";
}

/**
 * Where the camera puts the hole for each shape of screen: always above the words, never cut by them. The lens
 * shift moves the hole up without changing how it looks. On phones the field of view is set by the width, so the
 * arch keeps the same share of the screen however narrow it is.
 */
export function cameraFor(layout: HeroLayout, width: number, height: number): Partial<BlackHoleSettings> {
  if (layout === "wide") return { fov: 31, shiftX: 0, shiftY: 0.27, roll: -14 };
  if (layout === "tall") return { fov: 38, shiftX: 0, shiftY: 0.34, roll: -16, sparkleCount: 45000 };
  const aspect = width / Math.max(height, 1);
  const across = (25 * Math.PI) / 180;
  const fov = (2 * Math.atan(Math.tan(across / 2) / aspect) * 180) / Math.PI;
  return { fov: Math.min(fov, 72), shiftX: 0, shiftY: 0.4, roll: -18, sparkleCount: 30000 };
}
