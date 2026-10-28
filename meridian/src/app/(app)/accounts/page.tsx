import type { Metadata } from "next"

import { AccountsOverview } from "@/features/accounts/accounts-overview"

export const metadata: Metadata = { title: "Accounts" }

export default function AccountsPage() {
  return <AccountsOverview />
}
