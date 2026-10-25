"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { Building, Plus, Search, Trash2 } from "lucide-react"
import { Page, PageHeader, useCrumbs } from "@/components/system/page"
import { FormPage, Field, useDraft, type FormSection } from "@/components/system/form-page"
import { EmptyState, InlineAlert } from "@/components/system/states"
import { UserAvatar } from "@/components/shell/user-menu"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan, useSettings } from "@/lib/settings"
import { canonical } from "@/lib/domain/ids"
import { hashString } from "@/lib/data/seed/rng"
import type { Client, Contact, ServiceLevel } from "@/lib/domain/types"
import { saveClient } from "@/lib/api-network"
import { SERVICE_LABEL } from "./shared"

const TIERS: Client["tier"][] = ["Enterprise", "Growth", "Standard"]
const TERMS = ["Prepaid", "Net 15", "Net 30", "Net 45", "Net 60"]
const SLAS = [0.9, 0.92, 0.93, 0.94, 0.95, 0.96, 0.97, 0.98, 0.99]
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

interface Draft {
  name: string
  industry: string
  tier: Client["tier"]
  defaultService: ServiceLevel
  slaTarget: number
  terms: string
  accountManager: string
  contacts: Contact[]
  notes: string
}

const emptyContact = (role = "Logistics lead"): Contact => ({ name: "", role, email: "", phone: "" })

