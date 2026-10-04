import { lerp } from "../math";
import type { CardTransform } from "../types";

export function createTransform(): CardTransform {
  return { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1], bend: 0, opacity: 1 };
}

export function copyTransform(from: CardTransform, out: CardTransform = createTransform()): CardTransform {
  for (let k = 0; k < 3; k++) {
    out.position[k] = from.position[k]!;
    out.rotation[k] = from.rotation[k]!;
    out.scale[k] = from.scale[k]!;
  }
  out.bend = from.bend;
  out.opacity = from.opacity;
  return out;
}

/**
 * The transform a fraction `t` of the way from `a` to `b`. Layouts are pure, so morphing from one to another is this
 * lerp between their results for the same card, evaluated every frame against the live carousel position.
 */
export function lerpTransform(a: CardTransform, b: CardTransform, t: number, out: CardTransform = createTransform()): CardTransform {
  for (let k = 0; k < 3; k++) {
    out.position[k] = lerp(a.position[k]!, b.position[k]!, t);
    out.rotation[k] = lerp(a.rotation[k]!, b.rotation[k]!, t);
    out.scale[k] = lerp(a.scale[k]!, b.scale[k]!, t);
  }
  out.bend = lerp(a.bend, b.bend, t);
  out.opacity = lerp(a.opacity, b.opacity, t);
  return out;
}
