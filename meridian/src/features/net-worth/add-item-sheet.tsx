"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import * as React from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { useCurrency } from "@/components/kit/currency-context"
import { FormSheet } from "@/components/kit/form-sheet"
import { MoneyInput } from "@/components/kit/money-input"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useWorkspace } from "@/hooks/use-workspace"
import { assetClassNames } from "@/lib/data/selectors"
import { dataActions } from "@/lib/data/store"
import { formatMoney } from "@/lib/format"
import type { ManualItem } from "@/types/finance"

/**
 * §12.3 "Add asset" / "Add liability": something no account or book holds (a property, a private loan). It counts in
 * net worth, the allocation and the register from today; the toast can undo it.
 */

const assetClasses = ["cash", "funds", "bonds", "equities", "crypto", "other"] as const
const liabilityKinds = { loan: "Loan", card: "Card balance", other: "Other" } as const

const amount = z
  .number()
  .nullable()
  .refine((value) => value !== null && value > 0, "Enter an amount above zero")

const schema = z.object({
  name: z.string().trim().min(1, "Give it a name"),
  institution: z.string().trim().max(60, "Keep it under 60 characters"),
  category: z.string().min(1),
  amount,
  monthly: z.number().nullable().refine((value) => value === null || value >= 0, "Enter zero or more"),
})

type Values = z.infer<typeof schema>

export function AddItemSheet({ kind, onOpenChange }: { kind: ManualItem["kind"] | null; onOpenChange: (open: boolean) => void }) {
  const { entityId } = useWorkspace()
  const currency = useCurrency()
  const asset = kind === "asset"
  const empty = React.useMemo<Values>(() => ({ name: "", institution: "", category: asset ? "other" : "loan", amount: null, monthly: null }), [asset])
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: empty })

  // each opening starts from a clean form of its kind
  const [lastKind, setLastKind] = React.useState(kind)
  if (kind !== lastKind) {
    setLastKind(kind)
    if (kind) form.reset(empty)
  }

  function onSubmit(values: Values) {
    if (!kind) return
    const { item, undo } = dataActions.addManualItem(entityId, {
      kind,
      name: values.name,
      institution: values.institution || (asset ? "Held directly" : "Private"),
      category: values.category as ManualItem["category"],
      amount: values.amount!,
      monthly: asset ? undefined : (values.monthly ?? undefined),
    })
    onOpenChange(false)
    toast(`${item.name} added to ${asset ? "assets" : "liabilities"}`, {
      description: `${formatMoney(item.amount, { currency })} counts in net worth from today.`,
      action: { label: "Undo", onClick: undo },
    })
  }

  return (
    <FormSheet
      open={kind !== null}
      onOpenChange={onOpenChange}
      title={asset ? "Add asset" : "Add liability"}
      description={asset ? "Something you own that no account or portfolio holds." : "Something you owe that isn't a tracked loan or card."}
      formId="add-net-worth-item"
      submitLabel={asset ? "Add asset" : "Add liability"}
    >
      <Form {...form}>
        <form id="add-net-worth-item" onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
          <FormField
            control={form.control}
            name="amount"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>{asset ? "Value today" : "Balance owed"}</FormLabel>
                <FormControl>
                  <MoneyInput size="lg" currency={currency} value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} placeholder="0.00" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input autoComplete="off" placeholder={asset ? "What it is" : "What you owe"} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{asset ? "Asset class" : "Kind"}</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {asset
                        ? assetClasses.map((key) => (
                            <SelectItem key={key} value={key}>
                              {assetClassNames[key]}
                            </SelectItem>
                          ))
                        : (Object.keys(liabilityKinds) as (keyof typeof liabilityKinds)[]).map((key) => (
                            <SelectItem key={key} value={key}>
                              {liabilityKinds[key]}
                            </SelectItem>
                          ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="institution"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{asset ? "Held at" : "Lender"}</FormLabel>
                  <FormControl>
                    <Input autoComplete="off" placeholder="Optional" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          {!asset && (
            <FormField
              control={form.control}
              name="monthly"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Monthly payment</FormLabel>
                  <FormControl>
                    <MoneyInput currency={currency} value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} placeholder="0.00" />
                  </FormControl>
                  <FormDescription>Optional. Adds to the monthly debt payments.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
        </form>
      </Form>
    </FormSheet>
  )
}
