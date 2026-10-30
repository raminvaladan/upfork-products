import type { Metadata } from "next"

import { BondsOverview } from "@/features/investments/bonds-overview"

export const metadata: Metadata = { title: "Bonds & T-Bills" }

export default function BondsPage() {
  return <BondsOverview />
}
