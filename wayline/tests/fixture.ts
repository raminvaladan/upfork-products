import { generateDb } from "@/lib/data/seed/generate"
import { atLocal, dayStart, DEFAULT_TZ } from "@/lib/data/time"

/** A fixed "now" (a Wednesday, 11:20 network time) so every test sees the same company. */
export const NOW = atLocal(dayStart(Date.UTC(2026, 9, 21, 16), DEFAULT_TZ), 11 * 60 + 20, DEFAULT_TZ)
export const db = generateDb(NOW)
