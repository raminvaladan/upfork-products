import { notFound } from "next/navigation"
import type { ReactNode } from "react"

import { TRAVEL_STYLES } from "@/lib/schemas/vocabulary"

/** Here and not in the page: behind `loading.tsx` a late `notFound()` would come back as a 200 (UpFork L-PTR0). */
export default async function StyleLayout({ params, children }: { params: Promise<{ slug: string }>; children: ReactNode }) {
  const { slug } = await params
  if (!TRAVEL_STYLES.includes(slug as never)) notFound()
  return children
}
