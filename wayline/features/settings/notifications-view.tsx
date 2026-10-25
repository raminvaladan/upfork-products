"use client"

import Link from "next/link"
import { useRef } from "react"
import { BellRing, Mail, MessageSquareText, Moon, Send } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Card } from "@/components/system/page"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { useSettings, type OrgSettings } from "@/lib/settings"
import { useNow } from "@/lib/data/store"
import { localMinutes } from "@/lib/data/time"
import { logSettingChange, sendTestNotification } from "@/lib/api-network"
import { Gated, SettingRow, Segmented, useSettingsAccess, useSettingsCrumbs } from "./shared"

type Channel = "inApp" | "email" | "sms"
const CHANNELS: Array<{ id: Channel; label: string; icon: typeof Mail }> = [
  { id: "inApp", label: "In-app", icon: BellRing },
  { id: "email", label: "Email", icon: Mail },
  { id: "sms", label: "SMS", icon: MessageSquareText },
]
const HINT: Record<string, string> = {
  "Delays and SLA risk": "A vehicle falls behind or a stop's ETA passes its window",
  "Failed deliveries": "An attempt fails and a re-attempt is booked",
  "Compliance and documents": "Insurance, inspections, licences and medical cards near expiry",
  "Temperature alerts": "A reefer reading leaves its range",
  "Stock and purchasing": "Stock-outs, low stock and short or late purchase orders",
  "Warehouse capacity": "A site passes 90% of its pallet positions",
  Approvals: "Adjustments and changes waiting for you",
  Mentions: "Someone mentions you in a note or comment",
}

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number)
  return (h || 0) * 60 + (m || 0)
}

export function inQuietHours(q: OrgSettings["quietHours"], now: number, tz: string) {
  if (!q.enabled) return false
  const m = localMinutes(now, tz)
  const a = minutes(q.from)
  const b = minutes(q.to)
  return a > b ? m >= a || m < b : m >= a && m < b
}

function TimeSetting({ field, value, disabled, onChange }: { field: string; value: string; disabled?: boolean; onChange: (v: string) => void }) {
  const before = useRef(value)
  return (
    <Input
      type="time"
      aria-label={field}
      value={value}
      disabled={disabled}
      onFocus={() => (before.current = value)}
      onChange={(e) => e.target.value && onChange(e.target.value)}
      onBlur={() => logSettingChange(field, before.current, value)}
      className="num h-9 w-28 max-sm:h-11"
    />
  )
}

