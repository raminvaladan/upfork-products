"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { CircleCheck, Circle, Laptop, LogOut, Smartphone, Tablet } from "lucide-react"
import * as React from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { ConfirmDialog } from "@/components/kit/confirm-dialog"
import { IconChip } from "@/components/kit/icon-chip"
import { Meter } from "@/components/kit/meter"
import { SectionCard } from "@/components/kit/section-card"
import { StatusBadge } from "@/components/kit/status-badge"
import { Button } from "@/components/ui/button"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { formatDate } from "@/lib/format"
import { saveSettings, useSettings, type SessionInfo } from "@/lib/settings-store"
import { today } from "@/lib/data/clock"
import { workspaceDay } from "@/lib/data/dates"
import { cn } from "@/lib/utils"

import { SettingsRow } from "./settings-parts"

const rules = [
  { id: "length", label: "At least 12 characters", test: (value: string) => value.length >= 12 },
  { id: "case", label: "Upper- and lower-case letters", test: (value: string) => /[a-z]/.test(value) && /[A-Z]/.test(value) },
  { id: "digit", label: "A number", test: (value: string) => /\d/.test(value) },
  { id: "symbol", label: "A symbol", test: (value: string) => /[^A-Za-z0-9]/.test(value) },
] as const

const strengthWord = ["Too weak", "Weak", "Fair", "Good", "Strong"] as const

const passwordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password"),
    next: z.string().refine((value) => rules.every((rule) => rule.test(value)), "Meet every rule below"),
    confirm: z.string(),
  })
  .refine((values) => values.next === values.confirm, { path: ["confirm"], message: "The passwords don't match" })
  .refine((values) => !values.next || values.next !== values.current, { path: ["next"], message: "Choose a password you haven't used here" })

type PasswordValues = z.infer<typeof passwordSchema>

