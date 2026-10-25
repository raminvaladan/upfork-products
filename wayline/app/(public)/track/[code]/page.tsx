import type { Metadata } from "next"
import { TrackingView } from "@/features/tracking/tracking-view"

export const metadata: Metadata = { title: "Track your delivery", robots: { index: false } }

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  return <TrackingView code={code} />
}
