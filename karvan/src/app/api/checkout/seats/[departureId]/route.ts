import { departuresApi } from "@/lib/api/catalog"
import { demoToday } from "@/lib/clock"

/**
 * One date's seats, read now, for when a hold runs out. A route rather than `router.refresh()`: refreshing a page whose address has moved by `pushState` remounts it, and that would throw away a card typed in memory (docs/LESSONS.md, P5a.6).
 */
export const dynamic = "force-dynamic"

export async function GET(_request: Request, { params }: RouteContext<"/api/checkout/seats/[departureId]">) {
  const { departureId } = await params
  const departure = await departuresApi.byId(departureId)
  if (!departure) return new Response(null, { status: 404 })
  const closed = departure.cancelled || departure.startDate <= demoToday()
  return Response.json({ seats: closed ? 0 : Math.max(0, departure.seatsLeft) })
}
