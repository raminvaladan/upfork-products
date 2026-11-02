/** Motion tokens (brief §5.5), the same numbers as --ease-karvan and the durations in src/styles. */
export const DURATION = { fast: 0.15, base: 0.25, slow: 0.4, cinematic: 0.7 } as const
export const EASE = [0.2, 0.8, 0.2, 1] as const
export const SPRING = { type: "spring", stiffness: 400, damping: 30 } as const
export const STAGGER = 0.05
export const RISE = 12
