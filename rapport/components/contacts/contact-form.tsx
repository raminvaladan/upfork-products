"use client"

import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { AsYouType, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js"
import { AlertTriangleIcon, CheckIcon } from "lucide-react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Kbd } from "@/components/ui/kbd"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { AvatarUploader } from "./avatar-uploader"
import { LabelDot, StatusDot } from "./bits"
import { commands, guard } from "./commands"
import { formatDate, fullName, STATUSES, STATUS_LABEL } from "./logic"
import { NewLabelButton } from "./sidebar"
import { book, clock, useContacts } from "./store"
import type { Contact, ContactDraft } from "./types"

const COUNTRIES: CountryCode[] = ["US", "CA", "GB", "AU", "NZ", "IE", "DE", "FR", "ES", "IT", "NL", "SE", "CH", "PT", "PL", "TR", "AE", "IR", "IN", "SG", "JP", "BR", "MX", "ZA"]
const regionName = typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames(["en"], { type: "region" }) : null
const CANADIAN = /toronto|montr[eé]al|vancouver|ottawa|calgary|edmonton|winnipeg|qu[eé]bec|halifax|victoria/i
const dialCode = (c: CountryCode) => `+${getCountryCallingCode(c)}`

const schema = z
  .object({
    firstName: z.string().trim().min(1, { message: "Enter a first name" }).max(40, { message: "Keep it under 40 characters" }),
    lastName: z.string().trim().min(1, { message: "Enter a last name" }).max(40, { message: "Keep it under 40 characters" }),
    email: z.string().trim().min(1, { message: "Enter an email address" }).email({ message: "Enter a valid email, like name@company.com" }),
    country: z.string(),
    phone: z.string(),
    city: z.string().max(60),
    company: z.string().max(80),
    jobTitle: z.string().max(80),
    avatar: z.string(),
    labels: z.array(z.string()),
    status: z.enum(["active", "inactive", "prospect"]),
    favourite: z.boolean(),
    note: z.string().max(2000, { message: "Notes are limited to 2,000 characters" }),
  })
  .superRefine((v, ctx) => {
    if (v.phone.trim() && !parsePhoneNumberFromString(v.phone, v.country as CountryCode)?.isPossible())
      ctx.addIssue({ code: "custom", path: ["phone"], message: "Enter a full phone number" })
  })

type Values = z.infer<typeof schema>

function toValues(c?: Contact, defaults?: Partial<ContactDraft>): Values {
  const src = { ...c, ...defaults }
  const parsed = src.phone ? parsePhoneNumberFromString(src.phone) : undefined
  // +1 is shared by the US and Canada: Canada only when the city says so (753 is a Canadian area code, Boston isn't).
  const country = parsed?.countryCallingCode === "1" ? (parsed.country === "CA" && CANADIAN.test(src.city ?? "") ? "CA" : "US") : ((parsed?.country as string) ?? "US")
  return {
    firstName: src.firstName ?? "",
    lastName: src.lastName ?? "",
    email: src.email ?? "",
    country,
    phone: parsed ? (parsed.country || parsed.countryCallingCode === "1" ? parsed.formatNational() : parsed.formatInternational()) : "",
    city: src.city ?? "",
    company: src.company ?? "",
    jobTitle: src.jobTitle ?? "",
    avatar: src.avatar ?? "",
    labels: src.labels ?? [],
    status: src.status ?? "active",
    favourite: src.favourite ?? false,
    note: src.note ?? "",
  }
}

function toDraft(v: Values): ContactDraft {
  const { country, phone, ...rest } = v
  return { ...rest, phone: phone.trim() ? (parsePhoneNumberFromString(phone, country as CountryCode)?.number ?? "") : "" }
}

function Field({ id, label, required, error, hint, className, children }: { id: string; label: string; required?: boolean; error?: string; hint?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <Label htmlFor={id} className="text-[13px]">
        {label}
        {required && (
          <span aria-hidden className="-ml-1 text-muted-foreground">
            *
          </span>
        )}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <div className="text-xs text-muted-foreground">{hint}</div>
      ) : null}
    </div>
  )
}

