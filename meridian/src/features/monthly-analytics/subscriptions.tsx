"use client"

import { BellOff, BellRing, Briefcase, Ellipsis, User } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { EntityLogo } from "@/components/kit/entity-logo"
import { Money } from "@/components/kit/money"
import { SectionCard } from "@/components/kit/section-card"
import { EmptyState, ErrorState, SkeletonLines } from "@/components/kit/states"
import { StatusBadge } from "@/components/kit/status-badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { TransactionAmount, useAccountName } from "@/features/transactions/transaction-parts"
import { useWorkspace } from "@/hooks/use-workspace"
import { categoryById } from "@/lib/data/categories"
import { dataActions } from "@/lib/data/store"
import { daysFromNow, formatDate, formatNumber } from "@/lib/format"
import { useTransactions } from "@/lib/queries/cash"
import { useSubscriptions } from "@/lib/queries/spending"
import type { Subscription } from "@/types/finance"

/**
 * Subscriptions (§12.5): the monthly total and count, rows by next renewal (a warning chip within 3 days), each with a
 * `…` menu (renewal reminder, business use) and a click that opens the subscription with its recent charges.
 */
export function SubscriptionsCard({ className }: { className?: string }) {
  const query = useSubscriptions()
  const [open, setOpen] = React.useState<Subscription | null>(null)
  const data = query.data
  return (
    <SectionCard
      title="Subscriptions"
      description={data ? <><Money value={data.monthly} /> / month · {formatNumber(data.active)} active</> : "Team services"}
      className={className}
    >
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : query.isPending ? (
        <SkeletonLines lines={8} />
      ) : !data?.subscriptions.length ? (
        <EmptyState compact title="No subscriptions" />
      ) : (
        <ul className="flex flex-col gap-1">
          {data.subscriptions.map((subscription) => (
            <SubscriptionRow key={subscription.id} subscription={subscription} onOpen={() => setOpen(subscription)} />
          ))}
        </ul>
      )}
      <SubscriptionSheet subscription={open} onOpenChange={(next) => !next && setOpen(null)} />
    </SectionCard>
  )
}

function useSubscriptionActions() {
  const { entityId } = useWorkspace()
  return {
    reminder(subscription: Subscription, on: boolean) {
      dataActions.updateSubscription(entityId, subscription.id, { reminder: on })
      toast(on ? `Reminder on for ${subscription.name}` : `No more reminders for ${subscription.name}`, {
        action: { label: "Undo", onClick: () => dataActions.updateSubscription(entityId, subscription.id, { reminder: !on }) },
      })
    },
    business(subscription: Subscription, on: boolean) {
      dataActions.updateSubscription(entityId, subscription.id, { businessUse: on })
      toast(on ? `${subscription.name} marked as business` : `${subscription.name} marked as personal`, {
        action: { label: "Undo", onClick: () => dataActions.updateSubscription(entityId, subscription.id, { businessUse: !on }) },
      })
    },
  }
}

function SubscriptionRow({ subscription, onOpen }: { subscription: Subscription; onOpen: () => void }) {
  const actions = useSubscriptionActions()
  const soon = daysFromNow(subscription.nextRenewal) <= 3
  const reminder = subscription.reminder !== false
  return (
    <li className="-mx-2 flex items-center gap-1 rounded-lg pr-1 transition-colors duration-(--dur-fast) hover:bg-accent/60">
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-2 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        <EntityLogo name={subscription.name} size="md" />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex min-w-0 items-baseline justify-between gap-3">
            <span className="truncate text-body-strong">{subscription.name}</span>
            <Money value={subscription.amount} className="shrink-0 text-body-strong" />
          </span>
          <span className="flex min-w-0 items-center justify-between gap-2">
            <span className="truncate text-small text-muted-foreground">
              Renews {formatDate(subscription.nextRenewal, "short")}
              {!reminder && <BellOff aria-label="Reminder off" strokeWidth={1.75} className="ml-1.5 inline size-3.5 align-[-2px]" />}
            </span>
            {soon ? (
              <StatusBadge status="due-soon" label={formatDate(subscription.nextRenewal, "relative")} className="h-5" />
            ) : (
              <span className="inline-flex h-5 shrink-0 items-center rounded-full bg-muted px-2 text-caption text-muted-foreground">{subscription.cadence}</span>
            )}
          </span>
        </span>
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`Options for ${subscription.name}`}>
            <Ellipsis strokeWidth={1.75} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => actions.reminder(subscription, !reminder)}>
            {reminder ? <BellOff strokeWidth={1.75} /> : <BellRing strokeWidth={1.75} />}
            {reminder ? "Cancel reminder" : "Remind me before renewal"}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => actions.business(subscription, !subscription.businessUse)}>
            {subscription.businessUse ? <User strokeWidth={1.75} /> : <Briefcase strokeWidth={1.75} />}
            {subscription.businessUse ? "Mark as personal" : "Mark as business"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  )
}

