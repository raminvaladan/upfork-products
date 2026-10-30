import type { Metadata } from "next"

import { CryptoOverview } from "@/features/investments/crypto-overview"

export const metadata: Metadata = { title: "Crypto" }

export default function CryptoPage() {
  return <CryptoOverview />
}
