"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { ImageUp, Trash2 } from "lucide-react"
import * as React from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { SectionCard } from "@/components/kit/section-card"
import { SegmentedControl } from "@/components/kit/segmented-control"
import { UserAvatar } from "@/components/shell/user-menu"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { useWorkspace } from "@/hooks/use-workspace"
import { entityById } from "@/lib/data/entities"
import { today } from "@/lib/data/clock"
import { formatDate, formatNumber } from "@/lib/format"
import { saveSettings, useSettings, type WorkspaceSettings } from "@/lib/settings-store"
import { cn } from "@/lib/utils"

import { SettingsRow, UnsavedBar } from "./settings-parts"

const languages: { value: WorkspaceSettings["general"]["language"]; label: string }[] = [
  { value: "en", label: "English" },
  { value: "de", label: "Deutsch" },
  { value: "es", label: "Español" },
  { value: "fa", label: "فارسی (right to left)" },
]

const timeZones = [
  { value: "America/Los_Angeles", label: "(UTC−08:00) Pacific Time — Los Angeles" },
  { value: "America/Denver", label: "(UTC−07:00) Mountain Time — Denver" },
  { value: "America/Chicago", label: "(UTC−06:00) Central Time — Chicago" },
  { value: "America/New_York", label: "(UTC−05:00) Eastern Time — New York" },
  { value: "Europe/London", label: "(UTC+00:00) London" },
  { value: "Europe/Berlin", label: "(UTC+01:00) Berlin, Hamburg" },
  { value: "Asia/Dubai", label: "(UTC+04:00) Dubai" },
  { value: "Asia/Singapore", label: "(UTC+08:00) Singapore" },
]

const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map((label, index) => ({ value: index + 1, label }))

const generalSchema = z.object({
  language: z.enum(["en", "de", "es", "fa"]),
  currency: z.enum(["USD", "EUR"]),
  timeZone: z.string().min(1, "Choose a time zone"),
  fiscalYearStart: z.number().int().min(1).max(12),
  dateFormat: z.enum(["medium", "day-first", "iso"]),
  numberFormat: z.enum(["en-US", "de-DE", "fr-FR"]),
})

/** A sample of each date and number format, from today's date and one figure (the preview line under each select). */
function datePreview(format: WorkspaceSettings["general"]["dateFormat"], timeZone: string) {
  return formatDate(today(), "medium", { timeZone, order: format })
}
const numberPreview = (locale: string) => formatNumber(1234567.89, { locale, decimals: 2 })

