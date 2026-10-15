"use client"

import { useMemo, useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { addDays, format, startOfDay } from "date-fns"
import { AnimatePresence, motion } from "motion/react"
import { CalendarDays, CalendarPlus, ChevronDown, CircleCheck, LoaderCircle } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import type { Property } from "../types"
import { seeded } from "../data/enrich"
import { formatPrice } from "../lib/format"
import { useExplorer } from "../store"
import { Photo, StatusBadge } from "../parts"

export const timeSlots = [
  { value: "morning", label: "Morning", range: "9–12", start: 9, end: 12 },
  { value: "afternoon", label: "Afternoon", range: "12–5", start: 12, end: 17 },
  { value: "evening", label: "Evening", range: "5–8", start: 17, end: 20 },
] as const

const dialCodes: Record<string, string> = {
  USA: "+1",
  Canada: "+1",
  UK: "+44",
  France: "+33",
  Japan: "+81",
  UAE: "+971",
  Australia: "+61",
  Singapore: "+65",
  Germany: "+49",
  Spain: "+34",
  Brazil: "+55",
  Netherlands: "+31",
  Thailand: "+66",
  "South Africa": "+27",
  "South Korea": "+82",
  Mexico: "+52",
  Italy: "+39",
  Portugal: "+351",
}
const codes = [...new Set(Object.values(dialCodes))].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)))

// Written so zod 3 and zod 4 both read it the same way.
const schema = z.object({
  name: z.string().trim().min(2, "Enter your full name"),
  code: z.string(),
  phone: z
    .string()
    .trim()
    .regex(/^[\d\s().-]+$/, "Use digits only")
    .refine((v) => v.replace(/\D/g, "").length >= 6 && v.replace(/\D/g, "").length <= 14, "Enter a valid phone number"),
  email: z.string().trim().email({ message: "Enter a valid email address" }),
  date: z.date({ message: "Pick a date" }),
  slot: z.enum(["morning", "afternoon", "evening"], { message: "Pick a time slot" }),
  message: z.string().max(500, "Keep it under 500 characters").optional(),
})
export type VisitRequest = z.infer<typeof schema> & { propertyId: string }

function icsFor(p: Property, v: VisitRequest) {
  const slot = timeSlots.find((s) => s.value === v.slot)!
  const day = format(v.date, "yyyyMMdd")
  const pad = (n: number) => String(n).padStart(2, "0")
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Property Explorer//Visit//EN",
    "BEGIN:VEVENT",
    `UID:${p.id}-${day}-${v.slot}@property-explorer`,
    `DTSTAMP:${new Date()
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "")}`,
    `DTSTART:${day}T${pad(slot.start)}0000`,
    `DTEND:${day}T${pad(slot.start + 1)}0000`,
    `SUMMARY:Visit: ${p.name}`,
    `LOCATION:${p.neighbourhood}\\, ${p.city}\\, ${p.country}`,
    `DESCRIPTION:With ${p.agent.name} (${p.agent.phone}). ${slot.label} slot\\, ${slot.range}.`,
    "END:VEVENT",
    "END:VCALENDAR",
  ]
  return lines.join("\r\n")
}

