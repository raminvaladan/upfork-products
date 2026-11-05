import { notFound } from "next/navigation"
import type { ReactNode } from "react"

import { isBookingRef, isGiftRef } from "@/lib/site/checkout-success"

/**
 * A reference that can't be one answers 404 here, in the layout, before anything streams: a `notFound()` in the page, under a `loading.tsx`, comes too late and answers 200 (UpFork L-PTR0). A real reference this server doesn't hold isn't a 404: it may be in the visitor's own browser, and the page says so if it isn't.
 */
export default async function SuccessLayout({ children, params }: { children: ReactNode; params: Promise<{ ref: string }> }) {
  const { ref } = await params
  if (!isBookingRef(ref) && !isGiftRef(ref)) notFound()
  return children
}