function ThemedSelect<T extends string | number>({ id, value, onChange, options }: { id: string; value: T; onChange: (value: T) => void; options: { value: T; label: string }[] }) {
  return (
    <Select value={String(value)} onValueChange={(next) => onChange((typeof value === "number" ? Number(next) : next) as T)}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-72">
        {options.map((option) => (
          <SelectItem key={String(option.value)} value={String(option.value)}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** General: language, currency, time zone, fiscal year, date and number formats — saved with an Undo. */
export function GeneralTab() {
  const settings = useSettings()
  // keyed by what is saved: Undo (or another tab) brings the form back in line
  return <GeneralForm key={JSON.stringify(settings.general)} saved={settings.general} />
}

function GeneralForm({ saved }: { saved: WorkspaceSettings["general"] }) {
  const { entityId } = useWorkspace()
  const form = useForm<WorkspaceSettings["general"]>({ resolver: zodResolver(generalSchema), defaultValues: saved })
  const values = useWatch({ control: form.control }) as WorkspaceSettings["general"]
  const entity = entityById(entityId)
  return (
    <Form {...form}>
      <form
        id="settings-general"
        noValidate
        onSubmit={form.handleSubmit((next) => {
          const undo = saveSettings("general", next)
          toast("General settings saved", { action: { label: "Undo", onClick: undo } })
        })}
        className="flex flex-col gap-4 xl:gap-5"
      >
        <SectionCard title="Region" description="How Meridian speaks and counts time for you.">
          <SettingsRow
            label="Language"
            description={
              values.language === "fa"
                ? "Saved as your preference only: the interface stays in English, left to right. Add translations and RTL styles to use it."
                : "Saved as your preference only: the interface stays in English until translations are added."
            }
            htmlFor="language"
          >
            <FormField control={form.control} name="language" render={({ field }) => <ThemedSelect id="language" value={field.value} onChange={field.onChange} options={languages} />} />
          </SettingsRow>
          <SettingsRow label="Currency" description={`New entities report in it. ${entity.name} keeps its own base currency (${entity.currency}) — there is no FX here.`} htmlFor="currency">
            <FormField
              control={form.control}
              name="currency"
              render={({ field }) => (
                <ThemedSelect
                  id="currency"
                  value={field.value}
                  onChange={field.onChange}
                  options={[
                    { value: "USD", label: "US dollar (USD)" },
                    { value: "EUR", label: "Euro (EUR)" },
                  ]}
                />
              )}
            />
          </SettingsRow>
          <SettingsRow label="Time zone" description="Saved as your preference only: dates, due days and 'today' stay on New York time in this template." htmlFor="time-zone">
            <FormField control={form.control} name="timeZone" render={({ field }) => <ThemedSelect id="time-zone" value={field.value} onChange={field.onChange} options={timeZones} />} />
          </SettingsRow>
          <SettingsRow label="Fiscal year starts" description="Year-to-date figures count from this month." htmlFor="fiscal-start">
            <FormField control={form.control} name="fiscalYearStart" render={({ field }) => <ThemedSelect id="fiscal-start" value={field.value} onChange={field.onChange} options={months} />} />
          </SettingsRow>
        </SectionCard>
        <SectionCard title="Formats" description="Applied across the app once saved: every page, chart and table.">
          <SettingsRow label="Date format" description={<>Today reads <span className="text-foreground tabular-nums">{datePreview(values.dateFormat, values.timeZone)}</span></>} htmlFor="date-format">
            <FormField
              control={form.control}
              name="dateFormat"
              render={({ field }) => (
                <ThemedSelect
                  id="date-format"
                  value={field.value}
                  onChange={field.onChange}
                  options={[
                    { value: "medium", label: "Month first — Oct 31, 2026" },
                    { value: "day-first", label: "Day first — 31 Oct 2026" },
                    { value: "iso", label: "ISO — 2026-10-31" },
                  ]}
                />
              )}
            />
          </SettingsRow>
          <SettingsRow label="Number format" description={<>A million reads <span className="text-foreground tabular-nums">{numberPreview(values.numberFormat)}</span></>} htmlFor="number-format">
            <FormField
              control={form.control}
              name="numberFormat"
              render={({ field }) => (
                <ThemedSelect
                  id="number-format"
                  value={field.value}
                  onChange={field.onChange}
                  options={[
                    { value: "en-US", label: "1,234.56" },
                    { value: "de-DE", label: "1.234,56" },
                    { value: "fr-FR", label: "1 234,56" },
                  ]}
                />
              )}
            />
          </SettingsRow>
        </SectionCard>
        <UnsavedBar visible={form.formState.isDirty} formId="settings-general" onDiscard={() => form.reset(saved)} />
      </form>
    </Form>
  )
}

const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name"),
  email: z.email("Enter the e-mail you sign in with"),
  phone: z
    .string()
    .trim()
    .refine((value) => !value || /^[+()\d\s-]{7,20}$/.test(value), "Digits, spaces, + ( ) and - only"),
  risk: z.enum(["conservative", "moderate", "aggressive"]),
  photo: z.string().nullable(),
})

/** Profile: photo (JPG / PNG / WEBP up to 2 MB, cropped to a square), name, e-mail, phone and the investor risk profile. */
export function ProfileTab() {
  const settings = useSettings()
  return <ProfileForm key={JSON.stringify(settings.profile)} saved={settings.profile} />
}

function ProfileForm({ saved }: { saved: WorkspaceSettings["profile"] }) {
  const form = useForm<WorkspaceSettings["profile"]>({ resolver: zodResolver(profileSchema), defaultValues: saved })
  const photo = useWatch({ control: form.control, name: "photo" })
  return (
    <Form {...form}>
      <form
        id="settings-profile"
        noValidate
        onSubmit={form.handleSubmit((next) => {
          const undo = saveSettings("profile", { ...next, name: next.name.trim(), phone: next.phone.trim() })
          toast("Profile saved", { description: "Your name and photo show in the sidebar and menus.", action: { label: "Undo", onClick: undo } })
        })}
        className="flex flex-col gap-4 xl:gap-5"
      >
        <SectionCard title="Photo" description="JPG, PNG or WEBP, at most 2 MB. Cropped to a square.">
          <PhotoField value={photo} onChange={(next) => form.setValue("photo", next, { shouldDirty: true })} />
        </SectionCard>
        <SectionCard title="Personal details">
          <SettingsRow label="Full name" htmlFor="profile-name">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input id="profile-name" autoComplete="name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </SettingsRow>
          <SettingsRow label="E-mail" description="Used to sign in and for receipts." htmlFor="profile-email">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input id="profile-email" type="email" autoComplete="email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </SettingsRow>
          <SettingsRow label="Phone" description="For SMS alerts and sign-in codes." htmlFor="profile-phone">
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input id="profile-phone" type="tel" autoComplete="tel" placeholder="+1 (555) 0100-0000" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </SettingsRow>
          <SettingsRow label="Investor risk profile" description="Shapes the suggestions on the investment pages.">
            <FormField
              control={form.control}
              name="risk"
              render={({ field }) => (
                <SegmentedControl
                  ariaLabel="Investor risk profile"
                  fullWidth
                  value={field.value}
                  onChange={field.onChange}
                  options={[
                    { value: "conservative", label: "Conservative" },
                    { value: "moderate", label: "Moderate" },
                    { value: "aggressive", label: "Aggressive" },
                  ]}
                />
              )}
            />
          </SettingsRow>
        </SectionCard>
        <UnsavedBar visible={form.formState.isDirty} formId="settings-profile" onDiscard={() => form.reset(saved)} />
      </form>
    </Form>
  )
}

const MAX_PHOTO = 2 * 1024 * 1024
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"]

/** A dropzone for the profile photo, then a crop dialog (zoom + drag) that saves a 256px square. */
function PhotoField({ value, onChange }: { value: string | null; onChange: (value: string | null) => void }) {
  const inputId = React.useId()
  const [dragging, setDragging] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [source, setSource] = React.useState<string | null>(null)

  function choose(file: File | undefined) {
    if (!file) return
    if (!PHOTO_TYPES.includes(file.type)) return setError("Choose a JPG, PNG or WEBP image")
    if (file.size > MAX_PHOTO) return setError(`That image is ${formatNumber(file.size / 1024 / 1024, { decimals: 1 })} MB; the limit is 2 MB`)
    setError(null)
    const reader = new FileReader()
    reader.onload = () => setSource(String(reader.result))
    reader.readAsDataURL(file)
  }

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <span className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border bg-muted">
        {value ? (
          // a data URL made by the crop below
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="Your photo" className="size-full object-cover" />
        ) : (
          <UserAvatar className="size-full rounded-none text-h2 ring-0" />
        )}
      </span>
      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          choose(event.dataTransfer.files[0])
        }}
        className={cn(
          "flex min-h-20 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed px-4 py-3 text-center transition-colors duration-(--dur-fast) hover:bg-accent/50 has-focus-visible:ring-2 has-focus-visible:ring-ring",
          dragging && "border-primary bg-primary-soft/50",
          error && "border-negative",
        )}
        data-slot="photo-dropzone"
      >
        <ImageUp aria-hidden strokeWidth={1.75} className="size-5 text-muted-foreground" />
        <span className="text-small">
          <span className="text-body-strong text-primary dark:text-primary-soft-foreground">Choose a photo</span> or drop it here
        </span>
        <input id={inputId} type="file" accept={PHOTO_TYPES.join(",")} className="sr-only" aria-describedby={error ? `${inputId}-error` : undefined} onChange={(event) => { choose(event.target.files?.[0]); event.target.value = "" }} />
      </label>
      {value && (
        <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)} className="self-start sm:self-center">
          <Trash2 strokeWidth={1.75} />
          Remove
        </Button>
      )}
      {error && (
        <p id={`${inputId}-error`} role="alert" className="text-caption text-negative-text sm:basis-full">
          {error}
        </p>
      )}
      <CropDialog
        source={source}
        onCancel={() => setSource(null)}
        onDone={(cropped) => {
          onChange(cropped)
          setSource(null)
        }}
      />
    </div>
  )
}

