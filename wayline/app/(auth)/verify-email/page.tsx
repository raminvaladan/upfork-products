import type { Metadata } from "next"
import { Suspense } from "react"
import { VerifyEmail } from "@/features/auth/recovery"

export const metadata: Metadata = { title: "Verify your email" }

export default function Page() {
  return (
    <Suspense fallback={null}>
      <VerifyEmail />
    </Suspense>
  )
}
