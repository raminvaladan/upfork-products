/**
 * Delta intent (§9.3, fixes D6). The arrow shows the sign of a change; the colour shows whether it is good.
 * "Expenses −8.4%" is good news, so it is positive (teal) even though the number is negative.
 */

export type Intent = "higher-is-better" | "lower-is-better" | "neutral"
export type DeltaTone = "positive" | "negative" | "neutral"

/** The intent of every metric that shows a delta. Add new metrics here rather than deciding colour in a page. */
export const metricIntent = {
  income: "higher-is-better",
  revenue: "higher-is-better",
  profit: "higher-is-better",
  netWorth: "higher-is-better",
  assets: "higher-is-better",
  holdingsValue: "higher-is-better",
  savings: "higher-is-better",
  pnl: "higher-is-better",
  yield: "higher-is-better",
  autopayCoverage: "higher-is-better",
  expenses: "lower-is-better",
  spend: "lower-is-better",
  liabilities: "lower-is-better",
  debt: "lower-is-better",
  interestCost: "lower-is-better",
  utilisation: "lower-is-better",
  overdueCount: "lower-is-better",
  daysOverdue: "lower-is-better",
  burn: "lower-is-better",
  accounts: "neutral",
  openPositions: "neutral",
} as const satisfies Record<string, Intent>

export type Metric = keyof typeof metricIntent

export function intentOf(metric: Metric): Intent {
  return metricIntent[metric]
}

/**
 * Good, bad or neither. Pass the value as displayed (already rounded): a change that shows as "0.0%" is neutral,
 * whatever its sign before rounding.
 */
export function deltaTone(value: number, intent: Intent): DeltaTone {
  if (!Number.isFinite(value) || value === 0 || intent === "neutral") return "neutral"
  const rising = value > 0
  return rising === (intent === "higher-is-better") ? "positive" : "negative"
}
