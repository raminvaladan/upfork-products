import type { Metadata } from "next"

import { NetWorthOverview } from "@/features/net-worth/net-worth-overview"

export const metadata: Metadata = { title: "Net worth" }

export default function NetWorthPage() {
  return <NetWorthOverview />
}
