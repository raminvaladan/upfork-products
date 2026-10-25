"use client"

import { useEffect, useState } from "react"
import { AlertTriangle, Calculator, Check, CircleCheck, CircleDashed, Copy, KeyRound, Link2, Loader2, Mail, MessagesSquare, Plus, Satellite, Send, ShoppingCart, Trash2, Unplug, Webhook, type LucideIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Card } from "@/components/system/page"
import { Field } from "@/components/system/form-page"
import { InlineAlert } from "@/components/system/states"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { DAY, HOUR, MINUTE } from "@/lib/data/time"
import { logIntegration, logSettingChange } from "@/lib/api-network"
import { Chip, Gated, Segmented, useSettingsAccess, useSettingsCrumbs } from "./shared"

type IntId = "ecommerce" | "accounting" | "telematics" | "chat" | "messaging"
type Status = "connected" | "attention" | "off"

interface FieldDef {
  key: string
  label: string
  kind: "url" | "text" | "secret" | "select"
  placeholder?: string
  options?: string[]
  hint?: string
}

interface IntegrationDef {
  id: IntId
  title: string
  icon: LucideIcon
  description: string
  syncs: string[]
  everyMin: number
  fields: FieldDef[]
}

const DEFS: IntegrationDef[] = [
  {
    id: "ecommerce",
    title: "E-commerce store",
    icon: ShoppingCart,
    description: "Pull web orders in as Wayline orders and push tracking links back to the customer.",
    syncs: ["New orders every 5 minutes", "Tracking codes and delivery status back to the store"],
    everyMin: 5,
    fields: [
      { key: "url", label: "Store address", kind: "url", placeholder: "https://shop.yourcompany.com" },
      { key: "token", label: "Admin API token", kind: "secret", placeholder: "Paste the token from your store's admin" },
      { key: "mode", label: "Import orders as", kind: "select", options: ["Pending review", "Confirmed"], hint: "Confirmed orders reserve stock straight away." },
    ],
  },
  {
    id: "accounting",
    title: "Accounting",
    icon: Calculator,
    description: "Send delivery invoices and supplier bills to your ledger; read back payment status for credit holds.",
    syncs: ["Invoices for completed orders, nightly", "Purchase orders as bills when received", "Payment status for client credit holds"],
    everyMin: 60 * 24,
    fields: [
      { key: "company", label: "Company ID", kind: "text", placeholder: "The ID your accounting system shows in settings" },
      { key: "token", label: "API token", kind: "secret", placeholder: "Paste a token with invoice access" },
    ],
  },
  {
    id: "telematics",
    title: "Telematics / GPS",
    icon: Satellite,
    description: "Live vehicle positions, odometers and engine hours from your trackers instead of the simulation.",
    syncs: ["Positions every 30 seconds", "Odometer and engine hours daily", "Harsh braking and idling events"],
    everyMin: 1,
    fields: [
      { key: "account", label: "Account ID", kind: "text", placeholder: "Your tracker account number" },
      { key: "token", label: "API key", kind: "secret", placeholder: "Paste the key from your tracker portal" },
      { key: "interval", label: "Position interval", kind: "select", options: ["30 seconds", "60 seconds", "2 minutes"] },
    ],
  },
  {
    id: "chat",
    title: "Team chat",
    icon: MessagesSquare,
    description: "Post critical exceptions and daily summaries into a channel your team already watches.",
    syncs: ["Critical exceptions as they open", "Morning operations summary at 07:00"],
    everyMin: 15,
    fields: [
      { key: "url", label: "Incoming webhook address", kind: "url", placeholder: "https://chat.yourcompany.com/hooks/…" },
      { key: "channel", label: "Channel", kind: "text", placeholder: "#ops-alerts" },
    ],
  },
  {
    id: "messaging",
    title: "Email / SMS provider",
    icon: Mail,
    description: "Send delivery notifications, ETA updates and proof-of-delivery receipts from your own sender.",
    syncs: ["ETA and delay notices to recipients", "Proof-of-delivery receipts", "Bounce and opt-out lists"],
    everyMin: 10,
    fields: [
      { key: "from", label: "Sender email", kind: "text", placeholder: "deliveries@yourcompany.com" },
      { key: "phone", label: "Sender phone number", kind: "text", placeholder: "+1 555 010 0000" },
      { key: "token", label: "API key", kind: "secret", placeholder: "Paste a sending-only key" },
    ],
  },
]

