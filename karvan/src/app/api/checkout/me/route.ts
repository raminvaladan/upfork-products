import { customersApi, DEMO_TRAVELER_ID } from "@/lib/api/people"
import { splitName, type CurrentCustomer } from "@/lib/site/checkout"

/**
 * The demo traveler, as a file: the checkout prefills from this without the book. `loadCurrentCustomer` asks for it only when the session is that traveler's (P5b); an account made in the browser is answered from the overlay instead, and a real backend answers this route from its session cookie. Names as a passport prints them, and a passport only as the book keeps it: masked, with its expiry.
 */
export const dynamic = "force-static"
export const revalidate = 86_400

export async function GET() {
  const detail = await customersApi.detail(DEMO_TRAVELER_ID)
  if (!detail) return new Response(null, { status: 404 })
  const { customer, travelers } = detail
  const me: CurrentCustomer = {
    id: customer.id,
    ...splitName(customer.name.en),
    email: customer.email,
    phone: customer.phone,
    country: customer.countryCode,
    saved: travelers.map((row) => ({ id: row.id, name: row.name.en, kind: row.kind, gender: row.gender, dateOfBirth: row.dateOfBirth, nationality: row.nationality, passportExpiry: row.passport.expiry, masked: row.passport.masked, dietary: row.dietary, accessibility: row.accessibilityFlag })),
  }
  return Response.json(me)
}
