import type { Metadata } from "next"
import { RegisterForm } from "@/features/auth/register-form"

export const metadata: Metadata = { title: "Create your workspace" }

export default function Page() {
  return <RegisterForm />
}
