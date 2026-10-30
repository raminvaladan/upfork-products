"use client"

import { Bell, Building2, Download, Globe, Link2, Palette, ShieldCheck, Trash2, UserRound, type LucideIcon } from "lucide-react"
import Link from "@/components/kit/intent-link"
import * as React from "react"
import { toast } from "sonner"

import { ConfirmDialog } from "@/components/kit/confirm-dialog"
import { EmptyState } from "@/components/kit/states"
import { PageHeader } from "@/components/kit/page-header"
import { SectionCard } from "@/components/kit/section-card"
import { AppearanceControls } from "@/components/shell/theme-customizer"
import { useThemeCustomizer } from "@/components/theme/theme-customizer-provider"
import { UserAvatar } from "@/components/shell/user-menu"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { useWorkspace, useWorkspaceHref } from "@/hooks/use-workspace"
import { entityById } from "@/lib/data/entities"
import { categoryById } from "@/lib/data/categories"
import { dataActions } from "@/lib/data/store"
import { getEntityData } from "@/lib/data/workspace"
import { csvFileName, downloadCsv, downloadFile } from "@/lib/csv"
import { today } from "@/lib/data/clock"
import { workspaceDay } from "@/lib/data/dates"
import { formatNumber } from "@/lib/format"
import { settingsTabs, type SettingsTab } from "@/lib/navigation"
import { notificationActions } from "@/lib/notification-store"
import { saveSettings, useCurrentUser, useSettings } from "@/lib/settings-store"
import { cn } from "@/lib/utils"

import { ConnectedTab, NotificationsTab } from "./settings-integrations"
import { GeneralTab, ProfileTab } from "./settings-general"
import { SecurityTab } from "./settings-security"
import { SettingsRow } from "./settings-parts"

const tabIcon: Record<SettingsTab, LucideIcon> = {
  general: Globe,
  profile: UserRound,
  security: ShieldCheck,
  notifications: Bell,
  "connected-accounts": Link2,
  privacy: Building2,
  appearance: Palette,
}

const tabDescription: Record<SettingsTab, string> = {
  general: "Language, currency, time zone and formats.",
  profile: "Your photo, name and contact details.",
  security: "Password, two-factor sign-in and sessions.",
  notifications: "What reaches you, and how.",
  "connected-accounts": "Banks and wallets that sync into Meridian.",
  privacy: "Your data, sharing and the danger zone.",
  appearance: "The same controls as the Appearance panel.",
}

