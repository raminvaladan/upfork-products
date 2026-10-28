"use client"

import { Plus, Trash2 } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { Combobox, type ComboboxOption } from "@/components/kit/combobox"
import { ConfirmDialog } from "@/components/kit/confirm-dialog"
import { DatePicker, datePresets } from "@/components/kit/date-picker"
import { MoneyInput } from "@/components/kit/money-input"
import { SectionCard } from "@/components/kit/section-card"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { categories } from "@/lib/data/categories"

import { AddTransactionSheet } from "@/features/transactions/add-transaction-sheet"

import { KitSection } from "./kit-showcase"

function FieldGallery() {
  const [amount, setAmount] = React.useState<number | null>(12500)
  const [category, setCategory] = React.useState<string | null>("vendor-purchases")
  const [due, setDue] = React.useState<string | null>(null)
  const [frequency, setFrequency] = React.useState("monthly")
  const [autoSend, setAutoSend] = React.useState(true)
  const [agree, setAgree] = React.useState(false)
  const [plan, setPlan] = React.useState("net-30")
  const options: ComboboxOption[] = categories.filter((category) => category.group === "expense").map((category) => ({ value: category.id, label: category.name, icon: category.icon }))
  return (
    <SectionCard title="Fields" description="Themed controls only — never a native <select>; menus close on choice, Escape and an outside click.">
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="kit-input">Invoice reference</Label>
          <Input id="kit-input" placeholder="e.g. your PO number" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="kit-money">Amount</Label>
          <MoneyInput id="kit-money" value={amount} onChange={setAmount} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="kit-combobox">Category</Label>
          <Combobox id="kit-combobox" options={options} value={category} onChange={setCategory} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="kit-date">Due date</Label>
          <DatePicker id="kit-date" value={due} onChange={setDue} presets={datePresets.terms} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="kit-select">Frequency</Label>
          <Select value={frequency} onValueChange={setFrequency}>
            <SelectTrigger id="kit-select" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["weekly", "monthly", "quarterly", "yearly"].map((value) => (
                <SelectItem key={value} value={value}>
                  {value[0].toUpperCase() + value.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="kit-invalid">With an error</Label>
          <Input id="kit-invalid" aria-invalid defaultValue="GB00 0000" aria-describedby="kit-invalid-error" className="font-mono" />
          <p id="kit-invalid-error" className="text-caption text-negative-text">
            This IBAN&apos;s check digits don&apos;t match.
          </p>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-lg border bg-card px-3 py-2.5">
          <Label htmlFor="kit-switch" className="flex flex-col items-start gap-0.5">
            Send automatically
            <span className="text-caption font-normal text-muted-foreground">On each run date</span>
          </Label>
          <Switch id="kit-switch" checked={autoSend} onCheckedChange={setAutoSend} />
        </div>
        <div className="flex items-start gap-2.5 rounded-lg border bg-card px-3 py-2.5">
          <Checkbox id="kit-checkbox" checked={agree} onCheckedChange={(value) => setAgree(Boolean(value))} className="mt-0.5" />
          <Label htmlFor="kit-checkbox" className="font-normal">
            Mark as business expense
          </Label>
        </div>
        <RadioGroup value={plan} onValueChange={setPlan} aria-label="Payment terms" className="flex flex-wrap gap-4 rounded-lg border bg-card px-3 py-2.5">
          {["net-15", "net-30", "net-60"].map((value) => (
            <div key={value} className="flex items-center gap-2">
              <RadioGroupItem id={`kit-${value}`} value={value} />
              <Label htmlFor={`kit-${value}`} className="font-normal">
                {value.replace("net-", "Net ")}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </div>
    </SectionCard>
  )
}

export function FormSections() {
  const [sheet, setSheet] = React.useState(false)
  const [confirm, setConfirm] = React.useState(false)
  return (
    <KitSection id="forms" title="Forms & overlays" description="FormSheet (480px sheet, drawer on phones, sticky footer) with react-hook-form + zod; MoneyInput, Combobox with create, DatePicker with presets; ConfirmDialog with type-to-confirm.">
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setSheet(true)}>
          <Plus strokeWidth={1.75} />
          Add transaction
        </Button>
        <Button variant="destructive" onClick={() => setConfirm(true)}>
          <Trash2 strokeWidth={1.75} />
          Clear transaction history
        </Button>
      </div>
      <FieldGallery />
      <AddTransactionSheet open={sheet} onOpenChange={setSheet} />
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Clear transaction history?"
        description="Every transaction in this entity will be removed. This can't be undone."
        confirmText="DELETE"
        confirmLabel="Clear history"
        onConfirm={() => toast("Nothing was deleted", { description: "This is the kit page — the action is a demo." })}
      />
    </KitSection>
  )
}
