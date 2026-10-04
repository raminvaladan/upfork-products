import type { LayoutFn, LayoutName } from "../types";
import { arcLayout } from "./arc";
import { gridLayout } from "./grid";
import { stackLayout } from "./stack";

export { arcLayout, arcOffset, arcPitch, arcRingSlots } from "./arc";
export { gridLayout, gridShape } from "./grid";
export { stackLayout } from "./stack";
export { copyTransform, createTransform, lerpTransform } from "./transform";

/** Every layout by name. Add your own with the same signature and morph to it the same way. */
export const layouts: Record<LayoutName, LayoutFn> = {
  arc: arcLayout,
  grid: gridLayout,
  stack: stackLayout,
};
