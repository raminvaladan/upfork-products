import type { LayoutInput, PerspectiveLayout, Placement } from "../types";
import { arc } from "./arc";
import { orbit } from "./orbit";
import { scatter } from "./scatter";

export { arc, orbit, scatter };
export { mulberry32 } from "./prng";
export { separate, overlapOf } from "./separate";

/** Places the cards with one of the three layouts. Pure: the same input always gives the same placements. */
export function placeCards(layout: PerspectiveLayout, input: LayoutInput): Placement[] {
  return layout === "scatter" ? scatter(input) : layout === "arc" ? arc(input) : orbit(input);
}
