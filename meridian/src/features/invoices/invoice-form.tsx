"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { GripVertical, Plus, Save, Send, Trash2, UserPlus } from "lucide-react"
import Link from "@/components/kit/intent-link"
import { useRouter } from "next/navigation"
import { parseAsInteger, parseAsStringLiteral, useQueryStates } from "nuqs"
import * as React from "react"
import { useFieldArray, useForm, useWatch, type Control, type UseFormReturn } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { Combobox } from "@/components/kit/combobox"
import { ConfirmDialog } from "@/components/kit/confirm-dialog"
import { DatePicker, datePresets } from "@/components/kit/date-picker"
import { FormSheet } from "@/components/kit/form-sheet"
import { Money } from "@/components/kit/money"
import { MoneyInput } from "@/components/kit/money-input"
import { NumberInput } from "@/components/kit/number-input"
import { PageHeader } from "@/components/kit/page-header"
import { SectionCard } from "@/components/kit/section-card"
import { SegmentedControl } from "@/components/kit/segmented-control"
import { Skeleton, SkeletonLines } from "@/components/kit/states"
import { Button } from "@/components/ui/button"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useIsMobile } from "@/hooks/use-mobile"
import { useWorkspace, useWorkspaceHref } from "@/hooks/use-workspace"
import { categoryById } from "@/lib/data/categories"
import { today } from "@/lib/data/clock"
import { addDays, diffDays, workspaceDay } from "@/lib/data/dates"
import { isValidIban, isValidSwift } from "@/lib/data/finance-math"
import { invoiceView } from "@/lib/data/selectors"
import { dataActions, type InvoiceInput } from "@/lib/data/store"
import { formatIban, formatPercent } from "@/lib/format"
import { useInvoiceSetup } from "@/lib/queries/invoicing"
import { cn } from "@/lib/utils"
import { currencies } from "@/types/entity"
import type { CategoryId, Client, Invoice } from "@/types/finance"

import { InvoiceDocument, invoiceLabel, issuerOf } from "./invoice-parts"

/**
 * Create invoice (§12.19): a long form on its own page — details, from, invoice to (client picker with "New customer"),
 * bill to (IBAN and SWIFT validated), editable line items (drag to reorder, Enter adds a row), salesperson, discount,
 * tax and note — with a sticky summary, a live preview (Edit | Preview | Split), autosave and an unsaved-changes guard.
 * `?from=5099` duplicates an invoice, `?edit=5099` edits one. The totals use the invoice's own maths (`invoiceView`).
 */

const revenueCategories: CategoryId[] = ["consulting-projects", "advisory-services", "implementation-fees", "enterprise-subscriptions"]
const countries = ["United States", "Germany", "United Kingdom", "Canada", "France", "Netherlands", "Ireland", "Spain", "Italy", "Sweden", "Switzerland", "Japan", "Singapore", "Australia", "United Arab Emirates"]

const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date")
const positive = (message: string) => z.number().nullable().refine((value) => value !== null && value > 0, message)

const itemSchema = z.object({
  key: z.string(),
  name: z.string().trim().min(1, "Name the item"),
  description: z.string(),
  rate: positive("Enter a rate above zero"),
  hours: positive("Enter hours above zero"),
})

const schema = z
  .object({
    clientId: z.string().min(1, "Choose a client, or create one"),
    email: z.email("Enter the client's e-mail address"),
    phone: z.string(),
    address: z.string(),
    categoryId: z.enum(revenueCategories as [CategoryId, ...CategoryId[]]),
    issuedOn: isoDay,
    dueOn: isoDay,
    bank: z.string().trim().min(2, "Name the bank"),
    country: z.string().min(1, "Choose a country"),
    iban: z.string().refine((value) => isValidIban(value), "Enter a valid IBAN (its check digits don't match)"),
    swift: z.string().refine((value) => isValidSwift(value.trim()), "Enter a SWIFT / BIC of 8 or 11 characters"),
    items: z.array(itemSchema).min(1, "Add at least one item"),
    salesperson: z.string(),
    discount: z.number().nullable().refine((value) => value === null || (value >= 0 && value <= 100), "Between 0 and 100%"),
    tax: z.number().nullable().refine((value) => value === null || (value >= 0 && value <= 100), "Between 0 and 100%"),
    note: z.string(),
  })
  .refine((values) => values.dueOn >= values.issuedOn, { path: ["dueOn"], message: "The due date can't be before the issue date" })

export type InvoiceFormValues = z.infer<typeof schema>
type ItemValues = InvoiceFormValues["items"][number]

let itemKeys = 0
const newKey = () => `item-${Date.now().toString(36)}-${++itemKeys}`
const blankItem = (): ItemValues => ({ key: newKey(), name: "", description: "", rate: null, hours: null })

