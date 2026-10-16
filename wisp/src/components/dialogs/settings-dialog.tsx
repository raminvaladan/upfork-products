"use client"

import * as React from "react"
import Link from "next/link"
import { useLocale, useTranslations } from "next-intl"
import Cropper, { type Area } from "react-easy-crop"
import { CreditCardIcon, DatabaseIcon, KeyboardIcon, PaletteIcon, SparklesIcon, Trash2Icon, UploadIcon, UserRoundIcon, WandSparklesIcon } from "lucide-react"
import { toast } from "sonner"
import { STYLES } from "@/components/composer/controls"
import { AppearanceControls } from "@/components/shell/theme-customizer"
import { UserAvatar } from "@/components/shell/user-menu"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Kbd } from "@/components/ui/kbd"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { BRAND } from "@/config/brand"
import { removeChats, useWorkspace, ws } from "@/lib/chat/store"
import type { ResponseStyle } from "@/lib/chat/types"
import { formatNumber } from "@/lib/format"
import { ui, useUi, type SettingsTab } from "@/lib/ui"
import { cn } from "@/lib/utils"
import { downloadText } from "@/components/chat/code-block"

export const SHORTCUTS: { keys: string[]; label: string; note?: string }[] = [
  { keys: ["⌘", "K"], label: "search" },
  { keys: ["⌘", "⇧", "O"], label: "newChat" },
  { keys: ["⌘", "B"], label: "sidebar" },
  { keys: ["⌘", "⇧", "T"], label: "temporary" },
  { keys: ["⌘", "."], label: "mode" },
  { keys: ["⌘", "⇧", "C"], label: "copyCode" },
  { keys: ["↑"], label: "editLast", note: "emptyComposer" },
  { keys: ["Esc"], label: "stop" },
  { keys: ["⌘", "/"], label: "sheet" },
  { keys: ["Enter"], label: "send" },
  { keys: ["⇧", "Enter"], label: "newLine" },
]

export function ShortcutList() {
  const t = useTranslations("shortcuts")
  return (
    <ul className="grid gap-1">
      {SHORTCUTS.map((s) => (
        <li key={s.label} className="flex items-center justify-between gap-4 rounded-lg px-2 py-2 odd:bg-muted/40">
          <span className="text-sm">
            {t(s.label as "search")}
            {s.note && <span className="ms-1 text-xs text-muted-foreground">{t(s.note as "emptyComposer")}</span>}
          </span>
          <span className="flex shrink-0 gap-1" dir="ltr">
            {s.keys.map((k) => (
              <Kbd key={k} className="min-w-6">
                {k}
              </Kbd>
            ))}
          </span>
        </li>
      ))}
    </ul>
  )
}

async function crop(src: string, area: Area) {
  const img = new Image()
  img.src = src
  await img.decode()
  const c = document.createElement("canvas")
  c.width = 256
  c.height = 256
  c.getContext("2d")!.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, 256, 256)
  return c.toDataURL("image/webp", 0.86)
}

