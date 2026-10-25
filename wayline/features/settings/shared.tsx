"use client"

import { useSyncExternalStore } from "react"
import { Ban, CircleCheck, Mail, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { Shimmer } from "@/components/system/states"
import { Badge } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { useCrumbs } from "@/components/system/page"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useCan, useSettings } from "@/lib/settings"
import { ROLES } from "@/lib/data/seed/catalog"
import { typeOfId } from "@/lib/domain/ids"
import type { EntityType, User } from "@/lib/domain/types"
import type { StatusDef } from "@/lib/domain/status"
import { SETTINGS_SECTIONS } from "./sections"

/** True after the first client render (for state that only exists in this browser). */
export function useMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
}

/** Breadcrumbs for a settings section. */
export function useSettingsCrumbs(id: string) {
  const s = SETTINGS_SECTIONS.find((x) => x.id === id)
  useCrumbs([{ label: "Settings", href: "/settings/general" }, { label: s?.label ?? id }])
}

/** Can the signed-in role change settings? Read-only roles still see them, with the reason. */
export function useSettingsAccess() {
  const canWrite = useCan("Settings", "write")
  const canRead = useCan("Settings", "read")
  const role = useSettings((s) => s.role)
  const label = ROLES[role].label
  const reason = canWrite ? null : `Your role (${label}) can't change settings. Sign in as an admin from the user menu to edit.`
  return { canWrite, canRead, role, roleLabel: label, reason }
}

/** Wraps a control that the current role can't use: still visible, disabled, with the reason on hover/focus. */
export function Gated({ allowed, reason, children, className }: { allowed: boolean; reason?: string | null; children: React.ReactNode; className?: string }) {
  if (allowed) return <>{children}</>
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className={cn("inline-flex cursor-not-allowed", className)}>
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-64">{reason ?? "Your role can't do this."}</TooltipContent>
    </Tooltip>
  )
}

/** Label + description on the start side, control on the end side; stacks on phones. */
export function SettingRow({ label, description, htmlFor, children, className }: { label: React.ReactNode; description?: React.ReactNode; htmlFor?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6", className)}>
      <div className="min-w-0">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="text-[13px] font-medium">
            {label}
          </label>
        ) : (
          <p className="text-[13px] font-medium">{label}</p>
        )}
        {description && <p className="text-[12.5px] text-muted-foreground">{description}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:justify-end">{children}</div>
    </div>
  )
}

/** Small segmented radio control (themed; never a native select). */
export function Segmented<T extends string>({ value, options, onChange, label, disabled, className }: { value: T; options: Array<{ value: T; label: React.ReactNode }>; onChange: (v: T) => void; label: string; disabled?: boolean; className?: string }) {
  return (
    <div role="radiogroup" aria-label={label} aria-disabled={disabled || undefined} className={cn("inline-grid auto-cols-fr grid-flow-col gap-1 rounded-[10px] border bg-surface-sunken p-1", disabled && "opacity-60", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          disabled={disabled}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex h-8 min-w-12 items-center justify-center gap-1.5 rounded-[7px] px-2.5 text-[12.5px] font-medium whitespace-nowrap transition-colors max-sm:h-10 disabled:cursor-not-allowed",
            value === o.value ? "bg-surface text-foreground shadow-card hairline" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Content-shaped skeleton for a settings page (the layout already draws the header and navigation). */
export function SettingsSkeleton({ cards = 2 }: { cards?: number }) {
  return (
    <div className="flex flex-col gap-[var(--gutter)]" aria-busy="true" aria-label="Loading">
      {Array.from({ length: cards }, (_, i) => (
        <div key={i} className="rounded-[var(--radius)] border bg-surface p-5">
          <Shimmer className="h-4 w-40" />
          <Shimmer className="mt-2 h-3.5 w-72 max-w-full" />
          <div className="mt-5 space-y-4">
            {Array.from({ length: 4 }, (_, j) => (
              <div key={j} className="flex items-center justify-between gap-4">
                <Shimmer className="h-4 w-48" />
                <Shimmer className="h-9 w-40" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// ── People ─────────────────────────────────────────────────────────────────────────────────────────────────
export const USER_STATUS: Record<User["status"], StatusDef> = {
  active: { label: "Active", family: "success", icon: CircleCheck, hint: "Can sign in" },
  invited: { label: "Invited", family: "planned", icon: Mail, hint: "Invite sent; hasn't signed in yet" },
  suspended: { label: "Suspended", family: "neutral", icon: Ban, hint: "Can't sign in; history is kept" },
}

export function UserStatusBadge({ status, className }: { status: User["status"]; className?: string }) {
  return <Badge def={USER_STATUS[status]} className={className} />
}

/** A chip with icon + label for statuses that have no shared vocabulary (billing, integrations). */
export function Chip({ family, icon, label, hint }: { family: StatusDef["family"]; icon: LucideIcon; label: string; hint?: string }) {
  return <Badge def={{ label, family, icon, hint: hint ?? label }} />
}

export const scopeLabel = (w: User["warehouses"]) => (w === "all" ? "All warehouses" : `${w.length} warehouse${w.length === 1 ? "" : "s"}`)

// ── Links in sentences ─────────────────────────────────────────────────────────────────────────────────────
const ID_PATTERN = /(\b(?:ORD|SHP|DRV|CLI|SUP|USR)-\d+\b|\b(?:RT|PO|TRF|ADJ)-\d{4}-\d+\b|\b(?:TRK|VAN|RFR|BIKE)-\d+\b|\bWH-(?:NY|NJ)-[A-Z]\b|\b[A-Z]{3}-\d{4}\b)/g

/** Resolves an ID's record type, including team members (USR-…), which `typeOfId` doesn't cover. */
export function idType(id: string): EntityType | null {
  if (/^USR-\d+$/.test(id)) return "user"
  return typeOfId(id)
}

/** Turns every canonical ID in a sentence into a link: orders, shipments, routes, POs, transfers, adjustments, vehicles, drivers, clients, suppliers, warehouses, SKUs and team members. */
export function LinkifyAll({ text, users }: { text: string; users?: Map<string, User> }) {
  const parts = text.split(ID_PATTERN)
  return (
    <>
      {parts.map((p, i) => {
        if (i % 2 === 0) return <span key={i}>{p}</span>
        const t = idType(p)
        if (!t) return <span key={i}>{p}</span>
        if (t === "user")
          return (
            <EntityLink key={i} type="user" id={p} preview={false}>
              {users?.get(p)?.name ?? p}
            </EntityLink>
          )
        return <EntityLink key={i} type={t} id={p} preview={false} />
      })}
    </>
  )
}