/** The form's defaults: a new invoice, a copy of one (`from`), or the invoice itself (`edit`). Plain function, primitive inputs (lesson 6.3). */
function defaultsFor(source: Invoice | undefined, client: Client | undefined, mode: "new" | "from" | "edit", payee: { bank: string; country: string; iban: string; swift: string } | null, day: string): InvoiceFormValues {
  const billTo = source?.billTo ?? payee
  return {
    clientId: source?.clientId ?? "",
    email: client?.email ?? "",
    phone: client?.phone ?? "",
    address: client?.address ?? "",
    categoryId: (source && revenueCategories.includes(source.categoryId) ? source.categoryId : "consulting-projects") as InvoiceFormValues["categoryId"],
    issuedOn: mode === "edit" && source ? source.issuedOn : day,
    dueOn: mode === "edit" && source ? source.dueOn : addDays(day, source ? Math.max(0, diffDays(source.dueOn, source.issuedOn)) : 30),
    bank: billTo?.bank ?? "",
    country: billTo?.country ?? "United States",
    iban: billTo?.iban ? formatIban(billTo.iban) : "",
    swift: billTo?.swift ?? "",
    items: source ? source.items.map((item) => ({ key: newKey(), name: item.name, description: item.description, rate: item.rate, hours: item.hours })) : [blankItem()],
    salesperson: source?.salesperson ?? "",
    discount: source?.discount ?? 0,
    tax: source?.tax ?? 15,
    note: source?.note ?? "Thanks for your business.",
  }
}

/** The values as an invoice record, for the live preview and the totals (the same maths as a saved invoice). */
function previewInvoice(values: Partial<InvoiceFormValues>, number: number, entityId: Invoice["entityId"], currency: Invoice["currency"]): Invoice {
  return {
    id: "preview",
    number,
    entityId,
    clientId: values.clientId ?? "",
    categoryId: values.categoryId ?? "consulting-projects",
    issuedOn: values.issuedOn ?? workspaceDay(today()),
    dueOn: values.dueOn ?? workspaceDay(today()),
    items: (values.items ?? []).map((item) => ({ name: item.name ?? "", description: item.description ?? "", rate: item.rate ?? 0, hours: item.hours ?? 0 })),
    discount: values.discount ?? 0,
    tax: values.tax ?? 0,
    currency,
    sent: false,
    payments: [],
    events: [],
    salesperson: values.salesperson ?? "",
    note: values.note ?? "",
  }
}

const draftKey = (entityId: string) => `meridian-invoice-draft:${entityId}`

type StoredDraft = { values: InvoiceFormValues; savedAt: number }

function readDraft(entityId: string): StoredDraft | null {
  try {
    const raw = window.localStorage.getItem(draftKey(entityId))
    return raw ? (JSON.parse(raw) as StoredDraft) : null
  } catch {
    return null
  }
}

function writeDraft(entityId: string, values: InvoiceFormValues | null) {
  try {
    if (values) window.localStorage.setItem(draftKey(entityId), JSON.stringify({ values, savedAt: Date.now() } satisfies StoredDraft))
    else window.localStorage.removeItem(draftKey(entityId))
  } catch {
    // storage blocked: the draft only lives on this page
  }
}

const pageParsers = {
  from: parseAsInteger,
  edit: parseAsInteger,
  view: parseAsStringLiteral(["edit", "preview", "split"] as const).withDefault("edit"),
}

export function InvoiceForm() {
  const setup = useInvoiceSetup()
  const [params] = useQueryStates(pageParsers)
  if (setup.isPending || !setup.data) {
    return (
      <div className="flex flex-col gap-4 xl:gap-5" aria-busy>
        <PageHeader title={params.edit ? `Edit invoice ${invoiceLabel(params.edit)}` : "New invoice"} description="Loading clients and payment details…" className="mb-1" />
        <div className="grid gap-4 xl:grid-cols-12 xl:gap-5">
          <div className="flex flex-col gap-4 xl:col-span-8 xl:gap-5">
            {[0, 1, 2].map((index) => (
              <SectionCard key={index}>
                <SkeletonLines lines={4} />
              </SectionCard>
            ))}
          </div>
          <SectionCard className="xl:col-span-4">
            <Skeleton className="h-40 w-full" />
          </SectionCard>
        </div>
      </div>
    )
  }
  const sourceNumber = params.edit ?? params.from
  // keyed: a new source (or entity) starts a fresh form
  return <InvoiceFormBody key={`${params.edit ? "edit" : params.from ? "from" : "new"}-${sourceNumber ?? ""}`} setup={setup.data} />
}

type Setup = NonNullable<ReturnType<typeof useInvoiceSetup>["data"]>

