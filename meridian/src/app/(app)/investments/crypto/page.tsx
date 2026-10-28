import type { Metadata } from "next"

import { PagePlaceholder } from "@/app/(app)/_components/page-placeholder"

export const metadata: Metadata = { title: "Crypto" }

// Placeholder until phase 6 builds the page (§12).
export default function CryptoPage() {
  return <PagePlaceholder href="/investments/crypto" />
}