/** Settings (§12.22): a sticky tab list [3] beside the tab's cards [9]; each tab is its own route (/settings/<tab>). */
export function SettingsPage({ tab }: { tab: SettingsTab }) {
  const href = useWorkspaceHref()
  const user = useCurrentUser()
  const { entityId } = useWorkspace()
  const current = settingsTabs.find((candidate) => candidate.slug === tab)!

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      <PageHeader title="Settings" description="Manage your workspace, profile and security." className="mb-1" />
      <div className="grid items-start gap-4 lg:grid-cols-12 xl:gap-5">
        <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-20 lg:col-span-3">
          <Link
            href={href("/settings/profile")}
            className="flex items-center gap-3 rounded-xl border p-4 shadow-xs inset-shadow-highlight transition-shadow duration-(--dur-fast) surface-hero hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none max-lg:hidden"
            data-slot="settings-profile"
          >
            <UserAvatar className="size-11 rounded-xl text-body-strong" />
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-body-strong">{user.name}</span>
              <span className="truncate text-caption text-muted-foreground">
                {user.role} · {entityById(entityId).shortName}
              </span>
            </span>
          </Link>
          <nav aria-label="Settings" className="-mx-1 overflow-x-auto px-1 max-lg:pb-1">
            <ul className="flex gap-1 lg:flex-col">
              {settingsTabs.map((item) => {
                const Icon = tabIcon[item.slug]
                const active = item.slug === tab
                return (
                  <li key={item.slug} className="shrink-0">
                    <Link
                      href={href(`/settings/${item.slug}`)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex h-9 items-center gap-2.5 rounded-lg px-3 text-body whitespace-nowrap transition-colors duration-(--dur-fast) focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                        active ? "bg-primary-soft text-primary-soft-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
                      )}
                    >
                      <Icon aria-hidden strokeWidth={1.75} className="size-4.5 shrink-0" />
                      {item.title}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
        </aside>
        <section aria-labelledby="settings-tab-heading" className="flex min-w-0 flex-col gap-4 lg:col-span-9 xl:gap-5">
          <div className="flex flex-col gap-0.5">
            <h2 id="settings-tab-heading" className="text-h2">
              {current.title}
            </h2>
            <p className="text-small text-muted-foreground">{tabDescription[tab]}</p>
          </div>
          {tab === "general" && <GeneralTab />}
          {tab === "profile" && <ProfileTab />}
          {tab === "security" && <SecurityTab />}
          {tab === "notifications" && <NotificationsTab />}
          {tab === "connected-accounts" && <ConnectedTab />}
          {tab === "privacy" && <PrivacyTab />}
          {tab === "appearance" && <AppearanceTab />}
        </section>
      </div>
    </div>
  )
}

function AppearanceTab() {
  const { reset } = useThemeCustomizer()
  return (
    <SectionCard
      title="Theme and layout"
      description="Saved on this device, applied at once. The Appearance panel in the header shows the same choices."
      actions={
        <Button variant="ghost" size="sm" onClick={reset}>
          Reset
        </Button>
      }
      data-slot="settings-appearance"
    >
      <div className="columns-1 gap-8 md:columns-2 [&>section]:mb-6 [&>section]:break-inside-avoid [&>section:last-child]:mb-0">
        <AppearanceControls />
      </div>
    </SectionCard>
  )
}

/** Privacy & data: export, sharing, the danger zone (type-to-confirm) and third-party apps. */
function PrivacyTab() {
  const { entityId } = useWorkspace()
  const settings = useSettings()
  const [format, setFormat] = React.useState(settings.privacy.exportFormat)
  const [clearing, setClearing] = React.useState<"transactions" | "notifications" | null>(null)

  function exportData() {
    const data = getEntityData(entityId)
    const day = workspaceDay(today())
    if (format === "csv") {
      downloadCsv(
        csvFileName(`${entityById(entityId).shortName} transactions`, day),
        ["Date", "Counterparty", "Description", "Category", "Amount", "Currency", "Status"],
        data.transactions.map((row) => [row.date, row.merchant, row.description, categoryById(row.categoryId).name, row.amount, row.currency, row.status]),
      )
    } else {
      const payload = { exportedOn: day, entity: entityById(entityId).name, settings, accounts: data.accounts, invoices: data.invoices, loans: data.loans, policies: data.policies, transactions: data.transactions }
      downloadFile(`meridian-${entityId}-${day}.json`, JSON.stringify(payload, null, 2), "application/json")
    }
    void saveSettings("privacy", { ...settings.privacy, exportFormat: format })
    toast("Your data is downloading", { description: format === "csv" ? `${formatNumber(data.transactions.length)} transactions as CSV` : "Accounts, invoices, loans, policies and transactions as JSON" })
  }

  return (
    <>
      <SectionCard title="Your data">
        <SettingsRow label="Export my data" description="Everything this entity holds, as a file." htmlFor="export-format">
          <div className="flex gap-2">
            <Select value={format} onValueChange={(value) => setFormat(value as typeof format)}>
              <SelectTrigger id="export-format" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="csv">CSV (transactions)</SelectItem>
                <SelectItem value="json">JSON (everything)</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="secondary" onClick={exportData}>
              <Download strokeWidth={1.75} />
              Export
            </Button>
          </div>
        </SettingsRow>
        <SettingsRow label="Data sharing" description="Share anonymised usage with the product team to improve Meridian." htmlFor="data-sharing">
          <Switch
            id="data-sharing"
            className="md:self-end"
            checked={settings.privacy.dataSharing}
            onCheckedChange={(on) => {
              const undo = saveSettings("privacy", { ...settings.privacy, dataSharing: on })
              toast(on ? "Data sharing on" : "Data sharing off", { action: { label: "Undo", onClick: undo } })
            }}
          />
        </SettingsRow>
      </SectionCard>

      <SectionCard title="Third-party apps" description="Apps you've allowed to read this workspace.">
        <EmptyState title="No third-party apps connected" description="Apps you authorise through the API appear here, with what they can read." className="py-6" />
      </SectionCard>

      <section aria-labelledby="danger-zone" className="flex flex-col gap-4 rounded-xl border border-negative/30 bg-card p-card shadow-xs" data-slot="danger-zone">
        <div className="flex flex-col gap-0.5">
          <h3 id="danger-zone" className="text-card-title text-negative-text">
            Danger zone
          </h3>
          <p className="text-small text-muted-foreground">These can&apos;t be taken back once you leave the page.</p>
        </div>
        <SettingsRow label="Clear transaction history" description="Removes every transaction of this entity. Balances stay as they are today.">
          <Button variant="destructive" className="md:self-end" onClick={() => setClearing("transactions")}>
            <Trash2 strokeWidth={1.75} />
            Clear history
          </Button>
        </SettingsRow>
        <SettingsRow label="Clear notification history" description="Empties the notification centre, approvals included.">
          <Button variant="destructive" className="md:self-end" onClick={() => setClearing("notifications")}>
            <Trash2 strokeWidth={1.75} />
            Clear notifications
          </Button>
        </SettingsRow>
      </section>

      <ConfirmDialog
        open={Boolean(clearing)}
        onOpenChange={(open) => !open && setClearing(null)}
        title={clearing === "transactions" ? "Clear the transaction history?" : "Clear the notification history?"}
        description={clearing === "transactions" ? `Every transaction of ${entityById(entityId).name} is removed. Type DELETE to confirm.` : "Every notification is removed. Type DELETE to confirm."}
        confirmText="DELETE"
        confirmLabel={clearing === "transactions" ? "Clear history" : "Clear notifications"}
        onConfirm={() => {
          const undo = clearing === "transactions" ? dataActions.clearTransactionHistory(entityId) : notificationActions.clearAll()
          toast(clearing === "transactions" ? "Transaction history cleared" : "Notifications cleared", { action: { label: "Undo", onClick: undo } })
          setClearing(null)
        }}
      />
    </>
  )
}