export function NotificationSettings() {
  useSettingsCrumbs("notifications")
  const s = useSettings()
  const now = useNow(60_000)
  const { canWrite, reason } = useSettingsAccess()
  const names = Object.keys(s.channels)
  const quiet = inQuietHours(s.quietHours, now, s.timeZone)

  const setChannel = (name: string, ch: Channel, value: boolean) => {
    const label = CHANNELS.find((c) => c.id === ch)!.label
    logSettingChange(`${name} · ${label}`, value ? "Off" : "On", value ? "On" : "Off")
    s.set({ channels: { ...s.channels, [name]: { ...s.channels[name], [ch]: value } } })
  }
  const setColumn = (ch: Channel, value: boolean) => {
    const label = CHANNELS.find((c) => c.id === ch)!.label
    logSettingChange(`All alerts · ${label}`, value ? "Off" : "On", value ? "On" : "Off")
    s.set({ channels: Object.fromEntries(names.map((n) => [n, { ...s.channels[n], [ch]: value }])) })
  }

  const test = () => {
    const enabled = CHANNELS.filter((c) => names.some((n) => s.channels[n][c.id])).map((c) => c.label)
    const held: string[] = quiet ? enabled.filter((c) => c === "SMS") : []
    const sent = enabled.filter((c) => !held.includes(c))
    sendTestNotification(sent)
    toast.success("Test notification sent", {
      description: `It went through the notification center${sent.length ? ` to ${sent.join(", ").replace(/, ([^,]*)$/, " and $1")}` : ""}${held.length ? `. Quiet hours are on, so SMS is held until ${s.quietHours.to}` : ""}. Demo — nothing leaves this browser.`,
    })
  }

  return (
    <div className="flex flex-col gap-[var(--gutter)]">
      <Card
        title="Alerts and channels"
        description="Pick where each kind of alert reaches you. The bell in the header always shows everything."
        actions={
          <Button variant="outline" size="sm" onClick={test} className="max-sm:h-10">
            <Send /> <span className="max-sm:sr-only">Send test notification</span>
          </Button>
        }
        flush
      >
        <div className="relative overflow-x-auto border-t">
          <table className="w-full text-[13px] sm:min-w-[520px]">
            <thead>
              <tr className="bg-surface-sunken text-[12px] text-muted-foreground">
                <th scope="col" className="px-[var(--card-p)] py-2 text-start font-medium">
                  Alert
                </th>
                {CHANNELS.map((c) => {
                  const all = names.every((n) => s.channels[n][c.id])
                  return (
                    <th key={c.id} scope="col" className="w-16 px-1 py-2 text-center font-medium sm:w-28 sm:px-3">
                      <span className="inline-flex flex-col items-center gap-0.5 sm:flex-row sm:gap-1.5">
                        <c.icon className="size-3.5" /> {c.label}
                      </span>
                      <Gated allowed={canWrite} reason={reason} className="block">
                        <button type="button" disabled={!canWrite} onClick={() => setColumn(c.id, !all)} className="block w-full text-[11.5px] font-normal text-signal-ink hover:underline disabled:cursor-not-allowed disabled:text-faint-foreground">
                          {all ? "None" : "All"}
                        </button>
                      </Gated>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {names.map((n) => (
                <tr key={n} className="border-t">
                  <th scope="row" className="px-[var(--card-p)] py-3 text-start font-normal">
                    <span className="block font-medium">{n}</span>
                    <span className="block text-[12px] text-muted-foreground">{HINT[n] ?? "Alerts of this kind"}</span>
                  </th>
                  {CHANNELS.map((c) => (
                    <td key={c.id} className="px-1 py-3 text-center sm:px-3">
                      <label className="inline-flex size-11 cursor-pointer items-center justify-center sm:size-9">
                        <span className="sr-only">
                          {n} by {c.label}
                        </span>
                        <Switch checked={s.channels[n][c.id]} disabled={!canWrite} onCheckedChange={(v) => setChannel(n, c.id, v)} />
                      </label>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Quiet hours" description="Outside working hours only critical alerts send push notifications and SMS. Everything still lands in the bell.">
        <fieldset disabled={!canWrite} className="divide-y divide-dashed">
          <SettingRow label="Pause non-critical alerts" description={quiet ? "Quiet hours are on right now." : "Quiet hours aren't active right now."} htmlFor="quiet">
            <Switch
              id="quiet"
              checked={s.quietHours.enabled}
              disabled={!canWrite}
              onCheckedChange={(v) => {
                logSettingChange("Quiet hours", s.quietHours.enabled ? `${s.quietHours.from}–${s.quietHours.to}` : "Off", v ? `${s.quietHours.from}–${s.quietHours.to}` : "Off")
                s.set({ quietHours: { ...s.quietHours, enabled: v } })
              }}
            />
          </SettingRow>
          <SettingRow label="From and to" description="Network time. Overnight ranges wrap past midnight.">
            <div className={cn("flex items-center gap-2", !s.quietHours.enabled && "opacity-60")}>
              <Moon className="size-4 text-muted-foreground" />
              <TimeSetting field="Quiet hours start" value={s.quietHours.from} disabled={!canWrite || !s.quietHours.enabled} onChange={(v) => s.set({ quietHours: { ...s.quietHours, from: v } })} />
              <span className="text-muted-foreground">to</span>
              <TimeSetting field="Quiet hours end" value={s.quietHours.to} disabled={!canWrite || !s.quietHours.enabled} onChange={(v) => s.set({ quietHours: { ...s.quietHours, to: v } })} />
            </div>
          </SettingRow>
        </fieldset>
      </Card>

      <Card title="Digest" description="A summary of the day's exceptions, deliveries and stock, by email.">
        <SettingRow label="Send me a digest" description={s.digest === "off" ? "No digest emails." : s.digest === "daily" ? "Every morning at 07:00, network time." : "Mondays at 07:00, network time."}>
          <Segmented
            label="Digest"
            value={s.digest}
            disabled={!canWrite}
            onChange={(v) => {
              const label = { off: "Off", daily: "Daily", weekly: "Weekly" }
              logSettingChange("Digest", label[s.digest], label[v])
              s.set({ digest: v })
            }}
            options={[
              { value: "off", label: "Off" },
              { value: "daily", label: "Daily" },
              { value: "weekly", label: "Weekly" },
            ]}
          />
        </SettingRow>
        <p className="mt-4 text-[12.5px] text-muted-foreground">
          Alerts come from the exception rules on{" "}
          <Link href="/exceptions" className="font-medium text-signal-ink hover:underline">
            Exceptions
          </Link>
          . Mentions come from notes on orders, routes and accounts.
        </p>
      </Card>
    </div>
  )
}