/** Security: password (strength meter, rules checklist), two-factor sign-in, app lock and active sessions. */
export function SecurityTab() {
  const settings = useSettings()
  const security = settings.security
  const [disabling, setDisabling] = React.useState(false)
  const [signOutAll, setSignOutAll] = React.useState(false)
  const form = useForm<PasswordValues>({ resolver: zodResolver(passwordSchema), defaultValues: { current: "", next: "", confirm: "" } })
  const next = useWatch({ control: form.control, name: "next" })
  const passed = rules.filter((rule) => rule.test(next)).length
  const others = security.sessions.filter((session) => !session.current)

  function endSessions(sessions: SessionInfo[]) {
    const ids = new Set(sessions.map((session) => session.id))
    const undo = saveSettings("security", { ...security, sessions: security.sessions.filter((session) => !ids.has(session.id)) })
    toast(sessions.length === 1 ? `Signed out of ${sessions[0].device}` : `Signed out of ${sessions.length} devices`, { action: { label: "Undo", onClick: undo } })
  }

  return (
    <>
      <SectionCard title="Password" description={security.passwordChangedOn ? `Last changed ${formatDate(security.passwordChangedOn, "medium")}.` : "Use a long password you don't use anywhere else."}>
        <Form {...form}>
          <form
            id="settings-password"
            noValidate
            className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] md:gap-8"
            onSubmit={form.handleSubmit(() => {
              void saveSettings("security", { ...security, passwordChangedOn: workspaceDay(today()) })
              form.reset({ current: "", next: "", confirm: "" })
              toast("Password updated", { description: "Other devices stay signed in. Sign them out below if you need to." })
            })}
          >
            <div className="flex flex-col gap-4">
              <FormField
                control={form.control}
                name="current"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Current password</FormLabel>
                    <FormControl>
                      <Input type="password" autoComplete="current-password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="next"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>New password</FormLabel>
                    <FormControl>
                      <Input type="password" autoComplete="new-password" aria-describedby="password-rules" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="confirm"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirm new password</FormLabel>
                    <FormControl>
                      <Input type="password" autoComplete="new-password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="flex flex-col gap-3 rounded-lg border bg-muted/40 p-4" data-slot="password-strength">
              <Meter
                value={passed}
                max={rules.length}
                tone={passed <= 1 ? "negative" : passed <= 2 ? "warning" : "positive"}
                label="Strength"
                valueLabel={next ? strengthWord[passed] : "—"}
                ariaLabel="Password strength"
              />
              <ul id="password-rules" className="flex flex-col gap-1.5 text-small">
                {rules.map((rule) => {
                  const ok = rule.test(next)
                  const Icon = ok ? CircleCheck : Circle
                  return (
                    <li key={rule.id} className={cn("flex items-center gap-2", ok ? "text-positive-text" : "text-muted-foreground")}>
                      <Icon aria-hidden strokeWidth={1.75} className="size-4 shrink-0" />
                      {rule.label}
                      <span className="sr-only">{ok ? " — met" : " — not met yet"}</span>
                    </li>
                  )
                })}
              </ul>
            </div>
            <Button type="submit" className="justify-self-start md:col-span-2">
              Update password
            </Button>
          </form>
        </Form>
      </SectionCard>

      <SectionCard title="Sign-in protection">
        <SettingsRow label="Two-factor authentication" description={security.twoFactor ? "Codes from an authenticator app are asked for at every new sign-in." : "Add a second step to every new sign-in."}>
          <div className="flex items-center justify-between gap-3 md:justify-end">
            {security.twoFactor ? <StatusBadge status="active" label="Enabled · authenticator app" /> : <StatusBadge status="inactive" label="Off" />}
            {security.twoFactor ? (
              <Button variant="destructive" size="sm" onClick={() => setDisabling(true)}>
                Disable
              </Button>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  const undo = saveSettings("security", { ...security, twoFactor: true })
                  toast("Two-factor authentication on", { action: { label: "Undo", onClick: undo } })
                }}
              >
                Enable
              </Button>
            )}
          </div>
        </SettingsRow>
        <SettingsRow label="PIN / biometric app lock" description="Ask for your PIN, face or fingerprint when the app opens on a phone." htmlFor="app-lock">
          <Switch
            id="app-lock"
            className="md:self-end"
            checked={security.appLock}
            onCheckedChange={(on) => {
              const undo = saveSettings("security", { ...security, appLock: on })
              toast(on ? "App lock on" : "App lock off", { action: { label: "Undo", onClick: undo } })
            }}
          />
        </SettingsRow>
      </SectionCard>

      <SectionCard
        title="Active sessions"
        description="Devices signed in to your account."
        footer={
          <Button variant="destructive" size="sm" onClick={() => setSignOutAll(true)} disabled={!others.length}>
            <LogOut strokeWidth={1.75} />
            Sign out all other devices
          </Button>
        }
        data-slot="sessions"
      >
        <ul className="flex flex-col">
          {security.sessions.map((session) => (
            <li key={session.id} className="flex items-center gap-3 border-b py-3 first:pt-0 last:border-b-0 last:pb-0">
              <IconChip icon={session.device === "Phone" ? Smartphone : session.device === "Tablet" ? Tablet : Laptop} size="lg" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex items-center gap-2">
                  <span className="truncate text-body-strong">{session.device}</span>
                  {session.current && <StatusBadge status="active" label="This device" className="h-5" />}
                </span>
                <span className="truncate text-small text-muted-foreground">
                  {session.client} · {session.place} · <span className="font-mono">{session.ip}</span> · {session.lastActive}
                </span>
              </span>
              {!session.current && (
                <Button variant="ghost" size="sm" onClick={() => endSessions([session])}>
                  Sign out
                </Button>
              )}
            </li>
          ))}
        </ul>
      </SectionCard>

      <ConfirmDialog
        open={disabling}
        onOpenChange={setDisabling}
        title="Turn off two-factor authentication?"
        description="New sign-ins will only need your password. Your workspace's policy may require it for approvers."
        confirmLabel="Turn off"
        onConfirm={() => {
          const undo = saveSettings("security", { ...security, twoFactor: false })
          setDisabling(false)
          toast("Two-factor authentication off", { action: { label: "Undo", onClick: undo } })
        }}
      />
      <ConfirmDialog
        open={signOutAll}
        onOpenChange={setSignOutAll}
        title="Sign out all other devices?"
        description={`${others.length} ${others.length === 1 ? "device needs" : "devices need"} to sign in again. This device stays signed in.`}
        confirmLabel="Sign out others"
        onConfirm={() => {
          endSessions(others)
          setSignOutAll(false)
        }}
      />
    </>
  )
}