/** A text field with the address book's cities as suggestions (↑/↓, Enter); any city can be typed. */
function CityInput({ id, value, onChange, onBlur }: { id: string; value: string; onChange: (v: string) => void; onBlur: () => void }) {
  const contacts = useContacts((s) => s.contacts)
  const cities = React.useMemo(() => [...new Set(contacts.map((c) => c.city).filter(Boolean))].sort(), [contacts])
  const [open, setOpen] = React.useState(false)
  const [index, setIndex] = React.useState(0)
  const q = value.trim().toLowerCase()
  const matches = cities.filter((c) => c.toLowerCase().includes(q) && c.toLowerCase() !== q).slice(0, 6)
  const listId = `${id}-list`
  const choose = (c: string) => {
    onChange(c)
    setOpen(false)
  }
  return (
    <div className="relative">
      <Input
        id={id}
        role="combobox"
        aria-expanded={open && matches.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && matches[index] ? `${listId}-${index}` : undefined}
        autoComplete="off"
        value={value}
        placeholder="City"
        onChange={(e) => {
          onChange(e.target.value)
          setIndex(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setTimeout(() => setOpen(false), 120)
          onBlur()
        }}
        onKeyDown={(e) => {
          if (!open || !matches.length) return
          if (e.key === "ArrowDown") {
            e.preventDefault()
            setIndex((i) => (i + 1) % matches.length)
          } else if (e.key === "ArrowUp") {
            e.preventDefault()
            setIndex((i) => (i - 1 + matches.length) % matches.length)
          } else if (e.key === "Enter" && !(e.metaKey || e.ctrlKey)) {
            e.preventDefault()
            choose(matches[index])
          } else if (e.key === "Escape") {
            e.stopPropagation()
            setOpen(false)
          }
        }}
      />
      {open && matches.length > 0 && (
        <ul id={listId} role="listbox" className="absolute inset-x-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-lg bg-popover p-1 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10">
          {matches.map((c, i) => (
            <li
              key={c}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === index}
              onMouseDown={(e) => {
                e.preventDefault()
                choose(c)
              }}
              onMouseEnter={() => setIndex(i)}
              className={cn("cursor-default rounded-md px-2 py-1.5", i === index && "bg-accent text-accent-foreground")}
            >
              {c}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export interface ContactFormProps {
  /** Edit this contact; without it, the form creates one. */
  contact?: Contact
  defaults?: Partial<ContactDraft>
  /** Where it sits: inline in the detail panel, or in the New Contact dialog. */
  variant?: "panel" | "dialog"
}

export function ContactForm({ contact, defaults, variant = "panel" }: ContactFormProps) {
  const isNew = !contact
  const labels = useContacts((s) => s.labels)
  const contacts = useContacts((s) => s.contacts)
  const [initial] = React.useState(() => toValues(contact, defaults))
  const { register, control, handleSubmit, setValue, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: initial,
    mode: "onTouched",
  })
  const { errors, isValid, isDirty, touchedFields, isSubmitted } = formState
  const [firstName, lastName, email, country] = useWatch({ control, name: ["firstName", "lastName", "email", "country"] })
  const uid = React.useId().replace(/:/g, "")
  const fid = (name: string) => `${uid}-${name}`
  const shown = (name: keyof Values) => ((touchedFields as Record<string, unknown>)[name] || isSubmitted ? errors[name]?.message : undefined)

  React.useEffect(() => {
    book.ui({ dirty: isDirty })
  }, [isDirty])
  React.useEffect(() => () => book.ui({ dirty: false }), [])

  const duplicate = /\S+@\S+\.\S+/.test(email)
    ? contacts.find((c) => c.id !== contact?.id && c.email.toLowerCase() === email.trim().toLowerCase())
    : undefined

  const close = () => book.ui(isNew ? { composing: { open: false } } : { editing: false })
  const cancel = () => guard(close)
  const submit = handleSubmit((v) => {
    const id = commands.save(toDraft(v), contact?.id)
    book.ui({ dirty: false })
    close()
    if (isNew) commands.open(id)
  })

  const invalid = (name: keyof Values) => ({
    "aria-invalid": shown(name) ? true : undefined,
    "aria-describedby": shown(name) ? `${fid(name)}-error` : undefined,
  })

  return (
    <form
      noValidate
      onSubmit={submit}
      onKeyDown={(e) => {
        if (!e.currentTarget.contains(e.target as Node)) return
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
          e.preventDefault()
          if (isValid) submit()
        } else if (e.key === "Escape") {
          e.preventDefault()
          e.stopPropagation()
          cancel()
        }
      }}
      className="flex min-h-0 flex-1 flex-col"
      aria-label={isNew ? "New contact" : `Edit ${fullName(initial)}`}
    >
      <div className={cn("@container/form min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]", variant === "dialog" ? "px-6 py-5" : "px-5 py-5")}>
        <div className="grid gap-5">
          <Controller
            control={control}
            name="avatar"
            render={({ field }) => <AvatarUploader value={field.value} onChange={(v) => field.onChange(v)} firstName={firstName} lastName={lastName} />}
          />
          <div className="grid gap-4 @min-[28rem]/form:grid-cols-2">
            <Field id={fid("firstName")} label="First name" required error={shown("firstName")}>
              <Input id={fid("firstName")} autoFocus={isNew} autoComplete="given-name" placeholder="First name" {...register("firstName")} {...invalid("firstName")} />
            </Field>
            <Field id={fid("lastName")} label="Last name" required error={shown("lastName")}>
              <Input id={fid("lastName")} autoComplete="family-name" placeholder="Last name" {...register("lastName")} {...invalid("lastName")} />
            </Field>
            <Field
              id={fid("email")}
              label="Email"
              required
              error={shown("email")}
              className="@min-[28rem]/form:col-span-2"
              hint={
                duplicate && (
                  <p className="flex items-start gap-1.5 text-foreground/80">
                    <AlertTriangleIcon className="mt-px size-3.5 shrink-0" />
                    <span>
                      {fullName(duplicate)} already uses this email.{" "}
                      <button
                        type="button"
                        className="font-medium text-foreground underline underline-offset-2"
                        onClick={() =>
                          guard(() => {
                            book.ui({ dirty: false, composing: { open: false }, editing: false })
                            commands.open(duplicate.id)
                          })
                        }
                      >
                        View existing contact
                      </button>
                    </span>
                  </p>
                )
              }
            >
              <Input id={fid("email")} type="email" autoComplete="email" inputMode="email" placeholder="name@company.com" {...register("email")} {...invalid("email")} />
            </Field>
            <Field id={fid("phone")} label="Phone" error={shown("phone")} className="@min-[28rem]/form:col-span-2">
              <div className="flex gap-2">
                <Controller
                  control={control}
                  name="country"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) => field.onChange(v as string)}
                      items={COUNTRIES.map((c) => ({ value: c, label: `${c} ${dialCode(c)}` }))}
                    >
                      <SelectTrigger aria-label="Country code" className="w-28 shrink-0 font-mono text-[13px] tabular-nums">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="max-h-72">
                        {COUNTRIES.map((c) => (
                          <SelectItem key={c} value={c}>
                            <span className="w-7 font-mono text-xs text-muted-foreground">{c}</span>
                            <span className="truncate">{regionName?.of(c) ?? c}</span>
                            <span className="ml-auto pl-2 font-mono text-xs text-muted-foreground tabular-nums">{dialCode(c)}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <Controller
                  control={control}
                  name="phone"
                  render={({ field }) => (
                    <Input
                      id={fid("phone")}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder={country === "US" || country === "CA" ? "(555) 010-0000" : "Phone number"}
                      className="font-mono text-[13px] tabular-nums"
                      value={field.value}
                      onBlur={field.onBlur}
                      onChange={(e) => {
                        const raw = e.target.value
                        // Deleting a formatting character shouldn't fight the user: format only when typing forward.
                        const next = raw.length < field.value.length ? raw : new AsYouType(country as CountryCode).input(raw)
                        field.onChange(next)
                        if (raw.startsWith("+")) {
                          const detected = parsePhoneNumberFromString(raw)?.country
                          if (detected && COUNTRIES.includes(detected) && detected !== country) setValue("country", detected, { shouldDirty: true })
                        }
                      }}
                      {...invalid("phone")}
                    />
                  )}
                />
              </div>
            </Field>
            <Field id={fid("city")} label="City">
              <Controller control={control} name="city" render={({ field }) => <CityInput id={fid("city")} value={field.value} onChange={field.onChange} onBlur={field.onBlur} />} />
            </Field>
            <Field id={fid("company")} label="Company">
              <Input id={fid("company")} autoComplete="organization" placeholder="Company" {...register("company")} />
            </Field>
            <Field id={fid("jobTitle")} label="Job title">
              <Input id={fid("jobTitle")} autoComplete="organization-title" placeholder="Job title" {...register("jobTitle")} />
            </Field>
            <Field id={fid("status")} label="Status">
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={(v) => field.onChange(v)} items={STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))}>
                    <SelectTrigger id={fid("status")} className="w-full">
                      <span className="flex items-center gap-2">
                        <StatusDot status={field.value} />
                        <SelectValue />
                      </span>
                    </SelectTrigger>
                    <SelectContent>
                      {STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          <StatusDot status={s} />
                          {STATUS_LABEL[s]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
          </div>

          <Controller
            control={control}
            name="labels"
            render={({ field }) => (
              <fieldset className="grid gap-2">
                <legend className="mb-2 text-[13px] font-medium">Labels</legend>
                <div className="flex flex-wrap gap-1.5">
                  {labels.map((l) => {
                    const on = field.value.includes(l.id)
                    return (
                      <button
                        key={l.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => field.onChange(on ? field.value.filter((x) => x !== l.id) : [...field.value, l.id])}
                        className={cn(
                          "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-9",
                          on ? "border-foreground/30 bg-accent text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
                        )}
                      >
                        {on ? <CheckIcon className="size-3" /> : <LabelDot label={l} className="size-1.5" />}
                        {on && <LabelDot label={l} className="-ml-0.5 size-1.5" />}
                        {l.name}
                      </button>
                    )
                  })}
                  <NewLabelButton className="h-7 w-auto rounded-full border border-dashed px-2.5 text-xs" onCreated={(l) => field.onChange([...field.value, l.id])} />
                </div>
              </fieldset>
            )}
          />

          <Controller
            control={control}
            name="favourite"
            render={({ field }) => (
              <label className="flex items-center justify-between gap-4 rounded-lg border px-3 py-2.5">
                <span>
                  <span className="block text-[13px] font-medium">Favourite</span>
                  <span className="block text-xs text-muted-foreground">Pin them to Favourites and mark them with a star.</span>
                </span>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </label>
            )}
          />

          <Field id={fid("note")} label="Note" error={shown("note")}>
            <Textarea id={fid("note")} rows={3} placeholder="What should your team know about them?" className="min-h-20 resize-y" {...register("note")} {...invalid("note")} />
          </Field>

          <Field id={fid("added")} label="Added on" hint={isNew ? "Set when you save." : undefined}>
            <Input id={fid("added")} readOnly tabIndex={-1} value={formatDate(contact?.addedAt ?? clock())} className="pointer-events-none bg-muted/50 font-mono text-[13px] text-muted-foreground tabular-nums" />
          </Field>
        </div>
      </div>
      <div className={cn("flex shrink-0 items-center justify-end gap-2 border-t bg-card py-3", variant === "dialog" ? "px-6" : "px-5")}>
        <span className="mr-auto hidden items-center gap-1 text-[11px] text-muted-foreground @min-[24rem]/detail:flex sm:flex">
          <Kbd>Ctrl</Kbd>
          <Kbd>Enter</Kbd>
          <span className="ml-1">to save</span>
        </span>
        <Button type="button" variant="outline" onClick={cancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={!isValid || (!isNew && !isDirty)}>
          {isNew ? "Save Contact" : "Save Changes"}
        </Button>
      </div>
    </form>
  )
}
