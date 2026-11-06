import { demoTravelerSlice } from "@/lib/account/slice.server"

/**
 * The demo traveler's own records, as a file, the way `/api/checkout/me` is: My Karvan asks for it only when the session is that
 * traveler's (DECISIONS P6a.1). An account made in the browser has no file; its rows are all in the overlay. A real backend answers
 * this from its session cookie and never takes a customer from the address.
 */
export const dynamic = "force-static"
export const revalidate = 86_400

export async function GET() {
  return Response.json(await demoTravelerSlice())
}
