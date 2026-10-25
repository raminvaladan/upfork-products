"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { ArrowRight, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { AltLink, AuthHeading, CONTROL, FieldError, PasswordField, StrengthMeter, TextField, isEmail, passwordStrength } from "./auth-ui"

type Errors = Partial<Record<"name" | "email" | "company" | "password" | "terms", string>>

export function RegisterForm() {
  const router = useRouter()
  const [form, setForm] = useState({ name: "", email: "", company: "", password: "" })
  const [terms, setTerms] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }))

  const validate = (): Errors => {
    const s = passwordStrength(form.password)
    return {
      name: form.name.trim() ? undefined : "Enter your full name.",
      email: !form.email.trim() ? "Enter your work email." : !isEmail(form.email) ? "That doesn't look like an email address." : undefined,
      company: form.company.trim() ? undefined : "Enter your company's name.",
      password: !form.password ? "Choose a password." : form.password.length < 12 || s.score < 3 ? "Use at least 12 characters and three of the four checks below." : undefined,
      terms: terms ? undefined : "Accept the terms to create the workspace.",
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const next = validate()
    setErrors(next)
    const first = (Object.keys(next) as Array<keyof Errors>).find((k) => next[k])
    if (first) {
      document.getElementById(`reg-${first}`)?.focus()
      return
    }
    setBusy(true)
    await new Promise((r) => setTimeout(r, 700))
    try {
      sessionStorage.setItem("wayline:auth:signup", JSON.stringify({ name: form.name.trim(), email: form.email.trim(), company: form.company.trim() }))
    } catch {}
    router.push(`/verify-email?email=${encodeURIComponent(form.email.trim())}`)
  }

  return (
    <div>
      <AuthHeading title="Create your workspace" description="Set up Wayline for your network. It takes about two minutes." />
      <form onSubmit={submit} noValidate className="space-y-4">
        <TextField id="reg-name" label="Full name" autoComplete="name" value={form.name} onChange={(e) => set("name")(e.target.value)} error={errors.name} />
        <TextField id="reg-email" label="Work email" type="email" inputMode="email" autoComplete="email" placeholder="you@company.com" value={form.email} onChange={(e) => set("email")(e.target.value)} error={errors.email} />
        <TextField id="reg-company" label="Company" autoComplete="organization" value={form.company} onChange={(e) => set("company")(e.target.value)} error={errors.company} />
        <div className="space-y-2.5">
          <PasswordField id="reg-password" label="Password" autoComplete="new-password" value={form.password} onChange={set("password")} error={errors.password} describedBy="reg-strength" />
          <StrengthMeter id="reg-strength" password={form.password} />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-start gap-2.5">
            <Checkbox id="reg-terms" checked={terms} onCheckedChange={(v) => setTerms(v === true)} aria-invalid={!!errors.terms || undefined} aria-describedby={errors.terms ? "reg-terms-err" : undefined} className="mt-0.5" />
            <Label htmlFor="reg-terms" className="block text-[13px] leading-5 font-normal text-muted-foreground">
              I agree to the terms of service and acknowledge the privacy notice for this workspace.
            </Label>
          </div>
          {errors.terms && <FieldError id="reg-terms-err">{errors.terms}</FieldError>}
        </div>
        <Button type="submit" className={cn(CONTROL, "w-full")} disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : null} Create account
          {!busy && <ArrowRight className="rtl:-scale-x-100" />}
        </Button>
      </form>
      <AltLink prompt="Already have an account?" href="/login" label="Sign in" />
    </div>
  )
}
