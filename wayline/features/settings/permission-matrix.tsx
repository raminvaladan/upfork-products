"use client"

import { Check, Lock } from "lucide-react"
import { cn } from "@/lib/utils"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useSettings } from "@/lib/settings"
import { DEFAULT_PERMISSIONS, PERMISSION_RESOURCES, ROLES, type Action, type PermissionResource } from "@/lib/data/seed/catalog"
import { logPermissionChange } from "@/lib/api-network"
import type { RoleId } from "@/lib/domain/types"

export const ACTIONS: Array<{ id: Action; short: string; label: string; hint: string }> = [
  { id: "read", short: "R", label: "Read", hint: "See records and reports" },
  { id: "write", short: "W", label: "Write", hint: "Change existing records" },
  { id: "create", short: "C", label: "Create", hint: "Add new records" },
  { id: "delete", short: "D", label: "Delete", hint: "Cancel or remove records" },
]

export const RESOURCE_HINT: Record<PermissionResource, string> = {
  Orders: "Client orders, holds and cancellations",
  Shipments: "Shipments, proof of delivery and failed attempts",
  Routes: "Route planning and dispatch",
  Vehicles: "Fleet records, documents and maintenance",
  Drivers: "Driver records, documents and shifts",
  Products: "Catalogue, prices and reorder points",
  "Stock ledger": "Stock movements and reconciliation",
  "Purchase orders": "Supplier orders and receiving",
  Transfers: "Stock moved between warehouses",
  Adjustments: "Corrections to on-hand stock",
  Warehouses: "Sites, docks and floor plans",
  "Clients & suppliers": "Accounts, contacts and documents",
  Reports: "Reports, exports and schedules",
  Settings: "Workspace settings, team and roles",
}

export const ROLE_IDS = Object.keys(ROLES) as RoleId[]
export const isLocked = (role: RoleId) => role === "admin"

/** Toggles one right, keeping them coherent: anything beyond Read needs Read; removing Read removes the rest. */
export function setRight(role: RoleId, resource: PermissionResource, action: Action, value: boolean) {
  if (isLocked(role)) return
  const { permissions, setPermission } = useSettings.getState()
  const cur = permissions[role][resource]
  setPermission(role, resource, action, value)
  if (action === "read" && !value) for (const a of ["write", "create", "delete"] as Action[]) if (cur[a]) setPermission(role, resource, a, false)
  if (action !== "read" && value && !cur.read) setPermission(role, resource, "read", true)
  logPermissionChange(role, resource, ACTIONS.find((a) => a.id === action)!.label.toLowerCase(), value)
}

/** Restores DEFAULT_PERMISSIONS for one role (or every role). Returns how many rights changed. */
export function restoreDefaults(roles: RoleId[] = ROLE_IDS) {
  const { permissions, setPermission } = useSettings.getState()
  let changed = 0
  for (const r of roles)
    for (const res of PERMISSION_RESOURCES)
      for (const a of ACTIONS) {
        const def = DEFAULT_PERMISSIONS[r][res][a.id]
        if (permissions[r][res][a.id] !== def) {
          setPermission(r, res, a.id, def)
          changed++
        }
      }
  return changed
}

export function countRights(p: Record<PermissionResource, Record<Action, boolean>>) {
  let on = 0
  for (const res of PERMISSION_RESOURCES) for (const a of ACTIONS) if (p[res][a.id]) on++
  return { on, total: PERMISSION_RESOURCES.length * ACTIONS.length }
}

/** One R/W/C/D toggle: filled when allowed, outlined when not; never colour-only (letter + check + label). */
export function RightToggle({
  role,
  resource,
  action,
  value,
  disabled,
  reason,
  large,
  highlight,
}: {
  role: RoleId
  resource: PermissionResource
  action: (typeof ACTIONS)[number]
  value: boolean
  disabled?: boolean
  reason?: string | null
  large?: boolean
  highlight?: boolean
}) {
  const locked = isLocked(role)
  const label = `${action.label} ${resource} for ${ROLES[role].label}: ${value ? "allowed" : "not allowed"}`
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-pressed={value}
          aria-label={label}
          aria-disabled={disabled || locked || undefined}
          onClick={() => !(disabled || locked) && setRight(role, resource, action.id, !value)}
          className={cn(
            "relative inline-flex shrink-0 items-center justify-center rounded-[7px] border num text-[11px] font-semibold transition-colors",
            large ? "size-11 text-[13px]" : "size-7",
            value ? "border-signal-ink/40 bg-signal text-on-signal" : "border-dashed border-border-strong bg-transparent text-faint-foreground",
            !(disabled || locked) && (value ? "hover:brightness-95" : "hover:border-signal-ink hover:text-foreground"),
            (disabled || locked) && "cursor-not-allowed",
            locked && "opacity-80",
            highlight && "ring-2 ring-warning-line ring-offset-1 ring-offset-surface",
          )}
        >
          {action.short}
          {value && <Check className="absolute -end-1 -top-1 size-2.5 rounded-full bg-surface text-signal-ink" strokeWidth={4} aria-hidden />}
        </button>
      </TooltipTrigger>
      <TooltipContent>
        {locked ? "Admins always have full access." : disabled ? reason ?? "Your role can't change permissions." : `${action.label}: ${action.hint}`}
      </TooltipContent>
    </Tooltip>
  )
}

/** The four toggles for one role × resource. */
export function RightsCell({ role, resource, disabled, reason, large, diff }: { role: RoleId; resource: PermissionResource; disabled?: boolean; reason?: string | null; large?: boolean; diff?: Set<Action> }) {
  const p = useSettings((s) => s.permissions[role][resource])
  return (
    <div className={cn("flex items-center", large ? "gap-2" : "gap-1")} role="group" aria-label={`${resource} — ${ROLES[role].label}`}>
      {ACTIONS.map((a) => (
        <RightToggle key={a.id} role={role} resource={resource} action={a} value={p[a.id]} disabled={disabled} reason={reason} large={large} highlight={diff?.has(a.id)} />
      ))}
    </div>
  )
}

/** One role's matrix as a list: resource rows with their four toggles (role editor and phones). */
export function RoleMatrix({ role, disabled, reason, large }: { role: RoleId; disabled?: boolean; reason?: string | null; large?: boolean }) {
  return (
    <ul className="divide-y rounded-[12px] border">
      {PERMISSION_RESOURCES.map((res) => (
        <li key={res} className="flex items-center justify-between gap-3 px-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium">{res}</p>
            <p className="truncate text-[12px] text-muted-foreground">{RESOURCE_HINT[res]}</p>
          </div>
          <RightsCell role={role} resource={res} disabled={disabled} reason={reason} large={large} />
        </li>
      ))}
    </ul>
  )
}

export function MatrixLegend({ className }: { className?: string }) {
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 text-[12.5px] text-muted-foreground", className)} aria-label="Legend">
      {ACTIONS.map((a) => (
        <li key={a.id} className="flex items-center gap-1.5">
          <span className="inline-flex size-5 items-center justify-center rounded-[5px] bg-signal num text-[10px] font-semibold text-on-signal">{a.short}</span>
          {a.label}
          <span className="hidden text-faint-foreground sm:inline">— {a.hint.toLowerCase()}</span>
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <span className="inline-flex size-5 items-center justify-center rounded-[5px] border border-dashed border-border-strong num text-[10px] text-faint-foreground">R</span>
        Not allowed
      </li>
      <li className="flex items-center gap-1.5">
        <Lock className="size-3.5" /> Locked
      </li>
    </ul>
  )
}
