/**
 * Every spring and curve in one place (the README says why each one feels the way it does).
 * Springs are Framer Motion transitions; stiffness/damping/mass are the physical constants.
 */
export const SPRING = {
  /** Windows popping out of the folder: soft enough to overshoot a little and land. */
  burst: { type: "spring", stiffness: 170, damping: 20, mass: 0.8 },
  /** The same on phones, where the whole thing must finish in 0.8 s. */
  burstPhone: { type: "spring", stiffness: 260, damping: 26, mass: 0.7 },
  /** The front panel's hinge and the hover tilt: quick, one small wobble, like a sprung lid. */
  hinge: { type: "spring", stiffness: 260, damping: 20 },
  /** A released window gliding to a stop: critically damped, so it never bounces back. */
  glide: { type: "spring", stiffness: 320, damping: 36 },
  /** Windows moving to a new layout (resize, Tidy). */
  settle: { type: "spring", stiffness: 210, damping: 26 },
  /** Lift and settle of a dragged window's scale and tilt. */
  lift: { type: "spring", stiffness: 520, damping: 34 },
  /** The expanded view growing out of its window and back. */
  morph: { type: "spring", stiffness: 300, damping: 32 },
  /** The count badge popping in. */
  badge: { type: "spring", stiffness: 560, damping: 15 },
} as const;

/** Fly-back into the folder: an ease-in, as if the folder were pulling the window in. */
export const FLY_BACK = { duration: 0.42, ease: [0.5, 0, 0.75, 0] as [number, number, number, number] };
/** Minimize: one smooth in-out sweep for the genie squash. */
export const GENIE = { duration: 0.52, ease: [0.55, 0.05, 0.3, 1] as [number, number, number, number] };
/** Time between two windows of one burst (phones: STAGGER_PHONE). */
export const STAGGER = 0.045;
export const STAGGER_PHONE = 0.025;
/** Reduced motion: everything is a short fade in place. */
export const FADE = { duration: 0.18, ease: "linear" } as const;
