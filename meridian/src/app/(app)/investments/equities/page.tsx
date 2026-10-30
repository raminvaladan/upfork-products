import type { Metadata } from "next"

import { EquitiesOverview } from "@/features/investments/equities-overview"

export const metadata: Metadata = { title: "Equities" }

export default function EquitiesPage() {
  return <EquitiesOverview />
}