function SubscriptionSheet({ subscription, onOpenChange }: { subscription: Subscription | null; onOpenChange: (open: boolean) => void }) {
  const actions = useSubscriptionActions()
  const accountName = useAccountName()
  const ledger = useTransactions({ range: "all" })
  // the sheet shows the switches' new state at once; the data catches up behind
  const [reminder, setReminder] = React.useState(true)
  const [business, setBusiness] = React.useState(false)
  const [shown, setShown] = React.useState<Subscription | null>(null)
  if (subscription && subscription !== shown) {
    setShown(subscription)
    setReminder(subscription.reminder !== false)
    setBusiness(subscription.businessUse)
  }
  const charges = (ledger.data ?? []).filter((row) => row.subscriptionId === subscription?.id).slice(0, 6)
  return (
    <Sheet open={Boolean(subscription)} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 bg-popover p-0 sm:max-w-120">
        {subscription && (
          <>
            <SheetHeader className="gap-3 border-b p-5">
              <div className="flex items-center gap-3 pr-8">
                <EntityLogo name={subscription.name} size="md" />
                <div className="flex min-w-0 flex-col">
                  <SheetTitle className="truncate text-h2">{subscription.name}</SheetTitle>
                  <SheetDescription>
                    {categoryById(subscription.categoryId).name} · {subscription.cadence}
                  </SheetDescription>
                </div>
              </div>
              <div className="flex items-end justify-between gap-3">
                <span className="text-display tabular-nums">
                  <Money value={subscription.amount} size="display" />
                  <span className="text-body text-muted-foreground"> / month</span>
                </span>
                <span className="pb-1.5 text-small text-muted-foreground">Renews {formatDate(subscription.nextRenewal, "medium")}</span>
              </div>
            </SheetHeader>
            <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5">
              <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-3 text-small">
                <dt className="text-muted-foreground">Paid with</dt>
                <dd>{accountName(subscription.accountId)}</dd>
                <dt className="text-muted-foreground">Renewal day</dt>
                <dd>Day {subscription.renewalDay} of each month</dd>
                <dt className="text-muted-foreground">Budget</dt>
                <dd>{categoryById(subscription.categoryId).name}</dd>
              </dl>
              <div className="flex flex-col divide-y rounded-lg border bg-card px-4">
                <div className="flex items-center justify-between gap-4 py-3">
                  <Label htmlFor="subscription-reminder" className="flex flex-col items-start gap-0.5">
                    Renewal reminder
                    <span className="text-caption font-normal text-muted-foreground">A notification 3 days before it renews</span>
                  </Label>
                  <Switch
                    id="subscription-reminder"
                    checked={reminder}
                    onCheckedChange={(on) => {
                      setReminder(on)
                      actions.reminder(subscription, on)
                    }}
                  />
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <Label htmlFor="subscription-business" className="flex flex-col items-start gap-0.5">
                    Business use
                    <span className="text-caption font-normal text-muted-foreground">Counts as a business expense in reports</span>
                  </Label>
                  <Switch
                    id="subscription-business"
                    checked={business}
                    onCheckedChange={(on) => {
                      setBusiness(on)
                      actions.business(subscription, on)
                    }}
                  />
                </div>
              </div>
              <section aria-labelledby="subscription-charges" className="flex flex-col gap-1">
                <h3 id="subscription-charges" className="text-body-strong">
                  Recent charges
                </h3>
                {ledger.isPending ? (
                  <SkeletonLines lines={4} className="pt-2" />
                ) : charges.length === 0 ? (
                  <p className="py-2 text-small text-muted-foreground">No charges yet.</p>
                ) : (
                  <ul className="flex flex-col divide-y">
                    {charges.map((row) => (
                      <li key={row.id} className="flex items-baseline justify-between gap-3 py-2 text-small">
                        <span className="text-muted-foreground">{formatDate(row.date, "medium")}</span>
                        <TransactionAmount row={row} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
