"use client"

import {
  Bell,
  BellOff,
  ClipboardCheck,
  CreditCard,
  FileText,
  Gauge,
  Settings,
  TrendingUp,
  TriangleAlert,
  Unplug,
  X,
  type LucideIcon,
} from "lucide-react"
import Link from "@/components/kit/intent-link"
import { useRouter } from "next/navigation"
import * as React from "react"
import { toast } from "sonner"

import { Money } from "@/components/kit/money"
import { StatusBadge } from "@/components/kit/status-badge"
import { HeaderButton } from "@/components/shell/header-button"
import { useShell } from "@/components/shell/shell-provider"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useIsMobile } from "@/hooks/use-mobile"
import { useScrollFade } from "@/hooks/use-scroll-fade"
import { useWorkspaceHref } from "@/hooks/use-workspace"
import { today } from "@/lib/data/clock"
import { daysFromNow, formatTimeAgo } from "@/lib/format"
import { notificationActions, useNotifications, type NotificationItem } from "@/lib/notification-store"
import { cn } from "@/lib/utils"
import type { NotificationCategory, NotificationTone } from "@/types/notification"

const categoryIcon: Record<NotificationCategory, LucideIcon> = {
  Approvals: ClipboardCheck,
  Payments: TriangleAlert,
  Budgets: Gauge,
  Invoices: FileText,
  Investments: TrendingUp,
  Cards: CreditCard,
  Connections: Unplug,
}

const toneChip: Record<NotificationTone, string> = {
  primary: "bg-primary-soft text-primary-soft-foreground",
  positive: "bg-positive-soft text-positive-text",
  warning: "bg-warning-soft text-warning-text",
  negative: "bg-negative-soft text-negative-text",
  info: "bg-info-soft text-info-text",
  neutral: "bg-muted text-muted-foreground",
}

type Tab = "all" | "approvals" | "alerts"

const inTab: Record<Tab, (item: NotificationItem) => boolean> = {
  all: () => true,
  approvals: (item) => item.kind === "approval",
  alerts: (item) => item.kind === "alert" || item.kind === "system",
}

/** "Payroll batch · {amount} needs your approval" → text and <Money> parts. */
function Title({ item }: { item: NotificationItem }) {
  const [before, after] = item.title.split("{amount}")
  if (after === undefined || item.amount === undefined) return <>{item.title}</>
  return (
    <>
      {before}
      <Money
        value={item.amount}
        currency={item.currency}
        sign={item.amountSign}
        tone={item.amountSign ? "positive" : "default"}
        className="font-medium"
      />
      {after}
    </>
  )
}

const subjectOf = (item: NotificationItem) => item.title.split(/ · | — /)[0]

function NotificationRow({ item, onNavigate }: { item: NotificationItem; onNavigate: () => void }) {
  const href = useWorkspaceHref()
  const router = useRouter()
  const Icon = categoryIcon[item.category]
  const action = item.action

  function decide(decision: "approved" | "declined") {
    notificationActions.decide(item.id, decision)
    toast(`${subjectOf(item)} ${decision}`, {
      description: item.approval ? `${item.approval.requestedBy} will be notified.` : undefined,
      action: { label: "Undo", onClick: () => notificationActions.undoDecision(item.id) },
    })
  }

  function dismiss() {
    const restore = notificationActions.dismiss(item.id)
    toast("Notification dismissed", { action: { label: "Undo", onClick: restore } })
  }

  return (
    <li
      className="group/row relative flex gap-3 rounded-lg p-2.5 transition-colors duration-(--dur-fast) focus-within:bg-accent/60 hover:bg-accent/60"
      data-testid="notification"
      data-kind={item.kind}
      data-read={item.read}
    >
      <span className={cn("relative mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg", toneChip[item.tone])}>
        <Icon aria-hidden strokeWidth={1.75} className="size-4" />
        {!item.read && (
          <span
            role="img"
            aria-label="Unread"
            className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-primary ring-2 ring-popover"
          />
        )}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="pr-6 text-body text-foreground">
          {item.href ? (
            <Link
              href={href(item.href)}
              onClick={() => {
                notificationActions.markRead(item.id)
                onNavigate()
              }}
              className="outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              <Title item={item} />
            </Link>
          ) : (
            <Title item={item} />
          )}
        </p>
        {item.detail && <p className="text-small text-muted-foreground">{item.detail}</p>}
        <p className="text-caption text-muted-foreground">
          {formatTimeAgo(item.createdAt)} · {item.category}
        </p>
        {item.kind === "approval" && (
          <div className="relative z-10 mt-1.5 flex items-center gap-2">
            {item.decision ? (
              <>
                <StatusBadge
                  status={item.decision === "approved" ? "completed" : "declined"}
                  label={item.decision === "approved" ? "Approved" : "Declined"}
                />
                <Button
                  variant="ghost"
                  size="xs"
                  className="text-muted-foreground"
                  onClick={() => notificationActions.undoDecision(item.id)}
                >
                  Undo
                </Button>
              </>
            ) : (
              <>
                <Button size="sm" className="h-7 px-3" onClick={() => decide("approved")}>
                  Approve
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 bg-card px-3 dark:bg-card dark:hover:bg-accent"
                  onClick={() => decide("declined")}
                >
                  Decline
                </Button>
              </>
            )}
          </div>
        )}
        {action && (
          <div className="relative z-10 mt-1.5">
            <Button
              variant="outline"
              size="sm"
              className="h-7 bg-card px-3 dark:bg-card dark:hover:bg-accent"
              onClick={() => {
                notificationActions.markRead(item.id)
                onNavigate()
                router.push(href(action.href))
              }}
            >
              {action.label}
            </Button>
          </div>
        )}
      </div>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label="Dismiss"
        onClick={dismiss}
        className="absolute top-2.5 right-2 z-10 text-muted-foreground opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100 hover:text-foreground focus-visible:opacity-100 max-md:opacity-100"
      >
        <X />
      </Button>
    </li>
  )
}

