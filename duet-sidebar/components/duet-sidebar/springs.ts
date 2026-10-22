/**
 * Every spring in Duet, in one place (stiffness / damping, mass 1). The README says why each one is what it is.
 */

/** The active tile sliding between items, on both slabs: firm, no overshoot to speak of. */
export const TILE = { type: "spring", stiffness: 480, damping: 40 } as const;
/** The indicator's leading edge: quick and firm. */
export const LEADING = { type: "spring", stiffness: 620, damping: 44 } as const;
/** The indicator's trailing edge: softer, so the pill stretches on the way and then catches up. */
export const TRAILING = { type: "spring", stiffness: 380, damping: 36 } as const;
/** The unfurl: the clip opens from the corner nearest the mark while the slab slides the last 18 px. */
export const UNFURL = { type: "spring", stiffness: 260, damping: 30 } as const;
/** The fold: firmer than the unfurl, so closing feels decisive. */
export const FOLD = { type: "spring", stiffness: 340, damping: 36 } as const;
/** Rows, the wordmark and the stagger: a whisper of settle. */
export const ROW = { type: "spring", stiffness: 420, damping: 34 } as const;
/** Pages inside the panel (menu ⇄ Settings, Help). */
export const PUSH = { type: "spring", stiffness: 420, damping: 36 } as const;
/** The hover ghost gliding between rows. */
export const GHOST = { type: "spring", stiffness: 380, damping: 36 } as const;
/** Tooltips and popovers springing in. */
export const POP = { type: "spring", stiffness: 420, damping: 30 } as const;
/** The phone sheet snapping to a stop. */
export const SHEET = { type: "spring", stiffness: 380, damping: 38 } as const;

/** A page sliding in from (and out to) 24 px: `d` = 1 pushes forward, -1 goes back; `sign` mirrors for the right edge. */
export function pageVariants(sign: number, reduced: boolean) {
  return {
    enter: (d: number) => (reduced ? { opacity: 0 } : { opacity: 0, x: 24 * d * sign }),
    center: { opacity: 1, x: 0 },
    exit: (d: number) => (reduced ? { opacity: 0 } : { opacity: 0, x: -24 * d * sign }),
  };
}
