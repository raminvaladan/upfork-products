"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { ArrowLeft, ArrowRight, Building2, KeyRound, Loader2, MailCheck, Wand2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { useSettings } from "@/lib/settings"
import { ROLES } from "@/lib/data/seed/catalog"
import type { RoleId } from "@/lib/domain/types"
import { AltLink, AuthHeading, CONTROL, DEMO_IDENTITIES, Divider, Initials, PasswordField, SentNotice, TextField, isEmail, setPending, useCooldown } from "./auth-ui"

type Mode = "password" | "magic-sent" | "sso"

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function LoginForm() {
  const router = useRouter()
  const [mode, setMode] = useState<Mode>("password")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [remember, setRemember] = useState(true)
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [busy, setBusy] = useState<null | "password" | "magic" | "sso" | RoleId>(null)
  const [domain, setDomain] = useState("")
  const [domainError, setDomainError] = useState<string>()
  const resend = useCooldown(30)

  const enter = (userId: string, role: RoleId, name: string) => {
    useSettings.getState().signInAs(userId, role)
    toast.success(`Signed in as ${name}`, { description: `${ROLES[role].label}: ${ROLES[role].description}` })
    router.push("/live-map")
  }

  const demo = async (d: (typeof DEMO_IDENTITIES)[number]) => {
    setBusy(d.role)
    await wait(350)
    enter(d.userId, d.role, d.name)
  }

  const checkEmail = () => {
    const e = !email.trim() ? "Enter your work email." : !isEmail(email) ? "That doesn't look like an email address." : undefined
    return e
  }

  const signIn = async (ev: React.FormEvent) => {
    ev.preventDefault()
    const next = { email: checkEmail(), password: password ? undefined : "Enter your password." }
    setErrors(next)
    if (next.email || next.password) {
      document.getElementById(next.email ? "login-email" : "login-password")?.focus()
      return
    }
    setBusy("password")
    await wait(650)
    // Demo: every password works and continues as the workspace admin, whose account has two-step verification on.
    setPending({ userId: "USR-01", role: "admin", email: email.trim() })
    router.push("/two-factor")
  }

  const magic = async () => {
    const e = checkEmail()
    setErrors({ email: e })
    if (e) {
      document.getElementById("login-email")?.focus()
      return
    }
    setBusy("magic")
    await wait(600)
    setBusy(null)
    resend.start()
    setMode("magic-sent")
  }

  const sso = async (ev: React.FormEvent) => {
    ev.preventDefault()
    const v = domain.trim()
    if (!v || !(isEmail(v) || /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(v))) {
      setDomainError("Enter your work email or your company's domain, like wayline.example.")
      document.getElementById("sso-domain")?.focus()
      return
    }
    setDomainError(undefined)
    setBusy("sso")
    toast.message("Redirecting to your identity provider", { description: "Demo: single sign-on completes straight away." })
    await wait(900)
    enter("USR-01", "admin", DEMO_IDENTITIES[0].name)
  }

  if (mode === "magic-sent")
    return (
      <div>
        <AuthHeading overline="Magic link" title="Check your inbox" />
        <SentNotice icon={MailCheck} title="We sent you a sign-in link">
          It went to <span className="num font-medium text-foreground">{email.trim()}</span> and works once, for the next 15 minutes. Open it on this device to land straight in Wayline.
        </SentNotice>
        <div className="mt-5 grid gap-2">
          <Button className={cn(CONTROL, "w-full")} onClick={() => enter("USR-01", "admin", DEMO_IDENTITIES[0].name)}>
            <Wand2 /> Open the link (demo)
          </Button>
          <Button variant="outline" className={cn(CONTROL, "w-full")} disabled={resend.left > 0} onClick={() => (resend.start(), toast.success("Link sent again", { description: email.trim() }))}>
            {resend.left > 0 ? (
              <>
                Resend in <span className="num">{resend.label}</span>
              </>
            ) : (
              "Resend the link"
            )}
          </Button>
          <Button variant="ghost" className={cn(CONTROL, "w-full")} onClick={() => setMode("password")}>
            <KeyRound /> Use a password instead
          </Button>
        </div>
      </div>
    )

  if (mode === "sso")
    return (
      <div>
        <AuthHeading overline="Single sign-on" title="Sign in with your company" description="We'll send you to the identity provider your company set up for Wayline." />
        <form onSubmit={sso} noValidate className="space-y-4">
          <TextField
            id="sso-domain"
            label="Work email or company domain"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            placeholder="you@company.com"
            autoComplete="email"
            autoFocus
            error={domainError}
            hint="Ask your workspace admin if you're not sure."
          />
          <Button type="submit" className={cn(CONTROL, "w-full")} disabled={busy === "sso"}>
            {busy === "sso" ? <Loader2 className="animate-spin" /> : <Building2 />} Continue with SSO
          </Button>
        </form>
        <Button variant="ghost" className={cn(CONTROL, "mt-2 w-full")} onClick={() => setMode("password")}>
          <ArrowLeft className="rtl:-scale-x-100" /> Back to sign in
        </Button>
      </div>
    )

  return (
    <div>
      <AuthHeading title="Sign in to Wayline" description="Run the network from dock to doorstep." />

      <section aria-labelledby="demo-title" className="mb-6 rounded-[var(--radius)] border bg-surface p-3.5 shadow-card">
        <p id="demo-title" className="micro mb-2.5 text-faint-foreground">
          Explore the demo — no account needed
        </p>
        <div className="grid grid-cols-3 gap-2">
          {DEMO_IDENTITIES.map((d) => (
            <button
              key={d.role}
              type="button"
              onClick={() => demo(d)}
              disabled={busy !== null}
              aria-label={`Sign in as ${d.name}, ${d.label}`}
              className="group flex min-h-11 flex-col items-center gap-1.5 rounded-[10px] border bg-background px-2 py-2.5 text-center transition-colors hover:border-signal-ink hover:bg-accent disabled:opacity-60"
            >
              {busy === d.role ? <Loader2 className="size-7 animate-spin text-muted-foreground" /> : <Initials name={d.name} size={28} />}
              <span className="text-[13px] leading-tight font-semibold">{d.label}</span>
              <span className="w-full truncate text-[11.5px] leading-tight text-muted-foreground">{d.name}</span>
            </button>
          ))}
        </div>
      </section>

      <form onSubmit={signIn} noValidate className="space-y-4">
        <TextField
          id="login-email"
          label="Work email"
          type="email"
          inputMode="email"
          autoComplete="username"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => email && setErrors((x) => ({ ...x, email: checkEmail() }))}
          error={errors.email}
        />
        <PasswordField
          id="login-password"
          label="Password"
          value={password}
          onChange={setPassword}
          error={errors.password}
          trailing={
            <Link href="/forgot-password" className="text-[12.5px] font-medium text-signal-ink underline-offset-4 hover:underline">
              Forgot password?
            </Link>
          }
        />
        <div className="flex items-center gap-2.5">
          <Checkbox id="login-remember" checked={remember} onCheckedChange={(v) => setRemember(v === true)} />
          <Label htmlFor="login-remember" className="text-[13px] font-normal">
            Keep me signed in on this device
          </Label>
        </div>
        <Button type="submit" className={cn(CONTROL, "w-full")} disabled={busy !== null}>
          {busy === "password" ? <Loader2 className="animate-spin" /> : null} Sign in
          {busy !== "password" && <ArrowRight className="rtl:-scale-x-100" />}
        </Button>
      </form>

      <Divider>or</Divider>

      <div className="grid gap-2">
        <Button variant="outline" className={cn(CONTROL, "w-full")} onClick={magic} disabled={busy !== null}>
          {busy === "magic" ? <Loader2 className="animate-spin" /> : <Wand2 />} Email me a magic link
        </Button>
        <Button variant="outline" className={cn(CONTROL, "w-full")} onClick={() => setMode("sso")} disabled={busy !== null}>
          <Building2 /> Continue with SSO
        </Button>
      </div>

      <AltLink prompt="New to Wayline?" href="/register" label="Create an account" />
    </div>
  )
}
