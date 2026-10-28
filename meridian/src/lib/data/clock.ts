/**
 * "Now" for the whole app (§13). Every date in the demo data and every relative date ("In 3 days") is measured
 * from here. Set NEXT_PUBLIC_DEMO_TODAY=2026-10-28 to freeze it, e.g. for stable screenshots.
 */
export function today(): Date {
  const fixed = process.env.NEXT_PUBLIC_DEMO_TODAY
  if (!fixed) return new Date()
  // A bare date means midday UTC: the same calendar day in every time zone from UTC−11 to UTC+11.
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(fixed) ? `${fixed}T12:00:00Z` : fixed)
  return Number.isNaN(date.getTime()) ? new Date() : date
}
