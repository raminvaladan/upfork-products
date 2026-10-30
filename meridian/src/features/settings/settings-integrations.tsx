"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Plus, RefreshCw } from "lucide-react"
import * as React from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { EntityLogo } from "@/components/kit/entity-logo"
import { SectionCard } from "@/components/kit/section-card"
import { EmptyState, ErrorState, SkeletonLines } from "@/components/kit/states"
import { StatusBadge } from "@/components/kit/status-badge"
import { Button } from "@/components/ui/button"
import { Form, FormField } from "@/components/ui/form"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { AddAccountDialog } from "@/features/accounts/add-account-dialog"
import { useWorkspace } from "@/hooks/use-workspace"
import { dataActions } from "@/lib/data/store"
import { formatTimeAgo } from "@/lib/format"
import { useAccounts } from "@/lib/queries/accounts"
import { notificationCategories, saveSettings, useSettings, type Channel, type NotificationCategory, type WorkspaceSettings } from "@/lib/settings-store"

import { SettingsRow, UnsavedBar } from "./settings-parts"

const categoryLabel: Record<NotificationCategory, { title: string; description: string }> = {
  bills: { title: "Bills & payment reminders", description: "Due dates, autopay runs and failed payments." },
  budget: { title: "Budget & spending alerts", description: "Categories nearing or over their limit." },
  investments: { title: "Investments", description: "Price alerts, dividends and expiries." },
  invoices: { title: "Invoices", description: "Views, payments and overdue invoices." },
  security: { title: "Account & security", description: "New sign-ins, password and 2FA changes." },
}
const channels: { id: Channel; label: string }[] = [
  { id: "email", label: "Email" },
  { id: "push", label: "Push" },
  { id: "sms", label: "SMS" },
]
const times = Array.from({ length: 48 }, (_, index) => `${String(Math.floor(index / 2)).padStart(2, "0")}:${index % 2 ? "30" : "00"}`)

const notificationsSchema = z.object({
  matrix: z.record(z.enum(notificationCategories), z.object({ email: z.boolean(), push: z.boolean(), sms: z.boolean() })),
  quiet: z.object({ enabled: z.boolean(), from: z.string(), to: z.string() }).refine((value) => !value.enabled || value.from !== value.to, { path: ["to"], message: "Quiet hours need a start and an end" }),
})

/** Notifications: a category × channel matrix of switches, and quiet hours [new]. */
export function NotificationsTab() {
  const settings = useSettings()
  return <NotificationsForm key={JSON.stringify(settings.notifications)} saved={settings.notifications} />
}

