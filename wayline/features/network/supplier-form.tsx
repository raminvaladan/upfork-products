"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { Factory, Search } from "lucide-react"
import { Page, PageHeader, useCrumbs } from "@/components/system/page"
import { FormPage, Field, useDraft, type FormSection } from "@/components/system/form-page"
import { EmptyState, InlineAlert } from "@/components/system/states"
import { UserAvatar } from "@/components/shell/user-menu"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useDb, useNow } from "@/lib/data/store"
import { useCan } from "@/lib/settings"
import { canonical } from "@/lib/domain/ids"
import { hashString } from "@/lib/data/seed/rng"
import type { Contact, Supplier } from "@/lib/domain/types"
import { saveSupplier } from "@/lib/api-network"

const TERMS = ["Prepaid", "Net 15", "Net 30", "Net 45", "Net 60"]
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

interface Draft {
  name: string
  category: string
  city: string
  state: string
  contact: Contact
  leadTimeDays: number
  terms: string
}

export function SupplierForm({ id: raw }: { id?: string }) {
  const db = useDb()
  const now = useNow(60_000)
  const router = useRouter()
  const id = raw ? canonical(raw) : null
  const existing = id ? db.suppliers.find((s) => s.id === id) : undefined
  const isNew = !raw
  const can = useCan("Clients & suppliers", isNew ? "create" : "write")
  useCrumbs(isNew ? [{ label: "Suppliers", href: "/suppliers" }, { label: "Add supplier" }] : [{ label: "Suppliers", href: "/suppliers" }, { label: existing?.name ?? id ?? "", href: `/suppliers/${id}` }, { label: "Edit" }])
  const initial = useMemo<Draft>(
    () =>
      existing
        ? { name: existing.name, category: existing.category, city: existing.city, state: existing.state, contact: { ...existing.contact }, leadTimeDays: existing.leadTimeDays, terms: existing.terms }
        : { name: "", category: "", city: "", state: "", contact: { name: "", role: "Account manager", email: "", phone: "" }, leadTimeDays: 5, terms: "Net 30" },
    [existing],
  )
  const [d, setD] = useState<Draft>(initial)
  const [touched, setTouched] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const dirty = JSON.stringify(d) !== JSON.stringify(initial)
  const draft = useDraft(`supplier:${id ?? "new"}`, d, dirty)
  const [restorable, setRestorable] = useState<Draft | null>(null)
  useEffect(() => {
    const saved = draft.load()
    if (saved && JSON.stringify(saved) !== JSON.stringify(initial)) setRestorable(saved)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (raw && !existing)
    return (
      <Page>
        <EmptyState icon={Factory} title={`Supplier ${id} doesn't exist`} description="There's nothing to edit at this address." action={<Button asChild><Link href="/suppliers"><Search /> All suppliers</Link></Button>} />
      </Page>
    )

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }))
  const setContact = (patch: Partial<Contact>) => setD((x) => ({ ...x, contact: { ...x.contact, ...patch } }))
  const categories = [...new Set(db.suppliers.map((s) => s.category))].sort()
  const duplicate = isNew && db.suppliers.some((s) => s.name.trim().toLowerCase() === d.name.trim().toLowerCase())

  const errors: Array<{ section: string; field: string; message: string }> = []
  if (d.name.trim().length < 2) errors.push({ section: "company", field: "name", message: "Add the supplier's name." })
  if (duplicate) errors.push({ section: "company", field: "name", message: `${d.name.trim()} is already a supplier.` })
  if (!d.category.trim()) errors.push({ section: "company", field: "category", message: "Add a category." })
  if (!d.city.trim()) errors.push({ section: "company", field: "city", message: "Add the city they ship from." })
  if (!/^[A-Z]{2}$/.test(d.state)) errors.push({ section: "company", field: "state", message: "Use the 2-letter state code." })
  if (!d.contact.name.trim()) errors.push({ section: "contact", field: "c-name", message: "Add a contact name." })
  if (!EMAIL.test(d.contact.email.trim())) errors.push({ section: "contact", field: "c-email", message: "Add a valid contact email." })
  if (d.leadTimeDays < 1 || d.leadTimeDays > 60) errors.push({ section: "terms", field: "lead", message: "Lead time must be 1–60 days." })
  const err = (field: string) => (touched ? errors.find((e) => e.field === field)?.message : undefined)

  const submit = async () => {
    setTouched(true)
    if (errors.length || !can) return
    setSubmitting(true)
    const base: Omit<Supplier, "id"> = {
      name: d.name.trim(),
      category: d.category.trim(),
      contact: { name: d.contact.name.trim(), role: d.contact.role.trim() || "Account manager", email: d.contact.email.trim().toLowerCase(), phone: d.contact.phone.trim() },
      leadTimeDays: d.leadTimeDays,
      terms: d.terms,
      city: d.city.trim(),
      state: d.state,
      createdAt: existing?.createdAt ?? now,
      hue: existing?.hue ?? hashString(d.name.trim()) % 360,
    }
    try {
      const newId = await saveSupplier(existing ? { ...base, id: existing.id } : base)
      draft.clear()
      router.push(`/suppliers/${newId}`)
    } catch {
      setSubmitting(false)
    }
  }

  const sections: FormSection[] = [
    {
      id: "company",
      title: "Company",
      complete: d.name.trim().length >= 2 && !duplicate && !!d.category.trim() && !!d.city.trim() && /^[A-Z]{2}$/.test(d.state),
      children: (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="sp-name" label="Supplier name" required error={err("name")} className="sm:col-span-2">
            <Input id="sp-name" value={d.name} onChange={(e) => set("name", e.target.value)} autoComplete="organization" aria-invalid={!!err("name")} />
          </Field>
          <Field id="sp-category" label="Category" required error={err("category")} description="Pick one in use or type a new one." className="sm:col-span-2">
            <Input id="sp-category" list="sp-categories" value={d.category} onChange={(e) => set("category", e.target.value)} aria-invalid={!!err("category")} />
            <datalist id="sp-categories">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
          <Field id="sp-city" label="Ships from" required error={err("city")}>
            <Input id="sp-city" value={d.city} onChange={(e) => set("city", e.target.value)} autoComplete="address-level2" aria-invalid={!!err("city")} />
          </Field>
          <Field id="sp-state" label="State" required error={err("state")}>
            <Input id="sp-state" value={d.state} onChange={(e) => set("state", e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2))} className="num uppercase" maxLength={2} autoComplete="address-level1" aria-invalid={!!err("state")} />
          </Field>
        </div>
      ),
    },
    {
      id: "contact",
      title: "Contact",
      description: "Who purchasing calls about orders and short deliveries.",
      complete: !!d.contact.name.trim() && EMAIL.test(d.contact.email.trim()),
      children: (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="sp-c-name" label="Name" required error={err("c-name")}>
            <Input id="sp-c-name" value={d.contact.name} onChange={(e) => setContact({ name: e.target.value })} autoComplete="name" aria-invalid={!!err("c-name")} />
          </Field>
          <Field id="sp-c-role" label="Role">
            <Input id="sp-c-role" value={d.contact.role} onChange={(e) => setContact({ role: e.target.value })} />
          </Field>
          <Field id="sp-c-email" label="Email" required error={err("c-email")}>
            <Input id="sp-c-email" type="email" value={d.contact.email} onChange={(e) => setContact({ email: e.target.value })} autoComplete="email" aria-invalid={!!err("c-email")} />
          </Field>
          <Field id="sp-c-phone" label="Phone">
            <Input id="sp-c-phone" type="tel" value={d.contact.phone} onChange={(e) => setContact({ phone: e.target.value })} inputMode="tel" autoComplete="tel" className="num" />
          </Field>
        </div>
      ),
    },
    {
      id: "terms",
      title: "Terms",
      description: "Promised lead time is the baseline for the scorecard.",
      complete: d.leadTimeDays >= 1 && d.leadTimeDays <= 60,
      children: (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="sp-lead" label="Promised lead time" required description="Days from PO to delivery." error={err("lead")}>
            <div className="flex items-center gap-2">
              <Input id="sp-lead" type="number" inputMode="numeric" min={1} max={60} value={d.leadTimeDays} onChange={(e) => set("leadTimeDays", Math.round(Number(e.target.value) || 0))} className="num w-24" aria-invalid={!!err("lead")} />
              <span className="text-[13px] text-muted-foreground">days</span>
            </div>
          </Field>
          <Field id="sp-terms" label="Payment terms">
            <Select value={d.terms} onValueChange={(v) => set("terms", v)}>
              <SelectTrigger id="sp-terms" className="w-full">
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
        </div>
      ),
    },
  ]

  return (
    <Page>
      <PageHeader title={isNew ? "Add supplier" : `Edit ${existing!.name}`} description={isNew ? "Once added, set it on products and raise purchase orders." : "Changes apply to new purchase orders."} />
      {!can && <InlineAlert tone="info" title="Read-only">Your role can&apos;t {isNew ? "add" : "edit"} suppliers. Switch role from the user menu (Sign in as…) to try it.</InlineAlert>}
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
              <UserAvatar name={d.name || "New supplier"} hue={existing?.hue ?? hashString(d.name || "x") % 360} size={36} className="rounded-[11px]" />
              <div className="min-w-0">
                <p className="truncate font-semibold">{d.name || "New supplier"}</p>
                <p className="truncate text-[12px] text-muted-foreground">{d.category || "Category"}</p>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-2 border-t pt-3">
              <div>
                <dt className="text-[12px] text-muted-foreground">Lead time</dt>
                <dd className="num font-medium">{d.leadTimeDays} days</dd>
              </div>
              <div>
                <dt className="text-[12px] text-muted-foreground">Terms</dt>
                <dd className="font-medium">{d.terms}</dd>
              </div>
            </dl>
            <p className="truncate text-[12px] text-muted-foreground">{[d.city, d.state].filter(Boolean).join(", ") || "Location not set"}</p>
          </div>
        }
        readiness={[
          { ok: d.name.trim().length >= 2 && !duplicate, label: "Supplier name", hint: duplicate ? "Already a supplier" : undefined },
          { ok: !!d.category.trim(), label: "Category" },
          { ok: !!d.city.trim() && /^[A-Z]{2}$/.test(d.state), label: "Ships from" },
          { ok: !!d.contact.name.trim() && EMAIL.test(d.contact.email.trim()), label: "Contact with email" },
          { ok: d.leadTimeDays >= 1 && d.leadTimeDays <= 60, label: "Promised lead time", hint: `${d.leadTimeDays} days` },
        ]}
        submitLabel={isNew ? "Add supplier" : "Save changes"}
        onSubmit={submit}
        submitting={submitting || !can}
        draftSavedAt={draft.savedAt}
        errors={touched ? errors.map(({ section, message }) => ({ section, message })) : []}
        secondary={
          <Button variant="ghost" className="w-full" asChild>
            <Link href={isNew ? "/suppliers" : `/suppliers/${id}`}>Cancel</Link>
          </Button>
        }
      />
    </Page>
  )
}
