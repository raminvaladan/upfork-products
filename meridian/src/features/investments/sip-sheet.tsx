"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import * as React from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { Combobox } from "@/components/kit/combobox"
import { DatePicker, datePresets } from "@/components/kit/date-picker"
import { FormSheet } from "@/components/kit/form-sheet"
import { MoneyInput } from "@/components/kit/money-input"
import { Button } from "@/components/ui/button"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { useWorkspace } from "@/hooks/use-workspace"
import { today } from "@/lib/data/clock"
import { addDays, workspaceDay } from "@/lib/data/dates"
import type { FundPosition } from "@/lib/data/selectors"
import { dataActions } from "@/lib/data/store"
import { formatDate, formatMoney } from "@/lib/format"

const makeSchema = (earliest: string) =>
  z.object({
    fundId: z.string().min(1, "Choose a fund"),
    amount: z.number().nullable().refine((value) => value !== null && value >= 10, "Enter at least 10 a month"),
    nextDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date")
      .refine((value) => value >= earliest, "The first instalment is tomorrow at the earliest"),
  })

type Values = z.infer<ReturnType<typeof makeSchema>>

/**
 * Start SIP / Edit SIP (§12.13): a monthly instalment into a fund — amount and the next date. Instalments then show in
 * Upcoming recurring investments and the holdings' Recurring column; Stop SIP ends it (with Undo).
 */
export function SipSheet({ open, onOpenChange, funds, fund }: { open: boolean; onOpenChange: (open: boolean) => void; funds: FundPosition[]; fund: FundPosition | null }) {
  const { entityId } = useWorkspace()
  const earliest = addDays(workspaceDay(today()), 1)
  const schema = React.useMemo(() => makeSchema(earliest), [earliest])
  const defaults = React.useCallback(
    (): Values => ({ fundId: fund?.id ?? "", amount: fund?.holding.sip?.amount ?? null, nextDate: fund?.holding.sip?.nextDate && fund.holding.sip.nextDate >= earliest ? fund.holding.sip.nextDate : addDays(earliest, 4) }),
    [fund, earliest],
  )
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaults() })
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) form.reset(defaults())
  }
  const existing = fund?.holding.sip

  function onSubmit(values: Values) {
    const target = funds.find((candidate) => candidate.id === values.fundId)
    if (!target) return
    const undo = dataActions.setSip(entityId, target.id, { amount: values.amount!, nextDate: values.nextDate, paused: false })
    onOpenChange(false)
    toast(existing ? `SIP on ${target.name} updated` : `SIP started on ${target.name}`, {
      description: `${formatMoney(values.amount!)} a month · next ${formatDate(values.nextDate, "medium")}`,
      action: { label: "Undo", onClick: undo },
    })
  }

  function stop() {
    if (!fund) return
    const undo = dataActions.setSip(entityId, fund.id, null)
    onOpenChange(false)
    toast(`SIP on ${fund.name} stopped`, { action: { label: "Undo", onClick: undo } })
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={existing ? "Edit SIP" : "Start SIP"}
      description="A monthly instalment into a fund, bought at that day's NAV."
      formId="sip"
      submitLabel={existing ? "Save SIP" : "Start SIP"}
    >
      <Form {...form}>
        <form id="sip" onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
          <FormField
            control={form.control}
            name="fundId"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>Fund</FormLabel>
                <FormControl>
                  <Combobox
                    options={funds.map((candidate) => ({ value: candidate.id, label: candidate.name, description: candidate.holding.sip ? `${candidate.symbol} · SIP ${formatMoney(candidate.holding.sip.amount, { precision: 0 })}/mo` : candidate.symbol }))}
                    value={field.value || null}
                    onChange={field.onChange}
                    disabled={Boolean(fund)}
                    placeholder="Choose a fund"
                    searchPlaceholder="Search funds"
                    invalid={Boolean(fieldState.error)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="amount"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>Monthly amount</FormLabel>
                <FormControl>
                  <MoneyInput size="lg" value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} placeholder="0.00" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="nextDate"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>Next instalment</FormLabel>
                <FormControl>
                  <DatePicker value={field.value} onChange={field.onChange} min={earliest} presets={datePresets.terms} invalid={Boolean(fieldState.error)} />
                </FormControl>
                <FormDescription>Then on the same day every month.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          {existing && (
            <Button type="button" variant="ghost" className="self-start" onClick={stop}>
              Stop SIP
            </Button>
          )}
        </form>
      </Form>
    </FormSheet>
  )
}
