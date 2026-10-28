"use client"

import { Plus, X } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { Combobox } from "@/components/kit/combobox"
import { FormSheet } from "@/components/kit/form-sheet"
import { Money } from "@/components/kit/money"
import { MoneyInput } from "@/components/kit/money-input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { useWorkspace } from "@/hooks/use-workspace"
import { categories } from "@/lib/data/categories"
import { sumMoney } from "@/lib/data/seed"
import { dataActions } from "@/lib/data/store"
import { cn } from "@/lib/utils"
import type { CategoryId, Transaction } from "@/types/finance"

type Line = { key: number; categoryId: CategoryId | null; amount: number | null }

/**
 * Split (§12.4 row action): one payment shared between categories — a supplier invoice that is part software, part
 * hosting. The lines must add up to the amount; the split replaces the row in the ledger, with Undo.
 */
export function SplitSheet({ row, onOpenChange }: { row: Transaction | null; onOpenChange: (open: boolean) => void }) {
  return (
    <FormSheet open={Boolean(row)} onOpenChange={onOpenChange} title="Split transaction" description={row ? `${row.merchant} · ${row.description}` : undefined} formId="split-transaction" submitLabel="Split">
      {row && <SplitForm key={row.id} row={row} onDone={() => onOpenChange(false)} />}
    </FormSheet>
  )
}

function SplitForm({ row, onDone }: { row: Transaction; onDone: () => void }) {
  const { entityId } = useWorkspace()
  const total = Math.abs(row.amount)
  const [lines, setLines] = React.useState<Line[]>([
    { key: 1, categoryId: row.categoryId, amount: null },
    { key: 2, categoryId: null, amount: null },
  ])
  const [submitted, setSubmitted] = React.useState(false)
  const options = categories.filter((category) => category.group === row.group).map((category) => ({ value: category.id, label: category.name, icon: category.icon, description: category.kind }))
  const assigned = sumMoney(lines.map((line) => line.amount ?? 0))
  const remaining = sumMoney([total, -assigned])
  const lineError = (line: Line) => (!line.categoryId ? "Choose a category" : !line.amount || line.amount <= 0 ? "Enter an amount above zero" : null)
  const errors = lines.map(lineError)
  const balanced = Math.abs(remaining) < 0.005

  function update(key: number, patch: Partial<Line>) {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)))
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (errors.some(Boolean) || !balanced) return
    const undo = dataActions.splitTransaction(
      entityId,
      row.id,
      lines.map((line) => ({ categoryId: line.categoryId!, amount: line.amount! })),
    )
    onDone()
    toast(`Split into ${lines.length} parts`, { description: row.merchant, action: { label: "Undo", onClick: undo } })
  }

  return (
    <form id="split-transaction" onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <div className="flex items-baseline justify-between rounded-lg border bg-card px-4 py-3">
        <span className="text-small text-muted-foreground">Amount to split</span>
        <Money value={total} className="text-h2" />
      </div>
      <ol className="flex flex-col gap-4">
        {lines.map((line, index) => {
          const error = submitted ? errors[index] : null
          return (
            <li key={line.key} className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor={`split-${line.key}-category`}>Part {index + 1}</Label>
                {lines.length > 2 && (
                  <Button type="button" variant="ghost" size="icon-xs" aria-label={`Remove part ${index + 1}`} onClick={() => setLines((current) => current.filter((candidate) => candidate.key !== line.key))}>
                    <X strokeWidth={1.75} />
                  </Button>
                )}
              </div>
              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_10rem]">
                <Combobox id={`split-${line.key}-category`} options={options} value={line.categoryId} onChange={(value) => update(line.key, { categoryId: value as CategoryId })} placeholder="Choose a category" searchPlaceholder="Search categories" invalid={Boolean(error && !line.categoryId)} />
                <MoneyInput aria-label={`Part ${index + 1} amount`} value={line.amount} onChange={(value) => update(line.key, { amount: value })} placeholder="0.00" invalid={Boolean(error && line.categoryId)} />
              </div>
              {error && <p className="text-caption text-negative-text">{error}</p>}
            </li>
          )
        })}
      </ol>
      <div className="flex items-center justify-between gap-3">
        <Button type="button" variant="secondary" size="sm" disabled={lines.length >= 5} onClick={() => setLines((current) => [...current, { key: Math.max(...current.map((line) => line.key)) + 1, categoryId: null, amount: remaining > 0 ? remaining : null }])}>
          <Plus strokeWidth={1.75} />
          Add part
        </Button>
        <p className={cn("text-small", balanced ? "text-positive-text" : submitted ? "text-negative-text" : "text-muted-foreground")} aria-live="polite">
          {balanced ? "Fully assigned" : remaining > 0 ? <>Left to assign <Money value={remaining} /></> : <>Over by <Money value={-remaining} /></>}
        </p>
      </div>
    </form>
  )
}
