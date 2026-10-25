"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { ArrowLeft, KeyRound, Loader2, Smartphone } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { useSettings } from "@/lib/settings"
import { ROLES, USERS } from "@/lib/data/seed/catalog"
import { AuthHeading, CONTROL, FieldError, TextField, clearPending, getPending } from "./auth-ui"

const LENGTH = 6

/** Six single-digit boxes: auto-advance, backspace to the previous box, arrows to move, paste fills all. */
function CodeInput({ value, onChange, onComplete, invalid, describedBy }: { value: string[]; onChange: (v: string[]) => void; onComplete: (code: string) => void; invalid?: boolean; describedBy?: string }) {
  const refs = useRef<Array<HTMLInputElement | null>>([])
  const focus = (i: number) => refs.current[Math.max(0, Math.min(LENGTH - 1, i))]?.focus()
  const fill = (start: number, digits: string) => {
    const next = value.slice()
    let i = start
    for (const d of digits) {
      if (i >= LENGTH) break
      next[i++] = d
    }
    onChange(next)
    focus(i)
    if (next.every((d) => d)) onComplete(next.join(""))
  }
  return (
    <div className="flex justify-between gap-2" role="group" aria-label="Six-digit verification code" aria-describedby={describedBy}>
      {Array.from({ length: LENGTH }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el
          }}
          value={value[i]}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={LENGTH}
          aria-label={`Digit ${i + 1} of ${LENGTH}`}
          aria-invalid={invalid || undefined}
          autoFocus={i === 0}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "")
            if (!digits) {
              const next = value.slice()
              next[i] = ""
              onChange(next)
              return
            }
            // One digit typed, or a one-time code autofilled into this box.
            fill(i, digits.length > 1 && value[i] && digits.startsWith(value[i]) ? digits.slice(1) : digits)
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !value[i] && i > 0) {
              e.preventDefault()
              const next = value.slice()
              next[i - 1] = ""
              onChange(next)
              focus(i - 1)
            } else if (e.key === "ArrowLeft") {
              e.preventDefault()
              focus(document.dir === "rtl" ? i + 1 : i - 1)
            } else if (e.key === "ArrowRight") {
              e.preventDefault()
              focus(document.dir === "rtl" ? i - 1 : i + 1)
            }
          }}
          onPaste={(e) => {
            const digits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, LENGTH)
            if (!digits) return
            e.preventDefault()
            fill(digits.length === LENGTH ? 0 : i, digits)
          }}
          className={cn(
            "num h-14 w-full min-w-0 rounded-[12px] border border-input bg-surface text-center text-[22px] font-semibold shadow-xs outline-none transition-[border-color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:h-14",
            value[i] && "border-border-strong",
            invalid && "border-critical-line",
          )}
        />
      ))}
    </div>
  )
}

export function TwoFactorForm() {
  const router = useRouter()
  const [digits, setDigits] = useState<string[]>(() => Array(LENGTH).fill(""))
  const [mode, setMode] = useState<"app" | "recovery">("app")
  const [recovery, setRecovery] = useState("")
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [trust, setTrust] = useState(false)
  const [email, setEmail] = useState("")
  useEffect(() => setEmail(getPending()?.email ?? ""), [])

  const finish = async () => {
    setBusy(true)
    await new Promise((r) => setTimeout(r, 650))
    const p = getPending() ?? { userId: "USR-01", role: "admin" as const, email: "" }
    const name = USERS.find((u) => u[0] === p.userId)?.[1] ?? "Jordan Avery"
    useSettings.getState().signInAs(p.userId, p.role)
    clearPending()
    toast.success(`Signed in as ${name}`, { description: trust ? "This device is trusted for 30 days." : `${ROLES[p.role].label}: ${ROLES[p.role].description}` })
    router.push("/live-map")
  }

  const verify = (code = digits.join("")) => {
    if (code.length < LENGTH || !/^\d{6}$/.test(code)) {
      setError("Enter all six digits from your authenticator app.")
      return
    }
    setError(undefined)
    finish()
  }

  const verifyRecovery = (e: React.FormEvent) => {
    e.preventDefault()
    const v = recovery.replace(/\s/g, "").toUpperCase()
    if (!/^[A-Z0-9]{4}-?[A-Z0-9]{4}$/.test(v)) {
      setError("Recovery codes look like 4F7K-2QXD.")
      document.getElementById("tf-recovery")?.focus()
      return
    }
    setError(undefined)
    finish()
  }

  return (
    <div>
      <AuthHeading
        overline="Two-step verification"
        title={mode === "app" ? "Enter your code" : "Use a recovery code"}
        description={
          mode === "app" ? (
            <>Open your authenticator app and enter the six-digit code for Wayline{email ? <> (<span className="num">{email}</span>)</> : null}.</>
          ) : (
            "Each recovery code works once. You saved them when you turned on two-step verification."
          )
        }
      />
      {mode === "app" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            verify()
          }}
          noValidate
          className="space-y-4"
        >
          <CodeInput value={digits} onChange={(v) => (setDigits(v), error && setError(undefined))} onComplete={(c) => verify(c)} invalid={!!error} describedBy={error ? "tf-err" : "tf-hint"} />
          {error ? (
            <FieldError id="tf-err">{error}</FieldError>
          ) : (
            <p id="tf-hint" className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
              <Smartphone className="size-3.5" /> Demo: any six digits work.
            </p>
          )}
          <div className="flex items-center gap-2.5">
            <Checkbox id="tf-trust" checked={trust} onCheckedChange={(v) => setTrust(v === true)} />
            <Label htmlFor="tf-trust" className="text-[13px] font-normal">
              Trust this device for 30 days
            </Label>
          </div>
          <Button type="submit" className={cn(CONTROL, "w-full")} disabled={busy}>
            {busy && <Loader2 className="animate-spin" />} Verify and sign in
          </Button>
        </form>
      ) : (
        <form onSubmit={verifyRecovery} noValidate className="space-y-4">
          <TextField id="tf-recovery" label="Recovery code" value={recovery} onChange={(e) => setRecovery(e.target.value)} placeholder="XXXX-XXXX" autoComplete="off" autoCapitalize="characters" spellCheck={false} className="[&_input]:num" error={error} autoFocus />
          <Button type="submit" className={cn(CONTROL, "w-full")} disabled={busy}>
            {busy && <Loader2 className="animate-spin" />} Verify and sign in
          </Button>
        </form>
      )}
      <div className="mt-2 grid gap-1">
        <Button
          variant="ghost"
          className={cn(CONTROL, "w-full")}
          onClick={() => {
            setError(undefined)
            setMode(mode === "app" ? "recovery" : "app")
          }}
        >
          {mode === "app" ? (
            <>
              <KeyRound /> Use a recovery code
            </>
          ) : (
            <>
              <Smartphone /> Use your authenticator app
            </>
          )}
        </Button>
        <Button variant="ghost" asChild className={cn(CONTROL, "w-full text-muted-foreground")}>
          <Link href="/login">
            <ArrowLeft className="rtl:-scale-x-100" /> Sign in as someone else
          </Link>
        </Button>
      </div>
    </div>
  )
}
