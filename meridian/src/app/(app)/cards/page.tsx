import type { Metadata } from "next"

import { CardsOverview } from "@/features/cards/cards-overview"

export const metadata: Metadata = { title: "Cards" }

export default function CardsPage() {
  return <CardsOverview />
}