const CROP = 240

function CropDialog({ source, onCancel, onDone }: { source: string | null; onCancel: () => void; onDone: (dataUrl: string) => void }) {
  const [zoom, setZoom] = React.useState(1)
  const [offset, setOffset] = React.useState({ x: 0, y: 0 })
  const [natural, setNatural] = React.useState<{ width: number; height: number } | null>(null)
  const drag = React.useRef<{ x: number; y: number; start: { x: number; y: number } } | null>(null)
  const [shown, setShown] = React.useState<string | null>(null)
  if (source !== shown) {
    setShown(source)
    setZoom(1)
    setOffset({ x: 0, y: 0 })
    setNatural(null)
  }
  // the image covers the square at zoom 1; offsets are clamped so no empty edge shows
  const base = natural ? CROP / Math.min(natural.width, natural.height) : 1
  const width = (natural?.width ?? CROP) * base * zoom
  const height = (natural?.height ?? CROP) * base * zoom
  const clamp = (next: { x: number; y: number }) => ({ x: Math.max(Math.min(next.x, (width - CROP) / 2), -(width - CROP) / 2), y: Math.max(Math.min(next.y, (height - CROP) / 2), -(height - CROP) / 2) })
  const position = clamp(offset)

  function save() {
    if (!source || !natural) return
    const image = new Image()
    image.onload = () => {
      const canvas = document.createElement("canvas")
      canvas.width = 256
      canvas.height = 256
      const context = canvas.getContext("2d")
      if (!context) return
      const scale = 256 / CROP
      context.drawImage(image, ((CROP - width) / 2 + position.x) * scale, ((CROP - height) / 2 + position.y) * scale, width * scale, height * scale)
      onDone(canvas.toDataURL("image/webp", 0.9))
    }
    image.src = source
  }

  return (
    <Dialog open={Boolean(source)} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="sm:max-w-100">
        <DialogHeader>
          <DialogTitle>Crop your photo</DialogTitle>
          <DialogDescription>Drag to move it, zoom to fit. It shows as a square with rounded corners.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center gap-4">
          <div
            className="relative cursor-grab touch-none overflow-hidden rounded-2xl border bg-muted active:cursor-grabbing"
            style={{ width: CROP, height: CROP }}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId)
              drag.current = { x: event.clientX, y: event.clientY, start: position }
            }}
            onPointerMove={(event) => {
              if (!drag.current) return
              setOffset(clamp({ x: drag.current.start.x + event.clientX - drag.current.x, y: drag.current.start.y + event.clientY - drag.current.y }))
            }}
            onPointerUp={() => {
              drag.current = null
            }}
          >
            {source && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={source}
                alt="The photo being cropped"
                draggable={false}
                onLoad={(event) => setNatural({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })}
                className="pointer-events-none absolute top-1/2 left-1/2 max-w-none select-none"
                style={{ width, height, transform: `translate(calc(-50% + ${position.x}px), calc(-50% + ${position.y}px))` }}
              />
            )}
          </div>
          <div className="flex w-full items-center gap-3">
            <span className="text-caption text-muted-foreground">Zoom</span>
            <Slider min={1} max={3} step={0.05} value={[zoom]} onValueChange={([next]) => setZoom(next)} thumbLabels={["Zoom"]} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={save} disabled={!natural}>
            Use photo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