function InvoiceFormBody({ setup }: { setup: Setup }) {
  const { entityId, currency } = useWorkspace()
  const href = useWorkspaceHref()
  const router = useRouter()
  const mobile = useIsMobile()
  const [params, setParams] = useQueryStates(pageParsers)
  const mode: "new" | "from" | "edit" = params.edit ? "edit" : params.from ? "from" : "new"
  const source = setup.invoices.find((invoice) => invoice.number === (params.edit ?? params.from))
  const [clients, setClients] = React.useState(setup.clients)
  const sourceClient = clients.find((client) => client.id === source?.clientId)
  const day = workspaceDay(today())
  const number = mode === "edit" && source ? source.number : setup.nextNumber

  const form = useForm<InvoiceFormValues>({ resolver: zodResolver(schema), defaultValues: defaultsFor(source, sourceClient, mode, setup.payee, day), mode: "onTouched" })
  const values = useWatch({ control: form.control }) as Partial<InvoiceFormValues>
  const view = invoiceView(previewInvoice(values, number, entityId, currency), day)
  const client = clients.find((candidate) => candidate.id === values.clientId)

  // autosave (new invoices only): the values go to localStorage a second after the last change
  // the body renders only once the setup query answered, so never on the server: localStorage is safe to read here
  const [restored] = React.useState(() => (mode === "new" ? readDraft(entityId) : null))
  const [savedAt, setSavedAt] = React.useState<number | null>(restored?.savedAt ?? null)
  const [now, setNow] = React.useState(() => Date.now())
  const done = React.useRef(false)
  React.useEffect(() => {
    if (!restored) return
    form.reset(restored.values, { keepDefaultValues: true })
    toast("Your unsaved draft is back", {
      description: "Restored from this device.",
      action: {
        label: "Discard",
        onClick: () => {
          writeDraft(entityId, null)
          form.reset()
          setSavedAt(null)
        },
      },
    })
    // once, when the form opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const dirty = form.formState.isDirty
  React.useEffect(() => {
    if (mode !== "new" || !dirty) return
    const timer = window.setTimeout(() => {
      if (done.current) return
      writeDraft(entityId, form.getValues())
      setSavedAt(Date.now())
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [values, dirty, mode, entityId, form])
  React.useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 10_000)
    return () => window.clearInterval(timer)
  }, [])

  // unsaved-changes guard: a reload or a closed tab asks the browser; an in-app link asks us
  const [leaving, setLeaving] = React.useState<string | null>(null)
  React.useEffect(() => {
    if (!dirty) return
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (done.current) return
      event.preventDefault()
    }
    const onClick = (event: MouseEvent) => {
      if (done.current || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const anchor = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return
      const url = new URL(anchor.href, window.location.href)
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return
      event.preventDefault()
      event.stopPropagation()
      setLeaving(url.pathname + url.search)
    }
    window.addEventListener("beforeunload", beforeUnload)
    document.addEventListener("click", onClick, true)
    return () => {
      window.removeEventListener("beforeunload", beforeUnload)
      document.removeEventListener("click", onClick, true)
    }
  }, [dirty])

  const [newClient, setNewClient] = React.useState<string | null>(null)

  function pickClient(id: string, list = clients) {
    const chosen = list.find((candidate) => candidate.id === id)
    form.setValue("clientId", id, { shouldDirty: true, shouldValidate: true })
    if (chosen) {
      form.setValue("email", chosen.email, { shouldDirty: true, shouldValidate: form.formState.isSubmitted })
      form.setValue("phone", chosen.phone, { shouldDirty: true })
      form.setValue("address", chosen.address, { shouldDirty: true })
    }
  }

  function save(send: boolean) {
    void form.handleSubmit(
      (submitted) => {
        const input: InvoiceInput = {
          clientId: submitted.clientId,
          categoryId: submitted.categoryId,
          issuedOn: submitted.issuedOn,
          dueOn: submitted.dueOn,
          items: submitted.items.map((item) => ({ name: item.name.trim(), description: item.description.trim(), rate: item.rate!, hours: item.hours! })),
          discount: submitted.discount ?? 0,
          tax: submitted.tax ?? 0,
          sent: send,
          salesperson: submitted.salesperson,
          note: submitted.note,
          billTo: { bank: submitted.bank.trim(), country: submitted.country, iban: submitted.iban.replace(/\s+/g, "").toUpperCase(), swift: submitted.swift.trim().toUpperCase() },
        }
        done.current = true
        writeDraft(entityId, null)
        const chosen = clients.find((candidate) => candidate.id === submitted.clientId)
        if (mode === "edit" && source) {
          dataActions.updateInvoice(entityId, source.id, { ...input, sent: source.sent || send })
          toast(`Invoice ${invoiceLabel(source.number)} saved`, { description: send ? `Sent to ${submitted.email}` : "Your changes are on the invoice." })
          router.push(href(`/invoices/view/${source.number}`))
          return
        }
        const invoice = dataActions.addInvoice(entityId, input)
        if (send) {
          toast(`Invoice ${invoiceLabel(invoice.number)} sent`, { description: `To ${submitted.email} · ${chosen?.name ?? ""}` })
          router.push(href(`/invoices/view/${invoice.number}`))
        } else {
          toast(`Draft ${invoiceLabel(invoice.number)} saved`, { description: "It stays a draft until you send it." })
          router.push(href(`/invoices/list?new=${invoice.number}`))
        }
      },
      () => {
        toast("Check the highlighted fields", { description: "The invoice can't be saved yet." })
        window.requestAnimationFrame(() => document.querySelector<HTMLElement>('#main [aria-invalid="true"]')?.focus())
      },
    )()
  }

  const viewMode = mobile && params.view === "split" ? "preview" : params.view
  const showForm = viewMode !== "preview"
  const showPreview = viewMode !== "edit"
  const issuer = issuerOf(entityId)
  const title = mode === "edit" ? `Edit invoice ${invoiceLabel(number)}` : "New invoice"

  const paper = (
    <InvoiceDocument
      view={view}
      entityId={entityId}
      client={client ? { ...client, email: values.email ?? client.email, phone: values.phone ?? client.phone, address: values.address ?? client.address } : undefined}
      billTo={{ bank: values.bank ?? "", country: values.country ?? "", iban: (values.iban ?? "").replace(/\s+/g, ""), swift: values.swift ?? "" }}
      numberLabel={mode === "edit" ? undefined : <span className="text-muted-foreground">{invoiceLabel(number)}</span>}
      className={cn(viewMode === "split" && "shadow-xs")}
    />
  )

  const actions = (
    <>
      <Button variant="secondary" onClick={() => save(false)} type="button">
        <Save strokeWidth={1.75} />
        {mode === "edit" ? "Save" : "Save draft"}
      </Button>
      <Button onClick={() => save(true)} type="button">
        <Send strokeWidth={1.75} />
        {mode === "edit" && source?.sent ? "Save and send" : "Send invoice"}
      </Button>
    </>
  )

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      <PageHeader
        title={title}
        description={mode === "edit" ? "Changes apply to the invoice you sent; its number and payments stay." : mode === "from" ? `A copy of ${invoiceLabel(params.from!)}, dated today.` : undefined}
        meta={
          <span className="inline-flex items-center gap-1.5" data-slot="autosave">
            <span aria-hidden className="size-1.5 rounded-full bg-info" />
            {mode === "edit" ? "Editing" : "Draft"} · {savedAt ? `autosaved ${relativeSeconds(now - savedAt)}` : mode === "new" ? "not saved yet" : "unsaved"}
          </span>
        }
        actions={
          <>
            <SegmentedControl
              size="sm"
              ariaLabel="View"
              value={viewMode}
              onChange={(next) => void setParams({ view: next === "edit" ? null : next })}
              options={[
                { value: "edit", label: "Edit" },
                { value: "preview", label: "Preview" },
                ...(mobile ? [] : [{ value: "split" as const, label: "Split" }]),
              ]}
            />
            {actions}
          </>
        }
        className="mb-1"
      />

      <Form {...form}>
        <form
          id="invoice-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            save(false)
          }}
          className={cn("grid items-start gap-4 xl:gap-5", viewMode === "split" ? "xl:grid-cols-2" : "xl:grid-cols-12")}
        >
          {showForm && (
            <div className={cn("flex min-w-0 flex-col gap-4 xl:gap-5", viewMode === "edit" && "xl:col-span-8")}>
              <SectionCard title="Invoice details" description="The number is given when you save.">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="invoice-number">Invoice number</Label>
                    <Input id="invoice-number" readOnly value={invoiceLabel(number)} aria-describedby="invoice-number-hint" className="font-mono text-muted-foreground" />
                    <p id="invoice-number-hint" className="text-caption text-muted-foreground">
                      {mode === "edit" ? "Numbers never change" : "Auto-generated"}
                    </p>
                  </div>
                  <FormField
                    control={form.control}
                    name="issuedOn"
                    render={({ field, fieldState }) => (
                      <FormItem>
                        <FormLabel>Date issued</FormLabel>
                        <FormControl>
                          <DatePicker value={field.value} onChange={(next) => { field.onChange(next); void form.trigger("dueOn") }} invalid={Boolean(fieldState.error)} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="dueOn"
                    render={({ field, fieldState }) => (
                      <FormItem>
                        <FormLabel>Date due</FormLabel>
                        <FormControl>
                          <DatePicker value={field.value} onChange={field.onChange} presets={datePresets.terms} base={values.issuedOn} min={values.issuedOn} invalid={Boolean(fieldState.error)} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="categoryId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Revenue category</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {revenueCategories.map((id) => (
                              <SelectItem key={id} value={id}>
                                {categoryById(id).name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                </div>
                <div className="mt-4 flex flex-col gap-2 border-t pt-4 sm:flex-row sm:items-start sm:justify-between" aria-label="From" role="group">
                  <div className="flex flex-col gap-0.5 text-small">
                    <span className="text-caption font-medium text-muted-foreground">From</span>
                    <address className="not-italic">
                      <span className="text-body-strong">{issuer.name}</span>
                      <span className="text-muted-foreground"> · {issuer.address}</span>
                    </address>
                    <span className="text-muted-foreground tabular-nums">
                      {issuer.phone} · {issuer.email}
                    </span>
                  </div>
                  <Button variant="ghost" size="sm" asChild className="self-start">
                    <Link href={href("/settings/general")}>Edit in settings</Link>
                  </Button>
                </div>
              </SectionCard>

              <div className="grid gap-4 md:grid-cols-2 xl:gap-5">

                <SectionCard title="Invoice to" description="Filled in from the customer; change it for this invoice.">
                  <div className="flex flex-col gap-4">
                    <FormField
                      control={form.control}
                      name="clientId"
                      render={({ field, fieldState }) => (
                        <FormItem>
                          <FormLabel>Customer</FormLabel>
                          <div className="flex gap-2">
                            <FormControl>
                              <Combobox
                                options={clients.map((candidate) => ({ value: candidate.id, label: candidate.name, description: `${candidate.contact} · ${candidate.email}`, keywords: [candidate.contact, candidate.email] }))}
                                value={field.value || null}
                                onChange={(id) => pickClient(id)}
                                placeholder="Choose a customer"
                                searchPlaceholder="Search customers or type a new name"
                                onCreate={(name) => setNewClient(name)}
                                createLabel={(name) => `New customer “${name}”`}
                                invalid={Boolean(fieldState.error)}
                                className="min-w-0 flex-1"
                              />
                            </FormControl>
                            <Button type="button" variant="secondary" size="icon" aria-label="New customer" onClick={() => setNewClient("")}>
                              <UserPlus strokeWidth={1.75} />
                            </Button>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>E-mail</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="billing@client.example" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid gap-4">
                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone</FormLabel>
                            <FormControl>
                              <Input type="tel" placeholder="+1 (555) 0100-0000" {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="address"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Address</FormLabel>
                            <FormControl>
                              <Input placeholder="Street, city, postcode" {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </SectionCard>
                <SectionCard title="Bill to" description="Where the client pays: printed on the invoice.">
                  <div className="grid gap-4">
                    <FormField
                      control={form.control}
                      name="bank"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Bank name</FormLabel>
                          <FormControl>
                            <Input placeholder="Your bank" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="country"
                      render={({ field, fieldState }) => (
                        <FormItem>
                          <FormLabel>Country</FormLabel>
                          <FormControl>
                            <Combobox options={countries.map((name) => ({ value: name, label: name }))} value={field.value || null} onChange={field.onChange} placeholder="Choose a country" searchPlaceholder="Search countries" invalid={Boolean(fieldState.error)} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="iban"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>IBAN</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              autoComplete="off"
                              spellCheck={false}
                              placeholder="Two letters, two digits, then the account"
                              className="font-mono uppercase"
                              onBlur={() => {
                                field.onChange(formatIban(field.value))
                                field.onBlur()
                              }}
                            />
                          </FormControl>
                          <FormDescription>Checked with its mod-97 check digits, grouped in fours.</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="swift"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>SWIFT / BIC</FormLabel>
                          <FormControl>
                            <Input {...field} autoComplete="off" spellCheck={false} placeholder="8 or 11 characters" className="font-mono uppercase" onBlur={() => { field.onChange(field.value.trim().toUpperCase()); field.onBlur() }} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </SectionCard>
              </div>

              <LineItems form={form} />

              <SectionCard title="Terms">
                <div className="grid gap-4 sm:grid-cols-3">
                  <FormField
                    control={form.control}
                    name="salesperson"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Salesperson</FormLabel>
                        <FormControl>
                          <Combobox
                            options={[...new Set([...setup.salespeople, ...(field.value ? [field.value] : [])])].map((name) => ({ value: name, label: name }))}
                            value={field.value || null}
                            onChange={field.onChange}
                            placeholder="Choose a team member"
                            searchPlaceholder="Search the team"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="discount"
                    render={({ field, fieldState }) => (
                      <FormItem>
                        <FormLabel>Discount</FormLabel>
                        <FormControl>
                          <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} decimals={2} unit="%" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="tax"
                    render={({ field, fieldState }) => (
                      <FormItem>
                        <FormLabel>Tax</FormLabel>
                        <FormControl>
                          <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} decimals={2} unit="%" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="note"
                  render={({ field }) => (
                    <FormItem className="mt-4">
                      <FormLabel>Note</FormLabel>
                      <FormControl>
                        <Textarea rows={3} placeholder="A line for the client" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </SectionCard>

              {viewMode === "split" && <Summary form={form} view={view} currency={currency} actions={actions} sticky={false} />}
            </div>
          )}

          {showPreview && (
            <div className={cn("min-w-0", viewMode === "preview" && "xl:col-span-8", viewMode === "split" && "xl:sticky xl:top-20")} data-slot="invoice-preview" aria-label="Live preview" role="region">
              {paper}
            </div>
          )}

          {viewMode !== "split" && (
            <div className="min-w-0 xl:sticky xl:top-20 xl:col-span-4">
              <Summary form={form} view={view} currency={currency} actions={actions} sticky />
            </div>
          )}
        </form>
      </Form>

      <NewClientSheet
        name={newClient}
        onOpenChange={(next) => !next && setNewClient(null)}
        onCreated={(created) => {
          const next = [...clients, created]
          setClients(next)
          pickClient(created.id, next)
        }}
      />
      <ConfirmDialog
        open={Boolean(leaving)}
        onOpenChange={(next) => !next && setLeaving(null)}
        title="Leave this invoice?"
        description={mode === "new" ? "Your draft is autosaved on this device and comes back when you return. Nothing is sent." : "Your changes aren't saved yet."}
        confirmLabel="Leave"
        tone="default"
        onConfirm={() => {
          done.current = true
          const target = leaving
          setLeaving(null)
          if (target) router.push(target)
        }}
      />
    </div>
  )
}

function relativeSeconds(ms: number) {
  const seconds = Math.max(0, Math.round(ms / 1000))
  if (seconds < 10) return "just now"
  if (seconds < 60) return `${Math.floor(seconds / 10) * 10}s ago`
  const minutes = Math.floor(seconds / 60)
  return minutes < 60 ? `${minutes} min ago` : "over an hour ago"
}

/** The sticky summary (§12.19): subtotal, discount, tax, total, the currency, Net 15/30/60 and the actions again. */
function Summary({ form, view, currency, actions, sticky }: { form: UseFormReturn<InvoiceFormValues>; view: ReturnType<typeof invoiceView>; currency: string; actions: React.ReactNode; sticky: boolean }) {
  const [issuedOn, dueOn] = useWatch({ control: form.control, name: ["issuedOn", "dueOn"] })
  const terms = diffDays(dueOn, issuedOn)
  const invoice = view.invoice
  return (
    <SectionCard title="Summary" className={cn(sticky && "surface-hero")} data-slot="invoice-summary">
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-small">
        <dt className="text-muted-foreground">Subtotal</dt>
        <dd className="text-right tabular-nums" data-slot="summary-subtotal">
          <Money value={view.subtotal} />
        </dd>
        <dt className="text-muted-foreground">Discount{invoice.discount ? ` (${formatPercent(invoice.discount, { decimals: invoice.discount % 1 ? 1 : 0 })})` : ""}</dt>
        <dd className="text-right tabular-nums">
          <Money value={view.discountAmount ? -view.discountAmount : 0} />
        </dd>
        <dt className="text-muted-foreground">Tax ({formatPercent(invoice.tax, { decimals: invoice.tax % 1 ? 1 : 0 })})</dt>
        <dd className="text-right tabular-nums" data-slot="summary-tax">
          <Money value={view.taxAmount} />
        </dd>
        <dt className="mt-1 border-t pt-3 text-body-strong">Total</dt>
        <dd className="mt-1 border-t pt-3 text-right" data-slot="summary-total">
          <Money value={view.total} size="kpi" />
        </dd>
      </dl>
      <div className="mt-5 flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <span className="text-small font-medium" id="currency-label">
            Currency
          </span>
          <Select value={currency} onValueChange={() => undefined}>
            <SelectTrigger className="w-full" aria-labelledby="currency-label">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {currencies.map((code) => (
                <SelectItem key={code} value={code} disabled={code !== currency}>
                  {code === "USD" ? "US dollar (USD)" : "Euro (EUR)"}
                  {code !== currency && <span className="ml-2 text-caption text-muted-foreground">needs an FX account</span>}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-caption text-muted-foreground">Invoices are in the entity&apos;s base currency.</p>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-small font-medium">Payment terms</span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Payment terms">
            {[15, 30, 60].map((days) => (
              <button
                key={days}
                type="button"
                aria-pressed={terms === days}
                onClick={() => form.setValue("dueOn", addDays(issuedOn, days), { shouldDirty: true, shouldValidate: true })}
                className={cn(
                  "rounded-full border px-3 py-1 text-caption transition-colors duration-(--dur-fast) hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  terms === days ? "border-primary/40 bg-primary-soft text-primary-soft-foreground" : "bg-card",
                )}
              >
                Net {days}
              </button>
            ))}
            {![15, 30, 60].includes(terms) && <span className="self-center text-caption text-muted-foreground">{terms >= 0 ? `${terms} days` : "Due before issue"}</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 border-t pt-4 [&>button]:flex-1">{actions}</div>
      </div>
    </SectionCard>
  )
}

/** Editable line items (§12.19): drag to reorder (or Alt + ↑ / ↓ on the handle), Enter adds a row, price = rate × hours. */
function LineItems({ form }: { form: UseFormReturn<InvoiceFormValues> }) {
  const { fields, append, remove, move } = useFieldArray({ control: form.control, name: "items", keyName: "fieldKey" })
  const [dragging, setDragging] = React.useState<number | null>(null)
  const [over, setOver] = React.useState<number | null>(null)
  const listError = form.formState.errors.items?.root?.message ?? form.formState.errors.items?.message

  function add() {
    append(blankItem(), { shouldFocus: false })
    window.requestAnimationFrame(() => document.querySelector<HTMLInputElement>(`[name="items.${fields.length}.name"]`)?.focus())
  }

  return (
    <SectionCard
      title="Line items"
      description="Price = rate × hours. Enter adds a row; drag a row by its handle to reorder."
      actions={
        <Button type="button" variant="secondary" size="sm" onClick={add}>
          <Plus strokeWidth={1.75} />
          Add item
        </Button>
      }
      data-slot="line-items"
    >
      <div className="hidden grid-cols-[1.5rem_minmax(0,1fr)_8.5rem_6.5rem_7rem_2.25rem] gap-2 border-b pb-2 text-caption text-muted-foreground md:grid">
        <span />
        <span>Item and description</span>
        <span>Cost (rate)</span>
        <span>Hours</span>
        <span className="text-right">Price</span>
        <span />
      </div>
      <ol className="flex flex-col">
        {fields.map((field, index) => (
          <li
            key={field.fieldKey}
            data-slot="line-item"
            onDragOver={(event) => {
              if (dragging === null) return
              event.preventDefault()
              setOver(index)
            }}
            onDrop={(event) => {
              event.preventDefault()
              if (dragging !== null && dragging !== index) move(dragging, index)
              setDragging(null)
              setOver(null)
            }}
            className={cn(
              "grid grid-cols-[1.5rem_minmax(0,1fr)_2.25rem] gap-2 border-b py-3 last:border-b-0 md:grid-cols-[1.5rem_minmax(0,1fr)_8.5rem_6.5rem_7rem_2.25rem] md:items-start",
              dragging === index && "opacity-50",
              over === index && dragging !== null && dragging !== index && "border-t-2 border-t-primary",
            )}
          >
            <button
              type="button"
              draggable
              onDragStart={(event) => {
                setDragging(index)
                event.dataTransfer.effectAllowed = "move"
                event.dataTransfer.setData("text/plain", String(index))
              }}
              onDragEnd={() => {
                setDragging(null)
                setOver(null)
              }}
              onKeyDown={(event) => {
                if (!event.altKey) return
                if (event.key === "ArrowUp" && index > 0) {
                  event.preventDefault()
                  move(index, index - 1)
                }
                if (event.key === "ArrowDown" && index < fields.length - 1) {
                  event.preventDefault()
                  move(index, index + 1)
                }
              }}
              aria-label={`Move item ${index + 1} (Alt + arrow keys)`}
              className="mt-1.5 flex size-6 cursor-grab items-center justify-center rounded-md text-muted-foreground hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:cursor-grabbing"
            >
              <GripVertical strokeWidth={1.75} className="size-4" />
            </button>
            {/* desktop: item, rate, hours, price on one line and the description under the item; phones stack it all */}
            <div className="col-start-2 grid min-w-0 gap-2 md:col-span-4 md:col-start-2 md:grid-cols-[minmax(0,1fr)_8.5rem_6.5rem_7rem]">
              <ItemField control={form.control} index={index} name="name" label="Item" onEnter={add} placeholder="What you did" />
              <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] gap-2 md:contents">
                <ItemMoney control={form.control} index={index} onEnter={add} />
                <ItemHours control={form.control} index={index} onEnter={add} />
              </div>
              <LinePrice control={form.control} index={index} />
              <div className="md:col-span-4 md:row-start-2">
                <ItemField control={form.control} index={index} name="description" label="Description" onEnter={add} placeholder="Optional detail for the client" />
              </div>
            </div>
            <Button type="button" variant="ghost" size="icon-sm" className="col-start-3 mt-0.5 text-muted-foreground hover:text-negative-text md:col-start-6" aria-label={`Remove item ${index + 1}`} onClick={() => remove(index)}>
              <Trash2 strokeWidth={1.75} />
            </Button>
          </li>
        ))}
      </ol>
      {!fields.length && <p className="py-4 text-center text-small text-muted-foreground">No items. Add what you&apos;re billing for.</p>}
      {listError && (
        <p role="alert" className="mt-2 text-caption text-negative-text">
          {listError}
        </p>
      )}
    </SectionCard>
  )
}

function onEnterKey(onEnter: () => void) {
  return (event: React.KeyboardEvent) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return
    event.preventDefault()
    onEnter()
  }
}

function ItemField({ control, index, name, label, placeholder, onEnter }: { control: Control<InvoiceFormValues>; index: number; name: "name" | "description"; label: string; placeholder: string; onEnter: () => void }) {
  return (
    <FormField
      control={control}
      name={`items.${index}.${name}`}
      render={({ field }) => (
        <FormItem className="gap-1">
          <FormLabel className="text-caption text-muted-foreground md:sr-only">
            {label}
            <span className="sr-only"> {index + 1}</span>
          </FormLabel>
          <FormControl>
            <Input {...field} placeholder={placeholder} onKeyDown={onEnterKey(onEnter)} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function ItemMoney({ control, index, onEnter }: { control: Control<InvoiceFormValues>; index: number; onEnter: () => void }) {
  return (
    <FormField
      control={control}
      name={`items.${index}.rate`}
      render={({ field, fieldState }) => (
        <FormItem className="gap-1">
          <FormLabel className="text-caption text-muted-foreground md:sr-only">
            Cost (rate)<span className="sr-only"> {index + 1}</span>
          </FormLabel>
          <FormControl>
            <MoneyInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} placeholder="0.00" onKeyDown={onEnterKey(onEnter)} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function ItemHours({ control, index, onEnter }: { control: Control<InvoiceFormValues>; index: number; onEnter: () => void }) {
  return (
    <FormField
      control={control}
      name={`items.${index}.hours`}
      render={({ field, fieldState }) => (
        <FormItem className="gap-1">
          <FormLabel className="text-caption text-muted-foreground md:sr-only">
            Hours<span className="sr-only"> {index + 1}</span>
          </FormLabel>
          <FormControl>
            <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} decimals={2} unit="h" onKeyDown={onEnterKey(onEnter)} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function LinePrice({ control, index }: { control: Control<InvoiceFormValues>; index: number }) {
  const [rate, hours] = useWatch({ control, name: [`items.${index}.rate`, `items.${index}.hours`] })
  const price = Math.round((rate ?? 0) * (hours ?? 0) * 100) / 100
  return (
    <div className="flex items-center justify-between gap-2 md:h-9 md:justify-end">
      <span className="text-caption text-muted-foreground md:sr-only">Price</span>
      <span data-slot="line-price">
        <Money value={price} className="text-body-strong tabular-nums" />
      </span>
    </div>
  )
}

const clientSchema = z.object({
  name: z.string().trim().min(2, "Name the company"),
  contact: z.string().trim().min(2, "Name the contact person"),
  role: z.string().trim(),
  email: z.email("Enter an e-mail address"),
  phone: z.string().trim(),
  address: z.string().trim(),
  country: z.string().min(1, "Choose a country"),
})

type ClientValues = z.infer<typeof clientSchema>

/** "+ New customer" (§12.19): a sheet, its name prefilled from what was typed in the picker. */
function NewClientSheet({ name, onOpenChange, onCreated }: { name: string | null; onOpenChange: (open: boolean) => void; onCreated: (client: Client) => void }) {
  const { entityId } = useWorkspace()
  const open = name !== null
  const defaults = (): ClientValues => ({ name: name ?? "", contact: "", role: "", email: "", phone: "", address: "", country: "United States" })
  const form = useForm<ClientValues>({ resolver: zodResolver(clientSchema), defaultValues: defaults() })
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) form.reset(defaults())
  }
  const text = (field: keyof ClientValues, label: string, placeholder: string, type = "text") => (
    <FormField
      control={form.control}
      name={field}
      render={({ field: input }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input type={type} placeholder={placeholder} {...input} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  )
  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title="New customer" description="Saved to this entity's clients and picked for the invoice." formId="new-client" submitLabel="Add customer">
      <Form {...form}>
        <form
          id="new-client"
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.stopPropagation()
            void form.handleSubmit((values) => {
              const client = dataActions.addClient(entityId, { ...values, role: values.role || "Billing contact" })
              onCreated(client)
              onOpenChange(false)
              toast(`${client.name} added`, { description: "Picked for this invoice." })
            })(event)
          }}
        >
          {text("name", "Company", "Company name")}
          <div className="grid gap-4 sm:grid-cols-2">
            {text("contact", "Contact person", "Full name")}
            {text("role", "Role", "e.g. Finance lead")}
          </div>
          {text("email", "E-mail", "billing@client.example", "email")}
          {text("phone", "Phone", "+1 (555) 0100-0000", "tel")}
          {text("address", "Address", "Street, city, postcode")}
          <FormField
            control={form.control}
            name="country"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>Country</FormLabel>
                <FormControl>
                  <Combobox options={countries.map((country) => ({ value: country, label: country }))} value={field.value} onChange={field.onChange} searchPlaceholder="Search countries" invalid={Boolean(fieldState.error)} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </form>
      </Form>
    </FormSheet>
  )
}