export function ClientForm({ id: raw }: { id?: string }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const router = useRouter()
  const defaultService = useSettings((s) => s.defaultService)
  const id = raw ? canonical(raw) : null
  const existing = id ? db.clients.find((c) => c.id === id) : undefined
  const isNew = !raw
  const can = useCan("Clients & suppliers", isNew ? "create" : "write")
  useCrumbs(isNew ? [{ label: "Clients", href: "/clients" }, { label: "Add client" }] : [{ label: "Clients", href: "/clients" }, { label: existing?.name ?? id ?? "", href: `/clients/${id}` }, { label: "Edit" }])
  const initial = useMemo<Draft>(
    () =>
      existing
        ? { name: existing.name, industry: existing.industry, tier: existing.tier, defaultService: existing.defaultService, slaTarget: existing.slaTarget, terms: existing.terms, accountManager: existing.accountManager, contacts: existing.contacts.map((c) => ({ ...c })), notes: existing.notes }
        : { name: "", industry: "", tier: "Growth", defaultService, slaTarget: 0.95, terms: "Net 30", accountManager: "USR-08", contacts: [emptyContact()], notes: "" },
    [existing, defaultService],
  )
  const [d, setD] = useState<Draft>(initial)
  const [touched, setTouched] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const dirty = JSON.stringify(d) !== JSON.stringify(initial)
  const draft = useDraft(`client:${id ?? "new"}`, d, dirty)
  const [restorable, setRestorable] = useState<Draft | null>(null)
  useEffect(() => {
    const saved = draft.load()
    if (saved && JSON.stringify(saved) !== JSON.stringify(initial)) setRestorable(saved)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (raw && !existing)
    return (
      <Page>
        <EmptyState icon={Building} title={`Client ${id} doesn't exist`} description="There's nothing to edit at this address." action={<Button asChild><Link href="/clients"><Search /> All clients</Link></Button>} />
      </Page>
    )

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }))
  const setContact = (i: number, patch: Partial<Contact>) => setD((x) => ({ ...x, contacts: x.contacts.map((c, j) => (j === i ? { ...c, ...patch } : c)) }))
  const managers = db.users.filter((u) => u.status === "active" && u.role !== "viewer")
  const industries = [...new Set(db.clients.map((c) => c.industry))].sort()
  const duplicate = isNew && db.clients.some((c) => c.name.trim().toLowerCase() === d.name.trim().toLowerCase())

  const errors: Array<{ section: string; field: string; message: string }> = []
  if (d.name.trim().length < 2) errors.push({ section: "company", field: "name", message: "Add the company name." })
  if (duplicate) errors.push({ section: "company", field: "name", message: `${d.name.trim()} is already a client.` })
  if (!d.industry.trim()) errors.push({ section: "company", field: "industry", message: "Add an industry so reports can group the account." })
  d.contacts.forEach((c, i) => {
    if (!c.name.trim()) errors.push({ section: "contacts", field: `c-name-${i}`, message: `Contact ${i + 1} needs a name.` })
    if (!EMAIL.test(c.email.trim())) errors.push({ section: "contacts", field: `c-email-${i}`, message: `Contact ${i + 1} needs a valid email.` })
  })
  if (!d.accountManager) errors.push({ section: "service", field: "manager", message: "Choose an account manager." })
  const err = (field: string) => (touched ? errors.find((e) => e.field === field)?.message : undefined)

  const submit = async () => {
    setTouched(true)
    if (errors.length || !can) return
    setSubmitting(true)
    const base: Omit<Client, "id"> = {
      name: d.name.trim(),
      industry: d.industry.trim(),
      tier: d.tier,
      contacts: d.contacts.map((c) => ({ name: c.name.trim(), role: c.role.trim() || "Contact", email: c.email.trim().toLowerCase(), phone: c.phone.trim() })),
      sites: existing?.sites ?? [],
      terms: d.terms,
      slaTarget: d.slaTarget,
      defaultService: d.defaultService,
      createdAt: existing?.createdAt ?? now,
      accountManager: d.accountManager,
      hue: existing?.hue ?? hashString(d.name.trim()) % 360,
      notes: d.notes.trim(),
    }
    try {
      const newId = await saveClient(existing ? { ...base, id: existing.id } : base)
      draft.clear()
      router.push(`/clients/${newId}`)
    } catch {
      setSubmitting(false)
    }
  }

  const sections: FormSection[] = [
    {
      id: "company",
      title: "Company",
      complete: d.name.trim().length >= 2 && !duplicate && !!d.industry.trim(),
      children: (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="cl-name" label="Company name" required error={err("name")} className="sm:col-span-2">
            <Input id="cl-name" value={d.name} onChange={(e) => set("name", e.target.value)} autoComplete="organization" aria-invalid={!!err("name")} />
          </Field>
          <Field id="cl-industry" label="Industry" required error={err("industry")} description="Pick one in use or type a new one.">
            <Input id="cl-industry" list="cl-industries" value={d.industry} onChange={(e) => set("industry", e.target.value)} aria-invalid={!!err("industry")} />
            <datalist id="cl-industries">
              {industries.map((i) => (
                <option key={i} value={i} />
              ))}
            </datalist>
          </Field>
          <Field id="cl-tier" label="Tier" description="Enterprise accounts get priority in the planner.">
            <Select value={d.tier} onValueChange={(v) => set("tier", v as Client["tier"])}>
              <SelectTrigger id="cl-tier" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIERS.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
      ),
    },
    {
      id: "service",
      title: "Service & terms",
      description: "What the client is promised and how they pay.",
      complete: !!d.accountManager,
      children: (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="cl-service" label="Default service level" description="Pre-selected on their new orders.">
            <Select value={d.defaultService} onValueChange={(v) => set("defaultService", v as ServiceLevel)}>
              <SelectTrigger id="cl-service" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(SERVICE_LABEL) as ServiceLevel[]).map((s) => (
                  <SelectItem key={s} value={s}>
                    {SERVICE_LABEL[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id="cl-sla" label="On-time SLA" description="Share of shipments due inside the window.">
            <Select value={String(d.slaTarget)} onValueChange={(v) => set("slaTarget", Number(v))}>
              <SelectTrigger id="cl-sla" className="num w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SLAS.map((s) => (
                  <SelectItem key={s} value={String(s)} className="num">
                    {f.percent0(s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id="cl-terms" label="Payment terms">
            <Select value={d.terms} onValueChange={(v) => set("terms", v)}>
              <SelectTrigger id="cl-terms" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TERMS.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id="cl-manager" label="Account manager" required error={err("manager")}>
            <Select value={d.accountManager || undefined} onValueChange={(v) => set("accountManager", v)}>
              <SelectTrigger id="cl-manager" className="w-full" aria-invalid={!!err("manager")}>
                <SelectValue placeholder="Choose a teammate" />
              </SelectTrigger>
              <SelectContent>
                {managers.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name} · {u.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
      ),
    },
    {
      id: "contacts",
      title: "Contacts",
      description: "Who we call about deliveries, receiving and invoices.",
      complete: d.contacts.length > 0 && d.contacts.every((c) => c.name.trim() && EMAIL.test(c.email.trim())),
      children: (
        <div className="space-y-3">
          {d.contacts.map((c, i) => (
            <fieldset key={i} className="rounded-[12px] border bg-surface-sunken/50 p-3">
              <legend className="sr-only">Contact {i + 1}</legend>
              <div className="mb-2 flex items-center justify-between">
                <p className="micro text-faint-foreground">{i === 0 ? "Primary contact" : `Contact ${i + 1}`}</p>
                {i > 0 && (
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove contact ${i + 1}`} onClick={() => set("contacts", d.contacts.filter((_, j) => j !== i))}>
                    <Trash2 />
                  </Button>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field id={`c-name-${i}`} label="Name" required error={err(`c-name-${i}`)}>
                  <Input id={`c-name-${i}`} value={c.name} onChange={(e) => setContact(i, { name: e.target.value })} autoComplete="name" aria-invalid={!!err(`c-name-${i}`)} />
                </Field>
                <Field id={`c-role-${i}`} label="Role">
                  <Input id={`c-role-${i}`} value={c.role} onChange={(e) => setContact(i, { role: e.target.value })} />
                </Field>
                <Field id={`c-email-${i}`} label="Email" required error={err(`c-email-${i}`)}>
                  <Input id={`c-email-${i}`} type="email" value={c.email} onChange={(e) => setContact(i, { email: e.target.value })} autoComplete="email" aria-invalid={!!err(`c-email-${i}`)} />
                </Field>
                <Field id={`c-phone-${i}`} label="Phone">
                  <Input id={`c-phone-${i}`} type="tel" value={c.phone} onChange={(e) => setContact(i, { phone: e.target.value })} inputMode="tel" autoComplete="tel" className="num" />
                </Field>
              </div>
            </fieldset>
          ))}
          {d.contacts.length < 4 && (
            <Button type="button" variant="outline" size="sm" onClick={() => set("contacts", [...d.contacts, emptyContact(d.contacts.length === 1 ? "Receiving manager" : "Accounts payable")])}>
              <Plus /> Add contact
            </Button>
          )}
        </div>
      ),
    },
    {
      id: "notes",
      title: "Notes",
      description: "Anything the team should know — receiving hours, access, preferences.",
      complete: true,
      children: (
        <Field id="cl-notes" label="Account notes">
          <Textarea id="cl-notes" value={d.notes} onChange={(e) => set("notes", e.target.value)} className="min-h-24" />
        </Field>
      ),
    },
  ]

  const primary = d.contacts[0]
  return (
    <Page>
      <PageHeader title={isNew ? "Add client" : `Edit ${existing!.name}`} description={isNew ? "New accounts can order through the portal, the API or by hand." : "Changes apply to new orders; existing orders keep their terms."} />
      {!can && <InlineAlert tone="info" title="Read-only">Your role can&apos;t {isNew ? "add" : "edit"} clients. Switch role from the user menu (Sign in as…) to try it.</InlineAlert>}
      {restorable && (
        <InlineAlert
          tone="info"
          title="You have an unsaved draft"
          action={
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => (draft.clear(), setRestorable(null))}>
                Discard
              </Button>
              <Button size="sm" onClick={() => (setD(restorable), setRestorable(null))}>
                Restore
              </Button>
            </div>
          }
        >
          Saved in this browser from your last visit.
        </InlineAlert>
      )}
      <FormPage
        sections={sections}
        summary={
          <div className="space-y-3 text-[13px]">
            <div className="flex items-center gap-2.5">
              <UserAvatar name={d.name || "New client"} hue={existing?.hue ?? hashString(d.name || "x") % 360} size={36} className="rounded-[11px]" />
              <div className="min-w-0">
                <p className="truncate font-semibold">{d.name || "New client"}</p>
                <p className="truncate text-[12px] text-muted-foreground">
                  {d.industry || "Industry"} · {d.tier}
                </p>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-2 border-t pt-3">
              <div>
                <dt className="text-[12px] text-muted-foreground">Service</dt>
                <dd className="font-medium">{SERVICE_LABEL[d.defaultService]}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-muted-foreground">SLA</dt>
                <dd className="num font-medium">{f.percent0(d.slaTarget)}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-muted-foreground">Terms</dt>
                <dd className="font-medium">{d.terms}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-muted-foreground">Contacts</dt>
                <dd className="num font-medium">{d.contacts.length}</dd>
              </div>
            </dl>
            {primary?.name && (
              <p className="truncate text-[12px] text-muted-foreground">
                {primary.name}
                {primary.email && ` · ${primary.email}`}
              </p>
            )}
          </div>
        }
        readiness={[
          { ok: d.name.trim().length >= 2 && !duplicate, label: "Company name", hint: duplicate ? "Already a client" : undefined },
          { ok: !!d.industry.trim(), label: "Industry" },
          { ok: !!primary && !!primary.name.trim() && EMAIL.test(primary.email.trim()), label: "Primary contact with email" },
          { ok: !!d.accountManager, label: "Account manager" },
          { ok: true, label: "Service level and SLA", hint: `${SERVICE_LABEL[d.defaultService]} · ${f.percent0(d.slaTarget)}` },
        ]}
        submitLabel={isNew ? "Add client" : "Save changes"}
        onSubmit={submit}
        submitting={submitting || !can}
        draftSavedAt={draft.savedAt}
        errors={touched ? errors.map(({ section, message }) => ({ section, message })) : []}
        secondary={
          <Button variant="ghost" className="w-full" asChild>
            <Link href={isNew ? "/clients" : `/clients/${id}`}>Cancel</Link>
          </Button>
        }
      />
    </Page>
  )
}