function ProfileTab() {
  const t = useTranslations("settings")
  const profile = useWorkspace((s) => s.settings.profile)
  const [name, setName] = React.useState(profile.name)
  const [email, setEmail] = React.useState(profile.email)
  const [avatar, setAvatar] = React.useState(profile.avatar)
  const [source, setSource] = React.useState<string | null>(null)
  const [pos, setPos] = React.useState({ x: 0, y: 0 })
  const [zoom, setZoom] = React.useState(1)
  const [area, setArea] = React.useState<Area | null>(null)
  const fileRef = React.useRef<HTMLInputElement>(null)
  const dirty = name !== profile.name || email !== profile.email || avatar !== profile.avatar
  const validEmail = /\S+@\S+\.\S+/.test(email)

  if (source)
    return (
      <div className="grid gap-4">
        <div>
          <p className="text-sm font-semibold">{t("crop")}</p>
          <p className="text-xs text-muted-foreground">{t("cropHint")}</p>
        </div>
        <div className="relative h-64 overflow-hidden rounded-xl bg-muted">
          <Cropper image={source} crop={pos} zoom={zoom} aspect={1} cropShape="round" showGrid={false} onCropChange={setPos} onZoomChange={setZoom} onCropComplete={(_, px) => setArea(px)} />
        </div>
        <Slider value={[zoom]} min={1} max={3} step={0.01} onValueChange={(v) => setZoom(v[0])} aria-label="Zoom" />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setSource(null)} className="h-9 rounded-lg border px-4 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
            {t("cancel")}
          </button>
          <button
            type="button"
            onClick={async () => {
              if (area) setAvatar(await crop(source, area))
              setSource(null)
            }}
            className="h-9 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t("usePhoto")}
          </button>
        </div>
      </div>
    )

  return (
    <form
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        if (!name.trim() || !validEmail) return
        ws.set((s) => ({ settings: { ...s.settings, profile: { name: name.trim(), email: email.trim(), avatar } } }))
        toast.success(t("saved"))
      }}
    >
      <div className="flex items-center gap-4">
        <span className="relative">
          {/* Shows the draft photo, not the saved one. */}
          <span className="block size-16 overflow-hidden rounded-full ring-1 ring-border">
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element -- a local photo or the visitor's crop
              <img src={avatar} alt="" className="size-full object-cover" />
            ) : (
              <UserAvatar size={64} />
            )}
          </span>
        </span>
        <div className="grid gap-1.5">
          <p className="text-sm font-medium">{t("photo")}</p>
          <p className="text-xs text-muted-foreground">{t("photoHint")}</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
              <UploadIcon className="size-3.5" />
              {t("upload")}
            </button>
            <button type="button" disabled={!avatar} onClick={() => setAvatar("")} className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium text-destructive outline-none hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40">
              <Trash2Icon className="size-3.5" />
              {t("remove")}
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ""
              if (!f) return
              if (f.size > 1024 * 1024) return toast.error(t("tooBig"))
              const r = new FileReader()
              r.onload = () => setSource(String(r.result))
              r.readAsDataURL(f)
            }}
          />
        </div>
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="profile-name" className="text-sm font-medium">
          {t("name")}
        </label>
        <input id="profile-name" value={name} onChange={(e) => setName(e.target.value)} className="h-10 rounded-lg border bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40" />
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="profile-email" className="text-sm font-medium">
          {t("email")}
        </label>
        <input id="profile-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!validEmail || undefined} className="h-10 rounded-lg border bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 aria-invalid:border-destructive" />
      </div>
      <DialogFooter className="gap-2">
        <button
          type="button"
          onClick={() => {
            setName(profile.name)
            setEmail(profile.email)
            setAvatar(profile.avatar)
          }}
          disabled={!dirty}
          className="h-9 rounded-lg border px-4 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
        >
          {t("cancel")}
        </button>
        <button type="submit" disabled={!dirty || !name.trim() || !validEmail} className="h-9 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-40">
          {t("save")}
        </button>
      </DialogFooter>
    </form>
  )
}

function Row({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{title}</p>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </div>
  )
}