const EVENTS = ["order.created", "order.cancelled", "shipment.delivered", "shipment.failed", "exception.opened", "stock.low"]

interface IntState {
  status: Status
  connectedAt: number | null
  fields: Record<string, string>
}
interface Hook {
  id: string
  url: string
  events: string[]
  createdAt: number
}
interface ApiKey {
  id: string
  name: string
  prefix: string
  last4: string
  scope: "read" | "write"
  createdAt: number
  lastUsedAt: number | null
}
interface Store {
  items: Record<IntId, IntState>
  hooks: Hook[]
  keys: ApiKey[]
}

const KEY = "wayline:integrations:v1"
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz"
const randomString = (n: number) => {
  const a = new Uint8Array(n)
  crypto.getRandomValues(a)
  return Array.from(a, (b) => ALPHABET[b % ALPHABET.length]).join("")
}
const mask = (v: string) => `•••• ${v.slice(-4)}`

function seed(now: number): Store {
  return {
    items: {
      ecommerce: { status: "off", connectedAt: null, fields: {} },
      accounting: { status: "off", connectedAt: null, fields: {} },
      telematics: { status: "connected", connectedAt: now - 41 * DAY - 3 * HOUR, fields: { account: "ACCT-20418", token: "•••• 7Q2M", interval: "30 seconds" } },
      chat: { status: "connected", connectedAt: now - 12 * DAY - 5 * HOUR, fields: { url: "https://chat.wayline.example/hooks/ops", channel: "#ops-alerts" } },
      messaging: { status: "attention", connectedAt: now - 3 * DAY - 7 * HOUR, fields: { from: "deliveries@wayline.example", phone: "+1 (718) 555-0140", token: "•••• K8PD" } },
    },
    hooks: [{ id: "WH1", url: "https://hooks.wayline.example/orders", events: ["order.created", "shipment.delivered"], createdAt: now - 26 * DAY }],
    keys: [{ id: "K1", name: "Client portal", prefix: "wl_demo_", last4: "r7Pq", scope: "write", createdAt: now - 63 * DAY, lastUsedAt: now - 3 * MINUTE }],
  }
}

function useStore(now: number) {
  const [store, setStore] = useState<Store>(() => {
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) return JSON.parse(raw) as Store
    } catch {}
    return seed(now)
  })
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(store))
    } catch {
      // Storage blocked: changes live for this visit only.
    }
  }, [store])
  return [store, setStore] as const
}

export function IntegrationsSettings() {
  useSettingsCrumbs("integrations")
  const now = useNow(60_000)
  const [store, setStore] = useStore(now)
  const [connecting, setConnecting] = useState<IntegrationDef | null>(null)
  const connected = DEFS.filter((d) => store.items[d.id]?.status === "connected").length

  const save = (id: IntId, next: IntState) => setStore((s) => ({ ...s, items: { ...s.items, [id]: next } }))
  return (
    <div className="flex flex-col gap-[var(--gutter)]">
      <InlineAlert tone="info" title={`Demo connections · ${connected} of ${DEFS.length} connected`}>
        These cards show how integrations plug in. Nothing connects to a real service and credentials never leave this browser. Template buyers wire each card to their own providers in <span className="num">lib/api</span>.
      </InlineAlert>
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {DEFS.map((d) => (
          <IntegrationCard
            key={d.id}
            def={d}
            state={store.items[d.id] ?? { status: "off", connectedAt: null, fields: {} }}
            now={now}
            onConnect={() => setConnecting(d)}
            onDisconnect={() => {
              save(d.id, { status: "off", connectedAt: null, fields: {} })
              logIntegration(d.title, false)
            }}
          />
        ))}
      </div>
      <div className="grid gap-[var(--gutter)] xl:grid-cols-2">
        <WebhooksCard hooks={store.hooks} now={now} onChange={(hooks) => setStore((s) => ({ ...s, hooks }))} />
        <ApiKeysCard keys={store.keys} now={now} onChange={(keys) => setStore((s) => ({ ...s, keys }))} />
      </div>
      <ConnectDialog
        def={connecting}
        initial={connecting ? store.items[connecting.id]?.fields ?? {} : {}}
        onClose={() => setConnecting(null)}
        onSave={(fields) => {
          if (!connecting) return
          save(connecting.id, { status: "connected", connectedAt: now, fields })
          logIntegration(connecting.title, true)
          setConnecting(null)
        }}
      />
    </div>
  )
}

