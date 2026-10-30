import type { Metadata } from "next"

import { FnoOverview } from "@/features/investments/fno-overview"

export const metadata: Metadata = { title: "Futures & options" }

export default function FnoPage() {
  return <FnoOverview />
}