function NotificationList({ tab, onNavigate }: { tab: Tab; onNavigate: () => void }) {
  const { items } = useNotifications()
  const shown = items.filter(inTab[tab])
  const now = today()
  const groups = [
    { label: "Today", items: shown.filter((item) => daysFromNow(item.createdAt, { now }) === 0) },
    { label: "Earlier", items: shown.filter((item) => daysFromNow(item.createdAt, { now }) !== 0) },
  ].filter((group) => group.items.length > 0)

  if (shown.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
        <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <BellOff aria-hidden strokeWidth={1.75} className="size-5" />
        </span>
        <p className="text-body-strong">You&apos;re all caught up</p>
        <p className="text-small text-muted-foreground">
          {tab === "approvals" ? "No approvals are waiting for you." : "Nothing needs your attention right now."}
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3 px-1.5 pb-2">
      {groups.map((group) => (
        <section key={group.label} aria-label={group.label}>
          <h3 className="px-2.5 pb-1 text-caption text-muted-foreground">{group.label}</h3>
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => (
              <NotificationRow key={item.id} item={item} onNavigate={onNavigate} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function NotificationPanel({ onNavigate }: { onNavigate: () => void }) {
  const { items, unread, pendingApprovals } = useNotifications()
  const fadeRef = useScrollFade<HTMLDivElement>()
  const [tab, setTab] = React.useState<Tab>("all")
  const href = useWorkspaceHref()
  const alerts = items.filter(inTab.alerts).length

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-2 px-4 pt-3.5 pb-2">
        <h2 className="text-card-title">Notifications</h2>
        {unread > 0 && (
          <span className="inline-flex h-5 items-center rounded-full bg-primary-soft px-2 text-caption text-primary-soft-foreground">
            {unread} new
          </span>
        )}
        <div className="ml-auto flex items-center gap-0.5">
          <Button
            variant="ghost"
            size="xs"
            className="text-muted-foreground hover:text-foreground"
            disabled={unread === 0}
            onClick={notificationActions.markAllRead}
          >
            Mark all read
          </Button>
          <Button variant="ghost" size="icon-xs" asChild className="text-muted-foreground hover:text-foreground [&_svg]:size-3.5">
            <Link href={href("/settings/notifications")} aria-label="Notification settings" onClick={onNavigate}>
              <Settings strokeWidth={1.75} />
            </Link>
          </Button>
        </div>
      </div>
      <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)} className="flex min-h-0 flex-1 flex-col gap-2">
        <TabsList className="mx-4 grid w-auto grid-cols-3">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="approvals" className="gap-1.5">
            Approvals
            {pendingApprovals > 0 && <span className="text-caption text-muted-foreground tabular-nums">{pendingApprovals}</span>}
          </TabsTrigger>
          <TabsTrigger value="alerts" className="gap-1.5">
            Alerts
            {alerts > 0 && <span className="text-caption text-muted-foreground tabular-nums">{alerts}</span>}
          </TabsTrigger>
        </TabsList>
        <div ref={fadeRef} className="min-h-0 flex-1 scroll-fade overflow-y-auto overscroll-contain">
          {(["all", "approvals", "alerts"] as const).map((value) => (
            <TabsContent key={value} value={value}>
              <NotificationList tab={value} onNavigate={onNavigate} />
            </TabsContent>
          ))}
        </div>
      </Tabs>
    </div>
  )
}

/**
 * The notification center (§10.4, fixes D29): a 400px popover on desktop, a drawer on phones. All · Approvals ·
 * Alerts, grouped Today / Earlier, approvals decided in place (with Undo), rows lead to the record.
 */
export function NotificationCenter() {
  const { isOpen, setOpen, close } = useShell()
  const { unread } = useNotifications()
  const isMobile = useIsMobile()
  const open = isOpen("notifications")
  const label = unread > 0 ? `Notifications, ${unread} unread` : "Notifications"

  const trigger = (
    <HeaderButton label={label} data-testid="notifications-trigger">
      <Bell strokeWidth={1.75} />
      {unread > 0 && (
        <span aria-hidden className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary ring-2 ring-background" />
      )}
    </HeaderButton>
  )

  if (isMobile) {
    return (
      <>
        {React.cloneElement(trigger, { onClick: () => setOpen("notifications", true), "aria-haspopup": "dialog" })}
        <Drawer open={open} onOpenChange={(next) => setOpen("notifications", next)}>
          <DrawerContent className="h-[85svh] bg-popover data-[vaul-drawer-direction=bottom]:max-h-[85svh]">
            <DrawerTitle className="sr-only">Notifications</DrawerTitle>
            <DrawerDescription className="sr-only">Approvals, alerts and updates for your workspace.</DrawerDescription>
            <NotificationPanel onNavigate={close} />
          </DrawerContent>
        </Drawer>
      </>
    )
  }

  return (
    <Popover open={open} onOpenChange={(next) => setOpen("notifications", next)}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        aria-label="Notifications"
        className="flex max-h-[min(40rem,calc(100svh-5rem))] w-100 flex-col p-0"
      >
        <NotificationPanel onNavigate={close} />
      </PopoverContent>
    </Popover>
  )
}