function NotificationsForm({ saved }: { saved: WorkspaceSettings["notifications"] }) {
  const form = useForm<WorkspaceSettings["notifications"]>({ resolver: zodResolver(notificationsSchema), defaultValues: saved })
  const quiet = useWatch({ control: form.control, name: "quiet" })
  return (
    <Form {...form}>
      <form
        id="settings-notifications"
        noValidate
        className="flex flex-col gap-4 xl:gap-5"
        onSubmit={form.handleSubmit((next) => {
          const undo = saveSettings("notifications", next)
          toast("Notification settings saved", { action: { label: "Undo", onClick: undo } })
        })}
      >
        <SectionCard title="What reaches you" description="Turn each kind of notification on or off per channel.">
          <div className="-mx-1 overflow-x-auto px-1">
            <table className="w-full min-w-110 text-left" data-slot="notification-matrix">
              <caption className="sr-only">Notification channels by category</caption>
              <thead>
                <tr className="border-b text-caption text-muted-foreground">
                  <th scope="col" className="pb-2 font-medium">
                    Category
                  </th>
                  {channels.map((channel) => (
                    <th key={channel.id} scope="col" className="w-20 pb-2 text-center font-medium">
                      {channel.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {notificationCategories.map((category) => (
                  <tr key={category} className="border-b last:border-b-0">
                    <th scope="row" className="py-3 pr-4 text-left font-normal">
                      <span className="flex flex-col">
                        <span className="text-body-strong">{categoryLabel[category].title}</span>
                        <span className="text-small text-muted-foreground">{categoryLabel[category].description}</span>
                      </span>
                    </th>
                    {channels.map((channel) => (
                      <td key={channel.id} className="py-3 text-center">
                        <FormField
                          control={form.control}
                          name={`matrix.${category}.${channel.id}`}
                          render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} aria-label={`${categoryLabel[category].title} by ${channel.label}`} />}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
        <SectionCard title="Quiet hours" description="Push and SMS wait until the morning; e-mail still arrives.">
          <SettingsRow label="Quiet hours" description={quiet.enabled ? `From ${quiet.from} to ${quiet.to}, every day.` : "Off — notifications arrive at any time."} htmlFor="quiet-enabled">
            <FormField control={form.control} name="quiet.enabled" render={({ field }) => <Switch id="quiet-enabled" className="md:self-end" checked={field.value} onCheckedChange={field.onChange} />} />
          </SettingsRow>
          {quiet.enabled && (
            <SettingsRow label="Between" description="In your workspace time zone.">
              <div className="flex items-center gap-2">
                <FormField control={form.control} name="quiet.from" render={({ field }) => <TimeSelect value={field.value} onChange={field.onChange} label="From" />} />
                <span className="text-muted-foreground">to</span>
                <FormField control={form.control} name="quiet.to" render={({ field }) => <TimeSelect value={field.value} onChange={field.onChange} label="To" />} />
              </div>
              {form.formState.errors.quiet?.to && <p className="text-caption text-negative-text">{form.formState.errors.quiet.to.message}</p>}
            </SettingsRow>
          )}
        </SectionCard>
        <UnsavedBar visible={form.formState.isDirty} formId="settings-notifications" onDiscard={() => form.reset(saved)} />
      </form>
    </Form>
  )
}

function TimeSelect({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-64">
        {times.map((time) => (
          <SelectItem key={time} value={time}>
            {time}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Connected accounts: each institution with its status, accounts, last sync and auto-sync; Reconnect when it needs re-auth. */
export function ConnectedTab() {
  const { entityId } = useWorkspace()
  const query = useAccounts()
  const [adding, setAdding] = React.useState(false)
  const data = query.data
  return (
    <>
      <SectionCard
        title="Institutions"
        description="Banks and wallets that sync balances and transactions into this entity."
        actions={
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus strokeWidth={1.75} />
            Connect an institution
          </Button>
        }
        data-slot="institutions"
      >
        {query.error ? (
          <ErrorState onRetry={() => void query.refetch()} className="py-0" />
        ) : !data ? (
          <SkeletonLines lines={6} />
        ) : !data.institutions.length ? (
          <EmptyState title="No institutions connected" />
        ) : (
          <ul className="flex flex-col">
            {data.institutions.map((institution) => {
              const accounts = data.accounts.filter((account) => account.institutionId === institution.id)
              const reauth = institution.status === "needs-reauth"
              return (
                <li key={institution.id} className="flex flex-col gap-3 border-b py-4 first:pt-0 last:border-b-0 last:pb-0 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <EntityLogo name={institution.name} size="md" />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-body-strong">{institution.name}</span>
                        <StatusBadge status={institution.status} className="h-5" />
                      </span>
                      <span className="truncate text-small text-muted-foreground">
                        {accounts.map((account) => account.name).join(", ") || "No accounts yet"} · last synced {formatTimeAgo(institution.lastSyncedAt).toLowerCase()}
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center gap-3 sm:justify-end">
                    {reauth ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          dataActions.reconnectInstitution(entityId, institution.id)
                          toast(`${institution.name} reconnected`, { description: "Balances and transactions are syncing again." })
                        }}
                      >
                        <RefreshCw strokeWidth={1.75} />
                        Reconnect
                      </Button>
                    ) : (
                      <label className="flex items-center gap-2 text-small text-muted-foreground">
                        Auto-sync
                        <Switch
                          checked={institution.autoSync}
                          onCheckedChange={(on) => {
                            const undo = dataActions.setInstitutionAutoSync(entityId, institution.id, on)
                            toast(on ? `Auto-sync on for ${institution.name}` : `Auto-sync off for ${institution.name}`, { action: { label: "Undo", onClick: undo } })
                          }}
                        />
                      </label>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </SectionCard>
      <AddAccountDialog open={adding} onOpenChange={setAdding} />
    </>
  )
}