function PersonalizationTab() {
  const t = useTranslations("settings")
  const tc = useTranslations("composer")
  const settings = useWorkspace((s) => s.settings)
  const set = (patch: Partial<typeof settings>) => ws.set((s) => ({ settings: { ...s.settings, ...patch } }))
  return (
    <div className="grid gap-3">
      <div className="grid gap-1.5">
        <label htmlFor="instructions" className="text-sm font-medium">
          {t("instructions")}
        </label>
        <p className="text-xs text-muted-foreground">{t("instructionsHint", { brand: BRAND.name })}</p>
        <textarea id="instructions" rows={4} value={settings.instructions} onChange={(e) => set({ instructions: e.target.value })} placeholder={t("instructionsPlaceholder")} className="resize-none rounded-lg border bg-background p-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40" />
      </div>
      <Row title={t("defaultStyle")}>
        <Select value={settings.defaultStyle} onValueChange={(v) => set({ defaultStyle: v as ResponseStyle })}>
          <SelectTrigger className="w-44" aria-label={t("defaultStyle")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STYLES.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {tc(s.label)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Row>
      <Row title={t("sendKey")}>
        <Select value={settings.sendKey} onValueChange={(v) => set({ sendKey: v as "enter" | "mod-enter" })}>
          <SelectTrigger className="w-44" aria-label={t("sendKey")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="enter">{t("sendEnter")}</SelectItem>
            <SelectItem value="mod-enter">{t("sendMod")}</SelectItem>
          </SelectContent>
        </Select>
      </Row>
      <Row title={t("memory")} hint={t("memoryHint", { brand: BRAND.name })}>
        <Switch checked={settings.memory} onCheckedChange={(v) => set({ memory: v })} aria-label={t("memory")} />
      </Row>
    </div>
  )
}

function DataTab() {
  const t = useTranslations("settings")
  return (
    <div className="grid gap-3">
      <Row title={t("exportAll")} hint={t("exportHint")}>
        <button
          type="button"
          onClick={() => {
            const { projects, chats, messages, canvas, settings } = ws.get()
            downloadText(`${BRAND.name.toLowerCase()}-export.json`, JSON.stringify({ exportedAt: new Date().toISOString(), projects, chats, messages, canvas, settings }, null, 2), "application/json")
            toast.success(t("exported"))
          }}
          className="h-9 rounded-lg border px-4 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
        >
          {t("exportAll")}
        </button>
      </Row>
      <Row title={t("deleteAll")} hint={t("deleteAllHint")}>
        <button
          type="button"
          onClick={() =>
            ui.confirm({
              title: t("deleteAllTitle"),
              description: t("deleteAllBody"),
              action: t("deleteAll"),
              onConfirm: () => {
                removeChats(Object.keys(ws.get().chats))
                ws.set({ projects: {} })
                toast(t("deletedAll"))
              },
            })
          }
          className="h-9 rounded-lg border border-destructive/40 px-4 text-sm font-medium text-destructive outline-none hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring"
        >
          {t("deleteAll")}
        </button>
      </Row>
    </div>
  )
}

function BillingTab() {
  const t = useTranslations("settings")
  const locale = useLocale()
  const usage = useWorkspace((s) => s.usage)
  return (
    <div className="grid gap-3">
      <Row title={t("plan")} hint={t("planFree")}>
        <Link href="/upgrade" onClick={() => ui.close()} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
          <SparklesIcon className="size-4" />
          {t("manage")}
        </Link>
      </Row>
      <Row title={t("usage")} hint={`${formatNumber(usage.used, locale)} / ${formatNumber(usage.limit, locale)}`}>
        <div className="h-2 w-40 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-aurora" style={{ width: `${Math.min(100, (usage.used / usage.limit) * 100)}%` }} />
        </div>
      </Row>
    </div>
  )
}

const TABS: { id: SettingsTab; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "profile", icon: UserRoundIcon },
  { id: "appearance", icon: PaletteIcon },
  { id: "personalization", icon: WandSparklesIcon },
  { id: "data", icon: DatabaseIcon },
  { id: "shortcuts", icon: KeyboardIcon },
  { id: "billing", icon: CreditCardIcon },
]

export function SettingsDialog({ open }: { open: boolean }) {
  const t = useTranslations("settings")
  const dialog = useUi((s) => s.dialog)
  const requested = dialog?.type === "settings" ? (dialog.tab ?? "profile") : "profile"
  const [tab, setTab] = React.useState<SettingsTab>(requested)
  const [seen, setSeen] = React.useState(requested)
  if (requested !== seen) {
    setSeen(requested)
    setTab(requested)
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && ui.close()}>
      <DialogContent className="flex h-[min(40rem,calc(100dvh-2rem))] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <DialogHeader className="border-b px-5 py-4 text-start">
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription className="sr-only">{t("title")}</DialogDescription>
        </DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
          <nav role="tablist" aria-orientation="vertical" aria-label={t("title")} className="flex shrink-0 gap-1 overflow-x-auto border-b p-2 [scrollbar-width:none] sm:w-52 sm:flex-col sm:border-e sm:border-b-0">
            {TABS.map(({ id, icon: Icon }) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("flex h-9 shrink-0 items-center gap-2.5 rounded-lg px-3 text-sm text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring", tab === id && "bg-accent font-medium text-accent-foreground")}>
                <Icon className="size-4" />
                {t(id)}
              </button>
            ))}
          </nav>
          <div role="tabpanel" aria-label={t(tab)} className="min-h-0 flex-1 overflow-y-auto p-5 [scrollbar-width:thin]">
            {tab === "profile" && <ProfileTab />}
            {tab === "appearance" && <AppearanceControls />}
            {tab === "personalization" && <PersonalizationTab />}
            {tab === "data" && <DataTab />}
            {tab === "shortcuts" && <ShortcutList />}
            {tab === "billing" && <BillingTab />}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function ShortcutsDialog({ open }: { open: boolean }) {
  const t = useTranslations("shortcuts")
  return (
    <Dialog open={open} onOpenChange={(o) => !o && ui.close()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription className="sr-only">{t("title")}</DialogDescription>
        </DialogHeader>
        <ShortcutList />
      </DialogContent>
    </Dialog>
  )
}