const STATUS_CHIP: Record<Status, { family: "success" | "warning" | "neutral"; icon: LucideIcon; label: string; hint: string }> = {
  connected: { family: "success", icon: CircleCheck, label: "Connected", hint: "Syncing on schedule" },
  attention: { family: "warning", icon: AlertTriangle, label: "Needs attention", hint: "The connection stopped syncing; reconnect it" },
  off: { family: "neutral", icon: CircleDashed, label: "Not connected", hint: "Not set up" },
}

function IntegrationCard({ def: d, state, now, onConnect, onDisconnect }: { def: IntegrationDef; state: IntState; now: number; onConnect: () => void; onDisconnect: () => void }) {
  const f = useFormat()
  const { canWrite, reason } = useSettingsAccess()
  const chip = STATUS_CHIP[state.status]
  const every = d.everyMin * MINUTE
  const lastSync = state.connectedAt ? (state.status === "attention" ? state.connectedAt : state.connectedAt + Math.floor((now - state.connectedAt) / every) * every) : null
  return (
    <article className={cn("flex flex-col gap-4 rounded-[var(--radius)] border bg-surface p-[var(--card-p)] shadow-card", state.status === "attention" && "border-warning-line/40")}>
      <header className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] border bg-surface-sunken text-muted-foreground">
          <d.icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[15px] font-semibold">{d.title}</h3>
            <span className="micro rounded-full border border-dashed px-1.5 py-px text-faint-foreground">Demo</span>
          </div>
          <p className="mt-0.5 text-[13px] text-muted-foreground">{d.description}</p>
        </div>
      </header>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12.5px] text-muted-foreground">
        <Chip family={chip.family} icon={chip.icon} label={chip.label} hint={chip.hint} />
        {lastSync && (
          <span>
            {state.status === "attention" ? "Last good sync" : "Synced"} <span className="num text-foreground">{f.relative(lastSync, now)}</span>
          </span>
        )}
      </div>
      {state.status === "attention" && <p className="rounded-[10px] bg-warning-bg px-3 py-2 text-[12.5px] text-warning-fg">The provider rejected the saved key. Reconnect with a new one to resume sending.</p>}
      <ul className="space-y-1 text-[12.5px] text-muted-foreground">
        {d.syncs.map((s) => (
          <li key={s} className="flex gap-2">
            <Check className="mt-0.5 size-3.5 shrink-0 text-signal-ink" /> {s}
          </li>
        ))}
      </ul>
      {state.status !== "off" && Object.keys(state.fields).length > 0 && (
        <dl className="space-y-1 rounded-[10px] bg-surface-sunken px-3 py-2 text-[12px]">
          {d.fields
            .filter((x) => state.fields[x.key])
            .map((x) => (
              <div key={x.key} className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{x.label}</dt>
                <dd className="num truncate">{state.fields[x.key]}</dd>
              </div>
            ))}
        </dl>
      )}
      <div className="mt-auto flex flex-wrap gap-2 border-t pt-3">
        {state.status === "off" ? (
          <Gated allowed={canWrite} reason={reason}>
            <Button size="sm" className="max-sm:h-10" disabled={!canWrite} onClick={onConnect}>
              <Link2 /> Connect
            </Button>
          </Gated>
        ) : (
          <>
            <Gated allowed={canWrite} reason={reason}>
              <Button size="sm" variant={state.status === "attention" ? "default" : "outline"} className="max-sm:h-10" disabled={!canWrite} onClick={onConnect}>
                <Link2 /> {state.status === "attention" ? "Reconnect" : "Edit connection"}
              </Button>
            </Gated>
            <AlertDialog>
              <Gated allowed={canWrite} reason={reason}>
                <AlertDialogTrigger asChild>
                  <Button size="sm" variant="ghost" className="text-critical-fg max-sm:h-10" disabled={!canWrite}>
                    <Unplug /> Disconnect
                  </Button>
                </AlertDialogTrigger>
              </Gated>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Disconnect {d.title.toLowerCase()}?</AlertDialogTitle>
                  <AlertDialogDescription>Syncing stops and the saved credentials are removed from this browser. Records already imported stay in Wayline.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep connected</AlertDialogCancel>
                  <AlertDialogAction variant="destructive" onClick={onDisconnect}>
                    Disconnect
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        )}
      </div>
    </article>
  )
}

