"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"
import { ArrowLeft, CircleCheckBig, Loader2, MailCheck, MailOpen, ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { AuthHeading, CONTROL, PasswordField, SentNotice, StrengthMeter, TextField, isEmail, passwordStrength, useCooldown } from "./auth-ui"

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

function BackToSignIn() {
  return (
    <Button variant="ghost" asChild className={cn(CONTROL, "mt-2 w-full")}>
      <Link href="/login">
        <ArrowLeft className="rtl:-scale-x-100" /> Back to sign in
      </Link>
    </Button>
  )
}

// ── Forgot password ────────────────────────────────────────────────────────────────────────────────────────
export function ForgotForm() {
  const [email, setEmail] = useState("")
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const resend = useCooldown(30)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const err = !email.trim() ? "Enter the email you sign in with." : !isEmail(email) ? "That doesn't look like an email address." : undefined
    setError(err)
    if (err) return document.getElementById("forgot-email")?.focus()
    setBusy(true)
    await wait(650)
    setBusy(false)
    setSent(true)
    resend.start()
  }

  if (sent)
    return (
      <div>
        <AuthHeading overline="Password reset" title="Check your email" />
        <SentNotice icon={MailCheck} title="Reset link on its way">
          If <span className="num font-medium text-foreground">{email.trim()}</span> has a Wayline account, a link to choose a new password arrives in a minute. It expires in 30 minutes.
        </SentNotice>
        <div className="mt-5 grid gap-2">
          <Button asChild className={cn(CONTROL, "w-full")}>
            <Link href="/reset-password">
              <MailOpen /> Open the reset link (demo)
            </Link>
          </Button>
          <Button variant="outline" className={cn(CONTROL, "w-full")} disabled={resend.left > 0} onClick={() => (resend.start(), toast.success("Reset link sent again"))}>
            {resend.left > 0 ? (
              <>
                Resend in <span className="num">{resend.label}</span>
              </>
            ) : (
              "Resend the link"
            )}
          </Button>
        </div>
        <BackToSignIn />
      </div>
    )

  return (
    <div>
      <AuthHeading overline="Password reset" title="Forgot your password?" description="Enter the email you sign in with and we'll send you a link to choose a new one." />
      <form onSubmit={submit} noValidate className="space-y-4">
        <TextField id="forgot-email" label="Work email" type="email" inputMode="email" autoComplete="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} error={error} autoFocus />
        <Button type="submit" className={cn(CONTROL, "w-full")} disabled={busy}>
          {busy && <Loader2 className="animate-spin" />} Send reset link
        </Button>
      </form>
      <BackToSignIn />
    </div>
  )
}

// ── Reset password ─────────────────────────────────────────────────────────────────────────────────────────
export function ResetForm() {
  const router = useRouter()
  const [pw, setPw] = useState("")
  const [confirm, setConfirm] = useState("")
  const [errors, setErrors] = useState<{ pw?: string; confirm?: string }>({})
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const s = passwordStrength(pw)
    const next = {
      pw: !pw ? "Choose a new password." : pw.length < 12 || s.score < 3 ? "Use at least 12 characters and three of the four checks below." : undefined,
      confirm: !confirm ? "Type the new password again." : confirm !== pw ? "The two passwords don't match." : undefined,
    }
    setErrors(next)
    if (next.pw) return document.getElementById("reset-password")?.focus()
    if (next.confirm) return document.getElementById("reset-confirm")?.focus()
    setBusy(true)
    await wait(700)
    setBusy(false)
    setDone(true)
  }

  if (done)
    return (
      <div>
        <AuthHeading overline="Password reset" title="Password updated" />
        <SentNotice icon={CircleCheckBig} title="You're all set">
          Your new password works now. Other devices were signed out for safety.
        </SentNotice>
        <Button className={cn(CONTROL, "mt-5 w-full")} onClick={() => router.push("/login")}>
          Sign in
        </Button>
      </div>
    )

  return (
    <div>
      <AuthHeading overline="Password reset" title="Choose a new password" description="Pick something you don't use anywhere else." />
      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="space-y-2.5">
          <PasswordField id="reset-password" label="New password" autoComplete="new-password" value={pw} onChange={setPw} error={errors.pw} describedBy="reset-strength" autoFocus />
          <StrengthMeter id="reset-strength" password={pw} />
        </div>
        <PasswordField
          id="reset-confirm"
          label="Confirm new password"
          autoComplete="new-password"
          value={confirm}
          onChange={(v) => {
            setConfirm(v)
            if (errors.confirm && v === pw) setErrors((x) => ({ ...x, confirm: undefined }))
          }}
          error={errors.confirm}
        />
        <Button type="submit" className={cn(CONTROL, "w-full")} disabled={busy}>
          {busy && <Loader2 className="animate-spin" />} Update password
        </Button>
      </form>
      <BackToSignIn />
    </div>
  )
}

// ── Verify email ───────────────────────────────────────────────────────────────────────────────────────────
export function VerifyEmail() {
  const router = useRouter()
  const params = useSearchParams()
  const [email, setEmail] = useState(params.get("email") ?? "")
  const resend = useCooldown(45)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (email) return
    try {
      const raw = sessionStorage.getItem("wayline:auth:signup")
      if (raw) setEmail(JSON.parse(raw).email ?? "")
    } catch {}
  }, [email])
  // The first email went out when the account was created.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => resend.start(), [])

  return (
    <div>
      <AuthHeading overline="One more step" title="Verify your email" description="Confirming your address keeps your workspace and its notifications going to the right person." />
      <SentNotice icon={MailCheck} title="Confirmation email sent">
        {email ? (
          <>
            We sent a link to <span className="num font-medium text-foreground">{email}</span>. Open it to confirm the address — it expires in 24 hours.
          </>
        ) : (
          <>We sent a confirmation link to the address you signed up with. Open it to confirm — it expires in 24 hours.</>
        )}
      </SentNotice>
      <div className="mt-5 grid gap-2">
        <Button
          className={cn(CONTROL, "w-full")}
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            await wait(500)
            toast.success("Email verified", { description: "Let's set up your network." })
            router.push("/onboarding")
          }}
        >
          {busy ? <Loader2 className="animate-spin" /> : <ShieldCheck />} I&apos;ve verified my email
        </Button>
        <Button variant="outline" className={cn(CONTROL, "w-full")} disabled={resend.left > 0} onClick={() => (resend.start(), toast.success("Confirmation email sent again"))}>
          {resend.left > 0 ? (
            <>
              Resend in <span className="num">{resend.label}</span>
            </>
          ) : (
            "Resend the email"
          )}
        </Button>
      </div>
      <p className="mt-5 text-center text-[13px] text-muted-foreground">
        Wrong address?{" "}
        <Link href="/register" className="font-medium text-signal-ink underline-offset-4 hover:underline">
          Start again
        </Link>
      </p>
    </div>
  )
}
