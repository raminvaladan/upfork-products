import { notFound } from "next/navigation"
import type { ReactNode } from "react"

import { toursApi } from "@/lib/api/catalog"

/** Here and not in the page: behind `loading.tsx` a late `notFound()` would come back as a 200 (UpFork L-PTR0). */
export default async function TourLayout({ params, children }: { params: Promise<{ slug: string }>; children: ReactNode }) {
  const { slug } = await params
  if (!(await toursApi.bySlug(slug))) notFound()
  return children
}
