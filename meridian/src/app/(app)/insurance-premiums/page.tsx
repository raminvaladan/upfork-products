import type { Metadata } from "next"

import { InsuranceOverview } from "@/features/insurance/insurance-overview"

export const metadata: Metadata = { title: "Insurance premiums" }

export default function InsurancePage() {
  return <InsuranceOverview />
}