function downloadIcs(p: Property, v: VisitRequest) {
  const url = URL.createObjectURL(new Blob([icsFor(p, v)], { type: "text/calendar" }))
  const a = document.createElement("a")
  a.href = url
  a.download = `visit-${p.id}.ics`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const field =
  "h-10 w-full rounded-xl border border-input bg-background/70 px-3 text-sm outline-none transition-[box-shadow,border-color] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 aria-invalid:border-destructive aria-invalid:ring-destructive/20"

function Field({
  id,
  label,
  error,
  children,
  hint,
}: {
  id: string
  label: string
  error?: string
  children: React.ReactNode
  hint?: string
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {hint && <span className="font-normal text-muted-foreground"> {hint}</span>}
      </label>
      {children}
      <AnimatePresence initial={false}>
        {error && (
          <motion.p
            id={`${id}-error`}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="text-xs font-medium text-destructive"
            role="alert"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Request a Visit: zod-validated, past and fully booked days disabled, a success card with an .ics download. */
export function RequestVisitForm({
  property,
  onSubmit,
}: {
  property: Property
  onSubmit?: (request: VisitRequest) => Promise<void> | void
}) {
  const open = useExplorer((s) => s.visitOpen)
  const set = useExplorer((s) => s.set)
  const [done, setDone] = useState<VisitRequest | null>(null)
  const [calendarOpen, setCalendarOpen] = useState(false)
  const today = startOfDay(new Date())
  const booked = useMemo(() => {
    const r = seeded(`${property.id}-visits`)
    return [r.int(1, 4), r.int(5, 9), r.int(10, 16), r.int(17, 24)].map((n) => addDays(today, n))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [property.id])

  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: { name: "", code: dialCodes[property.country] ?? "+1", phone: "", email: "", message: "" },
  })
  const { register, control, handleSubmit, formState, reset } = form
  const { errors, isValid, isSubmitting } = formState

  const submit = handleSubmit(async (values) => {
    const request = { ...values, propertyId: property.id }
    if (onSubmit) await onSubmit(request)
    else await new Promise((r) => setTimeout(r, 900))
    setDone(request)
    const slot = timeSlots.find((s) => s.value === values.slot)!
    toast.success("Visit requested", {
      description: `${property.agent.name} will confirm ${format(values.date, "EEE, MMM d")} (${slot.label.toLowerCase()}).`,
    })
  })

  return (
    <section aria-label="Request a Visit" id="rl-visit" className="rounded-2xl border border-border/70">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="rl-visit-body"
        onClick={() => set({ visitOpen: !open })}
        className="flex w-full items-center gap-3 rounded-2xl p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary dark:bg-chart-2/15 dark:text-chart-1">
          <CalendarDays className="size-4" />
        </span>
        <span className="flex-1">
          <span className="block font-semibold">Request a Visit</span>
          <span className="block text-xs text-muted-foreground">Pick a day and time; {property.agent.name.split(" ")[0]} confirms it.</span>
        </span>
        <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id="rl-visit-body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="space-y-4 px-4 pb-4">
              <div className="flex items-center gap-3 rounded-xl bg-muted/60 p-2">
                <Photo photo={property.photos[0]} alt="" sizes="96px" className="h-12 w-16 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{property.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {property.neighbourhood}, {property.city} ·{" "}
                    <span className="font-mono tabular-nums">{formatPrice(property.price)}</span>/mo
                  </p>
                </div>
                <StatusBadge property={property} className="shrink-0" />
              </div>

              {done ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="rounded-2xl border border-primary/30 bg-primary/5 p-5 text-center dark:border-chart-2/30 dark:bg-chart-2/10"
                  role="status"
                >
                  <CircleCheck className="mx-auto size-9 text-primary dark:text-chart-2" />
                  <p className="mt-2 font-semibold">Visit requested</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {property.agent.name} will confirm your {timeSlots.find((s) => s.value === done.slot)!.label.toLowerCase()} visit on{" "}
                    {format(done.date, "EEEE, MMMM d")}. We sent the details to {done.email}.
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <Button size="sm" className="rounded-full" onClick={() => downloadIcs(property, done)}>
                      <CalendarPlus />
                      Add to calendar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-full"
                      onClick={() => {
                        reset({ ...done, date: undefined, slot: undefined })
                        setDone(null)
                      }}
                    >
                      Request another time
                    </Button>
                  </div>
                </motion.div>
              ) : (
                <form onSubmit={submit} noValidate className="space-y-3.5">
                  <Field id="rl-name" label="Your name" error={errors.name?.message}>
                    <input
                      id="rl-name"
                      autoComplete="name"
                      className={field}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? "rl-name-error" : undefined}
                      {...register("name")}
                    />
                  </Field>
                  <Field id="rl-phone" label="Phone number" error={errors.phone?.message}>
                    <div className="flex gap-2">
                      <Controller
                        control={control}
                        name="code"
                        render={({ field: f }) => (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button
                                type="button"
                                aria-label={`Country code ${f.value}`}
                                className={cn(field, "flex w-[5.5rem] shrink-0 items-center justify-between font-mono tabular-nums")}
                              >
                                {f.value}
                                <ChevronDown className="size-3.5 text-muted-foreground" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="max-h-64 rounded-xl">
                              <DropdownMenuRadioGroup value={f.value} onValueChange={f.onChange}>
                                {codes.map((c) => (
                                  <DropdownMenuRadioItem key={c} value={c} className="font-mono tabular-nums">
                                    {c}
                                  </DropdownMenuRadioItem>
                                ))}
                              </DropdownMenuRadioGroup>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      />
                      <input
                        id="rl-phone"
                        type="tel"
                        autoComplete="tel-national"
                        inputMode="tel"
                        className={cn(field, "font-mono tabular-nums")}
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby={errors.phone ? "rl-phone-error" : undefined}
                        {...register("phone")}
                      />
                    </div>
                  </Field>
                  <Field id="rl-email" label="Email address" error={errors.email?.message}>
                    <input
                      id="rl-email"
                      type="email"
                      autoComplete="email"
                      className={field}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? "rl-email-error" : undefined}
                      {...register("email")}
                    />
                  </Field>
                  <Controller
                    control={control}
                    name="date"
                    render={({ field: f, fieldState }) => (
                      <Field id="rl-date" label="Preferred date" error={fieldState.error?.message}>
                        <Popover
                          open={calendarOpen}
                          onOpenChange={(o) => {
                            setCalendarOpen(o)
                            if (!o) f.onBlur()
                          }}
                        >
                          <PopoverTrigger asChild>
                            <button
                              type="button"
                              id="rl-date"
                              aria-describedby={fieldState.error ? "rl-date-error" : undefined}
                              className={cn(field, "flex items-center gap-2 text-left", !f.value && "text-muted-foreground")}
                            >
                              <CalendarDays className="size-4 text-muted-foreground" />
                              {f.value ? format(f.value, "EEEE, MMMM d") : "Pick a day"}
                            </button>
                          </PopoverTrigger>
                          <PopoverContent align="start" className="w-auto rounded-2xl p-1">
                            <Calendar
                              mode="single"
                              selected={f.value}
                              onSelect={(d) => {
                                f.onChange(d)
                                setCalendarOpen(false)
                              }}
                              disabled={[{ before: addDays(today, 1) }, ...booked]}
                              startMonth={today}
                              endMonth={addDays(today, 90)}
                              modifiers={{ booked }}
                              modifiersClassNames={{ booked: "[&_button]:line-through [&_button]:decoration-muted-foreground" }}
                              footer={
                                <p className="px-2 pt-2 text-xs text-muted-foreground">
                                  <span className="line-through">Struck-out</span> days are fully booked.
                                </p>
                              }
                            />
                          </PopoverContent>
                        </Popover>
                      </Field>
                    )}
                  />
                  <Controller
                    control={control}
                    name="slot"
                    render={({ field: f, fieldState }) => (
                      <Field id="rl-slot" label="Time slot" error={fieldState.error?.message}>
                        <div id="rl-slot" role="radiogroup" aria-label="Time slot" className="grid grid-cols-3 gap-2">
                          {timeSlots.map((s) => {
                            const on = f.value === s.value
                            return (
                              <button
                                key={s.value}
                                type="button"
                                role="radio"
                                aria-checked={on}
                                onClick={() => {
                                  f.onChange(s.value)
                                  f.onBlur()
                                }}
                                className={cn(
                                  "rounded-xl border px-2 py-2 text-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                  on ? "border-primary bg-primary text-primary-foreground" : "border-input hover:bg-muted",
                                )}
                              >
                                <span className="block text-sm font-medium">{s.label}</span>
                                <span
                                  className={cn(
                                    "block font-mono text-xs tabular-nums",
                                    on ? "text-primary-foreground/80" : "text-muted-foreground",
                                  )}
                                >
                                  {s.range}
                                </span>
                              </button>
                            )
                          })}
                        </div>
                      </Field>
                    )}
                  />
                  <Field id="rl-message" label="Message" hint="(optional)" error={errors.message?.message}>
                    <textarea
                      id="rl-message"
                      rows={3}
                      placeholder={`Anything ${property.agent.name.split(" ")[0]} should know?`}
                      className={cn(field, "h-auto resize-none py-2.5")}
                      {...register("message")}
                    />
                  </Field>
                  <Button type="submit" className="h-11 w-full rounded-xl" disabled={!isValid || isSubmitting}>
                    {isSubmitting && <LoaderCircle className="animate-spin" />}
                    {isSubmitting ? "Sending…" : "Submit Request"}
                  </Button>
                  {!isValid && !isSubmitting && (
                    <p className="text-center text-xs text-muted-foreground">
                      Fill in your name, phone, email, a date and a time to send the request.
                    </p>
                  )}
                </form>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
