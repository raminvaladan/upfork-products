import type { Metadata } from "next"
import { TwoFactorForm } from "@/features/auth/two-factor-form"

export const metadata: Metadata = { title: "Two-step verification" }

export default function Page() {
  return <TwoFactorForm />
}
