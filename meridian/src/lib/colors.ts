/**
 * Chart colours as token references (§8.2–§8.5). Values are `var(--token)` strings, never hex, so every chart
 * follows light/dark and stays inside the validated palette. Recharts takes these directly as fill/stroke.
 */

const token = <T extends string>(name: T) => `var(--${name})` as const

// ---------------------------------------------------------------------------------------------------------------
// Categorical (identity) — fixed order, never cycled, never by rank (§8.2)

export const chartSlots = [
  token("chart-1"),
  token("chart-2"),
  token("chart-3"),
  token("chart-4"),
  token("chart-5"),
  token("chart-6"),
] as const

export const chartSlotNames = ["Sapphire", "Aqua", "Aurum", "Orchid", "Tangerine", "Plum"] as const

/** At most six coloured series; a seventh category folds into "Other". */
export const MAX_SERIES = chartSlots.length

export const chartChrome = {
  /** "Other" is always neutral. */
  other: token("chart-other"),
  grid: token("chart-grid"),
  /** Tick labels, the zero baseline and the crosshair. */
  axis: token("chart-axis"),
  /** The 2px gap between stacked segments and the ring around an active dot. */
  surface: token("card"),
} as const

/**
 * Colours for a chart's series, by position in the full list of keys. Pass every key the chart can show, before
 * filtering: a hidden series keeps its slot, so the remaining ones keep their colours (§8.2). Keys beyond the
 * sixth get the neutral "Other".
 */
export function seriesColors<K extends string>(keys: readonly K[]): Record<K, string> {
  const colors = {} as Record<K, string>
  keys.forEach((key, index) => {
    colors[key] = index < MAX_SERIES ? chartSlots[index] : chartChrome.other
  })
  return colors
}

/**
 * Part-to-whole with more than six parts (§8.1): the `keep` largest, then everything else summed as "Other".
 * Returns the items in descending order; "Other" is last and only present when something was folded.
 */
export function foldToOther<T>(
  items: readonly T[],
  options: { value: (item: T) => number; keep?: number; other: (rest: T[], total: number) => T },
): T[] {
  const { value, keep = 5, other } = options
  const sorted = [...items].sort((a, b) => value(b) - value(a))
  if (sorted.length <= keep + 1) return sorted
  const rest = sorted.slice(keep)
  return [...sorted.slice(0, keep), other(rest, rest.reduce((sum, item) => sum + value(item), 0))]
}

/** Cash-flow charts across the app: inflow vs outflow (§8.2). */
export const flowColors = { inflow: chartSlots[0], outflow: chartSlots[1] } as const

/** Budget vs actual: budget as a ghost (Other at 50% + 1px dashed outline), actual as slot 1 (§8.2). */
export const budgetColors = { budget: chartChrome.other, budgetOpacity: 0.5, actual: chartSlots[0] } as const

/** Portfolio vs benchmarks: portfolio slot 1, benchmarks slots 3 and 4 as 1.5px lines (§8.2). */
export const benchmarkColors = { portfolio: chartSlots[0], benchmarks: [chartSlots[2], chartSlots[3]] } as const

// ---------------------------------------------------------------------------------------------------------------
// Sequential & ordinal — one hue, sapphire (§8.3). The tokens flip their anchor in dark mode.

export const sequentialSteps = [
  token("seq-1"),
  token("seq-2"),
  token("seq-3"),
  token("seq-4"),
  token("seq-5"),
  token("seq-6"),
  token("seq-7"),
] as const

/** Heatmap cell colour for a share 0–1 of the busiest cell: zero is `muted`, the rest use all seven steps. */
export function heatColor(share: number): string {
  if (!(share > 0)) return token("muted")
  const step = Math.min(sequentialSteps.length, Math.max(1, Math.ceil(share * sequentialSteps.length)))
  return sequentialSteps[step - 1]
}

/** Ordinal marks use seq-2…7 only: seq-1 is too light to read as a mark. */
export const ordinalSteps = sequentialSteps.slice(1)

/**
 * Colours for `count` ordered tiers (credit ratings AAA → BB, aging buckets), best tier first and strongest.
 * Steps are spread evenly over seq-7 … seq-2. Up to six tiers.
 */
export function ordinalColors(count: number): string[] {
  const n = Math.min(Math.max(count, 1), ordinalSteps.length)
  if (n === 1) return [ordinalSteps[ordinalSteps.length - 1]]
  const last = ordinalSteps.length - 1
  return Array.from({ length: n }, (_, i) => ordinalSteps[Math.round(last - (i * last) / (n - 1))])
}

// ---------------------------------------------------------------------------------------------------------------
// Polarity & status in charts (§8.4, §8.5)

/** Diverging bars: positive above/right of zero, negative below/left, and a 1px axis-coloured zero line. */
export const polarityColors = {
  positive: token("positive"),
  negative: token("negative"),
  baseline: chartChrome.axis,
} as const

export function polarityColor(value: number): string {
  return value < 0 ? polarityColors.negative : polarityColors.positive
}

/** When a series means good/bad (on time vs overdue, over budget), it wears semantic marks, never chart slots. */
export const statusMarkColors = {
  positive: token("positive"),
  warning: token("warning"),
  negative: token("negative"),
  info: token("info"),
} as const