function ConnectDialog({ def: d, initial, onClose, onSave }: { def: IntegrationDef | null; initial: Record<string, string>; onClose: () => void; onSave: (fields: Record<string, string>) => void }) {
  const [values, setValues] = useState<Record<string, string>>({})
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!d) return
    // Secrets are never shown again: start them empty; keep the other saved values.
    setValues(Object.fromEntries(d.fields.map((x) => [x.key, x.kind === "secret" ? "" : initial[x.key] ?? (x.kind === "select" ? x.options![0] : "")])))
    setTouched(false)
    setBusy(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d])
  if (!d) return <Dialog open={false} />
  const errors: Record<string, string | undefined> = {}
  for (const x of d.fields) {
    const v = (values[x.key] ?? "").trim()
    if (!v) errors[x.key] = x.kind === "secret" ? "Paste the key — it's stored masked." : `Enter the ${x.label.toLowerCase()}.`
    else if (x.kind === "url" && !/^https:\/\/[^\s.]+\.[^\s]+$/.test(v)) errors[x.key] = "Use a full https:// address."
  }
  const ok = Object.values(errors).every((e) => !e)
  return (
    <Dialog open={!!d} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <d.icon className="size-4 text-muted-foreground" /> Connect {d.title.toLowerCase()}
          </DialogTitle>
          <DialogDescription>Demo connection — values stay in this browser and secrets are stored masked. Nothing is sent anywhere.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            setTouched(true)
            if (!ok) return
            setBusy(true)
            setTimeout(() => {
              onSave(Object.fromEntries(d.fields.map((x) => [x.key, x.kind === "secret" ? mask(values[x.key].trim()) : values[x.key].trim()])))
              setBusy(false)
            }, 600)
          }}
        >
          {d.fields.map((x) => (
            <Field key={x.key} id={`int-${x.key}`} label={x.label} required={x.kind !== "select"} description={x.hint} error={touched ? errors[x.key] : undefined}>
              {x.kind === "select" ? (
                <Select value={values[x.key]} onValueChange={(v) => setValues((s) => ({ ...s, [x.key]: v }))}>
                  <SelectTrigger id={`int-${x.key}`} className="w-full max-sm:h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {x.options!.map((o) => (
                      <SelectItem key={o} value={o}>
                        {o}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  id={`int-${x.key}`}
                  type={x.kind === "secret" ? "password" : x.kind === "url" ? "url" : "text"}
                  autoComplete="off"
                  spellCheck={false}
                  value={values[x.key] ?? ""}
                  placeholder={x.placeholder}
                  onChange={(e) => setValues((s) => ({ ...s, [x.key]: e.target.value }))}
                  className={cn("max-sm:h-11", x.kind !== "text" && "num")}
                />
              )}
            </Field>
          ))}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} className="max-sm:h-11">
              Cancel
            </Button>
            <Button type="submit" disabled={busy} className="max-sm:h-11">
              {busy ? <Loader2 className="animate-spin" /> : <Link2 />} {busy ? "Testing connection…" : "Connect"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function WebhooksCard({ hooks, now, onChange }: { hooks: Hook[]; now: number; onChange: (h: Hook[]) => void }) {
  const f = useFormat()
  const { canWrite, reason } = useSettingsAccess()
  const [adding, setAdding] = useState(false)
  const [url, setUrl] = useState("")
  const [events, setEvents] = useState<string[]>(["order.created"])
  const [touched, setTouched] = useState(false)
  const urlError = !/^https:\/\/[^\s.]+\.[^\s]+$/.test(url.trim()) ? "Use a full https:// address." : hooks.some((h) => h.url === url.trim()) ? "This endpoint is already listed." : !events.length ? "Pick at least one event." : undefined
  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <Webhook className="size-4 text-muted-foreground" /> Webhooks <span className="micro rounded-full border border-dashed px-1.5 py-px font-normal text-faint-foreground">Demo</span>
        </span>
      }
      description="We POST a signed JSON payload to your endpoint when these events happen."
      actions={
        !adding && (
          <Gated allowed={canWrite} reason={reason}>
            <Button size="sm" variant="outline" className="max-sm:h-10" disabled={!canWrite} onClick={() => (setAdding(true), setTouched(false), setUrl(""), setEvents(["order.created"]))}>
              <Plus /> Add endpoint
            </Button>
          </Gated>
        )
      }
    >
      {adding && (
        <form
          noValidate
          className="mb-4 space-y-3 rounded-[12px] border p-3"
          onSubmit={(e) => {
            e.preventDefault()
            setTouched(true)
            if (urlError) return
            onChange([...hooks, { id: `WH${Date.now().toString(36)}`, url: url.trim(), events, createdAt: now }])
            logSettingChange("Webhook endpoints", String(hooks.length), String(hooks.length + 1))
            toast.success("Endpoint added", { description: "Signing secret created. Use “Send test” to check your receiver (demo)." })
            setAdding(false)
          }}
        >
          <Field id="hook-url" label="Endpoint address" required error={touched ? urlError : undefined}>
            <Input id="hook-url" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://api.yourcompany.com/wayline/events" className="num max-sm:h-11" />
          </Field>
          <fieldset>
            <legend className="mb-1.5 text-[13px] font-medium">Events</legend>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {EVENTS.map((ev) => (
                <label key={ev} className="flex min-h-10 items-center gap-2 rounded-[8px] px-2 text-[12.5px] hover:bg-accent sm:min-h-8">
                  <Checkbox checked={events.includes(ev)} onCheckedChange={(v) => setEvents((l) => (v ? [...l, ev] : l.filter((x) => x !== ev)))} />
                  <span className="num">{ev}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Add endpoint
            </Button>
          </div>
        </form>
      )}
      {hooks.length === 0 && !adding ? (
        <p className="rounded-[12px] border border-dashed px-4 py-6 text-center text-[13px] text-muted-foreground">No endpoints yet. Add one to push order, shipment and stock events to your own systems.</p>
      ) : (
        <ul className="divide-y">
          {hooks.map((h) => (
            <li key={h.id} className="space-y-2 py-3 first:pt-0 last:pb-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="num truncate text-[13px] font-medium">{h.url}</p>
                  <p className="text-[12px] text-muted-foreground">
                    Added {f.relative(h.createdAt, now)} · secret <span className="num">whsec_demo_••••{h.id.slice(-4)}</span>
                  </p>
                </div>
                <Chip family="success" icon={CircleCheck} label="Active" />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {h.events.map((ev) => (
                  <span key={ev} className="num rounded-full bg-surface-sunken px-2 py-0.5 text-[11.5px]">
                    {ev}
                  </span>
                ))}
                <span className="ms-auto flex gap-1">
                  <Button variant="ghost" size="xs" onClick={() => toast.success("Test event sent", { description: `${h.events[0]} posted to ${h.url} — 200 OK in 142 ms (demo).` })}>
                    <Send /> Send test
                  </Button>
                  <Gated allowed={canWrite} reason={reason}>
                    <Button
                      variant="ghost"
                      size="xs"
                      className="text-critical-fg"
                      disabled={!canWrite}
                      aria-label={`Remove ${h.url}`}
                      onClick={() => {
                        onChange(hooks.filter((x) => x.id !== h.id))
                        logSettingChange("Webhook endpoints", String(hooks.length), String(hooks.length - 1))
                        toast.success("Endpoint removed", { action: { label: "Undo", onClick: () => onChange(hooks) } })
                      }}
                    >
                      <Trash2 /> Remove
                    </Button>
                  </Gated>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function ApiKeysCard({ keys, now, onChange }: { keys: ApiKey[]; now: number; onChange: (k: ApiKey[]) => void }) {
  const f = useFormat()
  const { canWrite, reason } = useSettingsAccess()
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState("")
  const [scope, setScope] = useState<"read" | "write">("read")
  const [shown, setShown] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const close = () => {
    setCreating(false)
    setShown(null)
    setName("")
    setScope("read")
    setCopied(false)
  }
  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <KeyRound className="size-4 text-muted-foreground" /> API keys <span className="micro rounded-full border border-dashed px-1.5 py-px font-normal text-faint-foreground">Demo</span>
        </span>
      }
      description="For your own scripts and portals. Keys are shown once, then only their last four characters."
      actions={
        <Gated allowed={canWrite} reason={reason}>
          <Button size="sm" variant="outline" className="max-sm:h-10" disabled={!canWrite} onClick={() => setCreating(true)}>
            <Plus /> Create key
          </Button>
        </Gated>
      }
    >
      {keys.length === 0 ? (
        <p className="rounded-[12px] border border-dashed px-4 py-6 text-center text-[13px] text-muted-foreground">No keys yet. Create one to read orders and shipments from your own tools.</p>
      ) : (
        <ul className="divide-y">
          {keys.map((k) => (
            <li key={k.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium">{k.name}</p>
                <p className="text-[12px] text-muted-foreground">
                  <span className="num">
                    {k.prefix}••••{k.last4}
                  </span>{" "}
                  · {k.scope === "write" ? "Read and write" : "Read only"} · created {f.relative(k.createdAt, now)} · {k.lastUsedAt ? <>used {f.relative(k.lastUsedAt, now)}</> : "never used"}
                </p>
              </div>
              <AlertDialog>
                <Gated allowed={canWrite} reason={reason}>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="xs" className="text-critical-fg" disabled={!canWrite}>
                      <Trash2 /> Revoke
                    </Button>
                  </AlertDialogTrigger>
                </Gated>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Revoke “{k.name}”?</AlertDialogTitle>
                    <AlertDialogDescription>Anything using this key stops working immediately. This can&apos;t be undone — create a new key instead.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep key</AlertDialogCancel>
                    <AlertDialogAction
                      variant="destructive"
                      onClick={() => {
                        onChange(keys.filter((x) => x.id !== k.id))
                        logSettingChange("API keys", String(keys.length), String(keys.length - 1))
                        toast.success(`“${k.name}” revoked`)
                      }}
                    >
                      Revoke key
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={creating} onOpenChange={(o) => !o && close()}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>{shown ? "Copy your new key" : "Create an API key"}</DialogTitle>
            <DialogDescription>{shown ? "This is the only time the full key is shown. Store it in your password manager or secrets vault." : "Demo key — it isn't valid against any API."}</DialogDescription>
          </DialogHeader>
          {shown ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded-[10px] border bg-surface-sunken p-2.5">
                <code className="num min-w-0 flex-1 truncate text-[12.5px]">{shown}</code>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard?.writeText(shown)
                    setCopied(true)
                    setTimeout(() => setCopied(false), 1200)
                  }}
                >
                  {copied ? <Check className="text-success-fg" /> : <Copy />} {copied ? "Copied" : "Copy"}
                </Button>
              </div>
              <DialogFooter>
                <Button onClick={close}>Done</Button>
              </DialogFooter>
            </div>
          ) : (
            <form
              className="space-y-4"
              noValidate
              onSubmit={(e) => {
                e.preventDefault()
                if (!name.trim()) return
                const secret = `wl_demo_${randomString(32)}`
                onChange([...keys, { id: `K${Date.now().toString(36)}`, name: name.trim(), prefix: "wl_demo_", last4: secret.slice(-4), scope, createdAt: now, lastUsedAt: null }])
                logSettingChange("API keys", String(keys.length), String(keys.length + 1))
                setShown(secret)
              }}
            >
              <Field id="key-name" label="Name" required description="Where it's used, so you know what breaks if you revoke it.">
                <Input id="key-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Warehouse scanner sync" className="max-sm:h-11" />
              </Field>
              <div className="space-y-1.5">
                <p className="text-[13px] font-medium">Access</p>
                <Segmented label="Access" value={scope} onChange={setScope} options={[{ value: "read", label: "Read only" }, { value: "write", label: "Read and write" }]} className="w-full" />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={close}>
                  Cancel
                </Button>
                <Button type="submit" disabled={!name.trim()}>
                  <KeyRound /> Create key
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  )
}
