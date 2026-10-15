"use client"

import * as React from "react"
import { CheckIcon, ChevronDownIcon, PencilIcon, SmilePlusIcon, XIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { PRESENCE_DOT, PRESENCE_LABEL, type Presence } from "@/lib/contacts"
import { cn } from "@/lib/utils"
import * as A from "./actions"
import { AvatarUploader } from "./avatar-uploader"
import { PersonAvatar } from "./avatars"
import { ChatScrollArea } from "./chat-scroll-area"
import { EmojiPicker } from "./emoji-picker"
import { IconButton } from "./icon-button"
import { normaliseUrl } from "./link-popover"
import { chat, useChat } from "./store"
import type { Profile } from "./types"

export const COUNTRIES = [
  "Australia",
  "Brazil",
  "Canada",
  "France",
  "Germany",
  "India",
  "Ireland",
  "Japan",
  "Mexico",
  "Netherlands",
  "Singapore",
  "South Korea",
  "Spain",
  "Sweden",
  "United Arab Emirates",
  "United Kingdom",
  "United States",
]

export const TIMEZONES = [
  "PST (UTC-8)",
  "MST (UTC-7)",
  "CST (UTC-6)",
  "EST (UTC-5)",
  "BRT (UTC-3)",
  "GMT (UTC+0)",
  "IST (UTC+1)",
  "CET (UTC+1)",
  "EET (UTC+2)",
  "GST (UTC+4)",
  "IST (UTC+5:30)",
  "SGT (UTC+8)",
  "KST (UTC+9)",
  "JST (UTC+9)",
  "AEST (UTC+10)",
]

const CLEAR_AFTER: Array<{ value: Profile["statusClearAfter"]; label: string }> = [
  { value: "30m", label: "30 minutes" },
  { value: "1h", label: "1 hour" },
  { value: "today", label: "Today" },
  { value: "never", label: "Never" },
]

const STATUSES: Presence[] = ["online", "away", "busy", "offline"]

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type Form = Pick<
  Profile,
  | "name"
  | "avatar"
  | "bio"
  | "email"
  | "phone"
  | "company"
  | "country"
  | "timezone"
  | "website"
  | "location"
  | "availability"
  | "presence"
  | "statusMessage"
  | "statusEmoji"
  | "statusClearAfter"
>

function pick(p: Profile): Form {
  return {
    name: p.name,
    avatar: p.avatar,
    bio: p.bio,
    email: p.email,
    phone: p.phone,
    company: p.company,
    country: p.country,
    timezone: p.timezone,
    website: p.website,
    location: p.location,
    availability: p.availability,
    presence: p.presence,
    statusMessage: p.statusMessage,
    statusEmoji: p.statusEmoji,
    statusClearAfter: p.statusClearAfter,
  }
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 border-b px-5 py-5 last:border-b-0">
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  )
}

