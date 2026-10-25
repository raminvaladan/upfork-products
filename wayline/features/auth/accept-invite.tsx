"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { ArrowRight, Loader2, MailX } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useData, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { DAY } from "@/lib/data/time"
import { invitedAt } from "@/features/settings/team-view"
import { useSettings } from "@/lib/settings"
import { ROLES } from "@/lib/data/seed/catalog"
import { WAREHOUSE_BY_CODE } from "@/lib/data/network"
import { acceptInvite, userForInvite } from "@/lib/api-network"
import { cn } from "@/lib/utils"
import { AuthHeading, CONTROL, Initials, PasswordField, StrengthMeter, TextField, passwordStrength } from "./auth-ui"

/** The page an invite email links to: confirm your name, choose a password, and land in the workspace. */
export function AcceptInvite({ token }: { token: string }) {
  const router = useRouter()
  const boot = useData((s) => s.boot)
  useEffect(() => boot(), [boot])
  const db = useData((s) => s.db)
  const now = useNow(60_000)
  const f = useFormat()
  const company = useSettings((s) => s.companyName)
  const u = db ? userForInvite(db.users, token) : null
  const inviter = db?.activity.find((a) => a.entity.id === u?.id && a.action === "invited")?.actor
  const inviterName = (inviter && db?.users.find((x) => x.id === inviter)?.name) || "Your administrator"
  const [name, setName] = useState<string | null>(null)
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<{ name?: string; password?: string }>({})
  const [busy, setBusy] = useState(false)

  if (!db) return <div className="h-[420px] animate-pulse rounded-[var(--radius)] bg-surface-sunken" aria-label="Loading the invite" />

  const expiresAt = u ? invitedAt(db, u) + 7 * DAY : 0
  if (!u || u.status !== "invited" || expiresAt < now)
    return (
      <div>
        <span className="mb-5 flex size-12 items-center justify-center rounded-[12px] bg-surface-sunken text-muted-foreground">
          <MailX className="size-6" strokeWidth={1.75} />
        </span>
        <AuthHeading
          title={u?.status === "active" ? "This invite was already used" : u?.status === "invited" ? "This invite has expired" : "This invite no longer works"}
          description={u?.status === "active" ? "The account is set up. Sign in with the email it was sent to." : u?.status === "invited" ? "Invite links are valid for 7 days. Ask whoever invited you to resend it." : "It may have been revoked, or the link is incomplete. Ask whoever invited you to send a new one."}
        />
        <Button asChild className={cn(CONTROL, "w-full")}>
          <Link href="/login">
            Go to sign in <ArrowRight className="rtl:-scale-x-100" />
          </Link>
        </Button>
      </div>
    )

  const value = name ?? u.name
  const scope = u.warehouses === "all" ? "every warehouse" : u.warehouses.map((w) => WAREHOUSE_BY_CODE.get(w)?.name ?? w).join(", ")

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const s = passwordStrength(password)
    const next = {
      name: value.trim() ? undefined : "Enter your full name.",
      password: !password ? "Choose a password." : password.length < 12 || s.score < 3 ? "Use at least 12 characters and three of the four checks below." : undefined,
    }
    setErrors(next)
    if (next.name || next.password) {
      document.getElementById(next.name ? "inv-name" : "inv-password")?.focus()
      return
    }
    setBusy(true)
    await new Promise((r) => setTimeout(r, 600))
    useSettings.getState().signInAs(u.id, u.role)
    await acceptInvite(u, value.trim())
    router.push("/live-map")
  }

  return (
    <div>
      <AuthHeading overline={`Invite to ${company}`} title="Join your team" description={`${inviterName} invited you as ${ROLES[u.role].label} for ${scope}.`} />
      <div className="mb-6 flex items-center gap-3 rounded-[12px] border bg-surface-sunken px-3.5 py-3">
        <Initials name={value || u.email} size={34} />
        <div className="min-w-0">
          <p className="truncate text-[13.5px] font-medium">{u.email}</p>
          <p className="text-[12.5px] text-muted-foreground">{ROLES[u.role].description}</p>
        </div>
      </div>
      <form onSubmit={submit} noValidate className="space-y-4">
        <TextField id="inv-name" label="Full name" autoComplete="name" value={value} onChange={(e) => setName(e.target.value)} error={errors.name} />
        <div className="space-y-2.5">
          <PasswordField id="inv-password" label="Choose a password" autoComplete="new-password" value={password} onChange={setPassword} error={errors.password} describedBy="inv-strength" />
          <StrengthMeter id="inv-strength" password={password} />
        </div>
        <Button type="submit" className={cn(CONTROL, "w-full")} disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : null} Accept and sign in
          {!busy && <ArrowRight className="rtl:-scale-x-100" />}
        </Button>
      </form>
      <p className="mt-6 text-center text-[12.5px] text-muted-foreground">
        Not you? You can ignore this invite — it expires {f.relative(expiresAt, now)}.
      </p>
    </div>
  )
}
