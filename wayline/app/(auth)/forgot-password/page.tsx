import type { Metadata } from "next"
import { ForgotForm } from "@/features/auth/recovery"

export const metadata: Metadata = { title: "Reset your password" }

export default function Page() {
  return <ForgotForm />
}