function Field({ id, label, error, children, hint }: { id: string; label: string; error?: string | null; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

function InlineName({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState(value)
  const commit = () => {
    const next = draft.trim()
    if (next) onChange(next)
    else setDraft(value)
    setEditing(false)
  }
  if (editing) {
    return (
      <input
        autoFocus
        aria-label="Your name"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit()
          if (e.key === "Escape") {
            e.stopPropagation()
            setDraft(value)
            setEditing(false)
          }
        }}
        className="-ml-1 h-8 w-full min-w-0 rounded-md border border-input bg-transparent px-1 text-lg font-semibold outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      />
    )
  }
  return (
    <button
      type="button"
      onClick={() => {
        setDraft(value)
        setEditing(true)
      }}
      aria-label={`Edit name, ${value}`}
      className="group/name -ml-1 flex min-w-0 items-center gap-1.5 rounded-md px-1 text-left text-lg leading-8 font-semibold outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="truncate">{value}</span>
      <PencilIcon className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/name:opacity-100 group-focus-visible/name:opacity-100" />
    </button>
  )
}

export function ProfileSheet() {
  const open = useChat((s) => s.profileOpen)
  const me = useChat((s) => s.me)
  const [form, setForm] = React.useState<Form>(() => pick(me))
  const [urlOpen, setUrlOpen] = React.useState(false)
  const [emojiOpen, setEmojiOpen] = React.useState(false)
  const [tried, setTried] = React.useState(false)

  // Every time the sheet opens it starts from the saved profile.
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setForm(pick(me))
      setTried(false)
    }
  }

  const saved = pick(me)
  const dirty = (Object.keys(form) as Array<keyof Form>).some((k) => form[k] !== saved[k])
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }))

  const emailError = form.email.trim() && !EMAIL.test(form.email.trim()) ? "Enter a valid e-mail address." : !form.email.trim() ? "E-mail is required." : null
  const websiteError = form.website.trim() && !normaliseUrl(form.website) ? "Enter a valid web address." : null
  const avatarUrlError =
    form.avatar && !form.avatar.startsWith("data:") && !form.avatar.startsWith("/") && !normaliseUrl(form.avatar) ? "Enter a valid image URL." : null
  const invalid = !!emailError || !!websiteError || !!avatarUrlError || !form.name.trim()

  const close = () => chat.ui({ profileOpen: false })
  const save = (e?: React.FormEvent) => {
    e?.preventDefault()
    setTried(true)
    if (invalid || !dirty) return
    const website = form.website.trim() ? normaliseUrl(form.website) ?? form.website : ""
    chat.apply((d) => A.updateProfile(d, { ...form, name: form.name.trim(), email: form.email.trim(), website }))
    toast("Profile saved", { description: "Your changes are visible to your team." })
    close()
  }

  return (
    <Sheet open={open} onOpenChange={(o) => chat.ui({ profileOpen: o })}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md"
      >
        <form onSubmit={save} className="flex h-full min-h-0 flex-col" noValidate>
          <header className="flex shrink-0 items-center gap-3 border-b px-5 py-4">
            <PersonAvatar person={{ name: form.name, avatar: form.avatar }} size={48} presence={form.presence} />
            <div className="min-w-0 flex-1">
              <SheetTitle className="sr-only">My profile</SheetTitle>
              <InlineName value={form.name} onChange={(v) => set("name", v)} />
              <SheetDescription className="text-sm text-muted-foreground">{me.role}</SheetDescription>
            </div>
            <IconButton label="Close" icon={<XIcon />} onClick={close} type="button" />
          </header>

          <ChatScrollArea className="min-h-0 flex-1">
            <Section title="Profile" description="How you appear to people in chats.">
              <AvatarUploader name={form.name} value={form.avatar} onChange={(v) => set("avatar", v)} />
              <Collapsible open={urlOpen} onOpenChange={setUrlOpen}>
                <CollapsibleTrigger className="group/url inline-flex items-center gap-1 rounded-md text-xs font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
                  <ChevronDownIcon className="size-3.5 transition-transform group-data-[panel-open]/url:rotate-180 motion-reduce:transition-none" />
                  Use image URL
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-2">
                  <Field id="profile-avatar" label="Avatar URL" error={tried || form.avatar ? avatarUrlError : null}>
                    <Input
                      id="profile-avatar"
                      type="url"
                      inputMode="url"
                      placeholder="https://…/photo.jpg"
                      value={form.avatar.startsWith("data:") ? "" : form.avatar}
                      onChange={(e) => set("avatar", e.target.value)}
                      aria-invalid={!!avatarUrlError}
                    />
                  </Field>
                </CollapsibleContent>
              </Collapsible>
              <Field id="profile-about" label="About">
                <Textarea id="profile-about" rows={3} value={form.bio} onChange={(e) => set("bio", e.target.value)} className="min-h-20 resize-none" />
              </Field>
            </Section>

            <Section title="Contact">
              <Field id="profile-email" label="Email" error={tried ? emailError : form.email && emailError}>
                <Input
                  id="profile-email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                  aria-invalid={!!emailError}
                />
              </Field>
              <Field id="profile-phone" label="Phone">
                <Input id="profile-phone" type="tel" autoComplete="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
              </Field>
              <Field id="profile-website" label="Website" error={websiteError}>
                <Input
                  id="profile-website"
                  type="url"
                  inputMode="url"
                  value={form.website}
                  onChange={(e) => set("website", e.target.value)}
                  aria-invalid={!!websiteError}
                />
              </Field>
            </Section>

            <Section title="Work">
              <Field id="profile-company" label="Company">
                <Input id="profile-company" autoComplete="organization" value={form.company} onChange={(e) => set("company", e.target.value)} />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field id="profile-country" label="Country">
                  <Select value={form.country} onValueChange={(v) => set("country", String(v))}>
                    <SelectTrigger id="profile-country" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(COUNTRIES.includes(form.country) ? COUNTRIES : [form.country, ...COUNTRIES]).map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field id="profile-timezone" label="Timezone">
                  <Select value={form.timezone} onValueChange={(v) => set("timezone", String(v))}>
                    <SelectTrigger id="profile-timezone" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(TIMEZONES.includes(form.timezone) ? TIMEZONES : [form.timezone, ...TIMEZONES]).map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>
              <Field id="profile-location" label="Location">
                <Input id="profile-location" value={form.location} onChange={(e) => set("location", e.target.value)} />
              </Field>
            </Section>

            <Section title="Availability">
              <Field id="profile-availability" label="Availability">
                <Input id="profile-availability" value={form.availability} onChange={(e) => set("availability", e.target.value)} />
              </Field>
              <div className="grid gap-1.5">
                <span className="text-sm font-medium" id="profile-status-label">
                  Status
                </span>
                <div role="radiogroup" aria-labelledby="profile-status-label" className="grid grid-cols-2 gap-2">
                  {STATUSES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={form.presence === s}
                      onClick={() => set("presence", s)}
                      className={cn(
                        "flex h-10 items-center gap-2.5 rounded-lg border px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        form.presence === s ? "border-primary bg-primary/10" : "border-border hover:bg-muted/60"
                      )}
                    >
                      <span className={cn("size-2.5 rounded-full", PRESENCE_DOT[s])} />
                      {PRESENCE_LABEL[s]}
                      {form.presence === s && <CheckIcon className="ml-auto size-4" />}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="profile-status-message">Custom status</Label>
                <div className="flex gap-2">
                  <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
                    <PopoverTrigger
                      aria-label={form.statusEmoji ? `Status emoji ${form.statusEmoji}, change` : "Pick a status emoji"}
                      className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-input text-lg outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      {form.statusEmoji || <SmilePlusIcon className="size-4 text-muted-foreground" />}
                    </PopoverTrigger>
                    <PopoverContent align="start" className="w-auto overflow-hidden rounded-xl p-0">
                      <EmojiPicker
                        onPick={(e) => {
                          set("statusEmoji", e)
                          setEmojiOpen(false)
                        }}
                      />
                    </PopoverContent>
                  </Popover>
                  <Input
                    id="profile-status-message"
                    placeholder="What's your status?"
                    value={form.statusMessage}
                    onChange={(e) => set("statusMessage", e.target.value)}
                    maxLength={80}
                  />
                </div>
              </div>
              <Field id="profile-clear-after" label="Clear after">
                <Select value={form.statusClearAfter} onValueChange={(v) => set("statusClearAfter", v as Profile["statusClearAfter"])}>
                  <SelectTrigger id="profile-clear-after" className="w-full">
                    <SelectValue>{(v: string) => CLEAR_AFTER.find((c) => c.value === v)?.label ?? v}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {CLEAR_AFTER.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </Section>
          </ChatScrollArea>

          <footer className="flex shrink-0 items-center justify-end gap-2 border-t px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {dirty && <span className="mr-auto text-xs text-muted-foreground">Unsaved changes</span>}
            <Button type="button" variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={!dirty || (tried && invalid)}>
              Save changes
            </Button>
          </footer>
        </form>
      </SheetContent>
    </Sheet>
  )
}
