/**
 * The query words /tours reads (P4b): one list, so the mega menus, the console and the palette all link the same way.
 *   ?minDays=3&maxDays=9      length          ?minPrice=1500&maxPrice=3000   whole US dollars
 *   ?group=small_group        group type      ?style=adventure               travel style
 *   ?dest=kyoto               destination     ?region=asia                   region
 *   ?from=2026-12-01&to=2026-12-10&flex=2     dates (see trip-search.ts)
 */
export const toursHref = (params: Record<string, string | number | undefined> = {}) => {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== "") query.set(key, String(value))
  const text = query.toString()
  return text ? `/tours?${text}` : "/tours"
}
