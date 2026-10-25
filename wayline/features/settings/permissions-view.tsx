"use client"

import { useMemo, useState } from "react"
import { GitCompareArrows, Lock, PencilLine, RotateCcw, UserCog } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Card } from "@/components/system/page"
import { InlineAlert } from "@/components/system/states"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { useDb } from "@/lib/data/store"
import { useSettings } from "@/lib/settings"
import { PERMISSION_RESOURCES, ROLES, type Action, type PermissionResource } from "@/lib/data/seed/catalog"
import { isRevokedInvite, logSettingChange } from "@/lib/api-network"
import type { RoleId } from "@/lib/domain/types"
import { ACTIONS, MatrixLegend, RESOURCE_HINT, ROLE_IDS, RightsCell, RoleMatrix, isLocked, restoreDefaults } from "./permission-matrix"
import { Gated, Segmented, useSettingsAccess, useSettingsCrumbs } from "./shared"

export function PermissionsSettings() {
  useSettingsCrumbs("permissions")
  const db = useDb()
  const permissions = useSettings((s) => s.permissions)
  const { canWrite, reason } = useSettingsAccess()
  const [mode, setMode] = useState<"edit" | "compare">("edit")
  const [compare, setCompare] = useState<RoleId[]>(["dispatcher", "warehouse"])
  const [diffOnly, setDiffOnly] = useState(false)
  const [phoneRole, setPhoneRole] = useState<RoleId>("dispatcher")
  const counts = useMemo(() => {
    const m = new Map<RoleId, number>()
    for (const u of db.users) if (!isRevokedInvite(u)) m.set(u.role, (m.get(u.role) ?? 0) + 1)
    return m
  }, [db])

  const roles = mode === "compare" ? ROLE_IDS.filter((r) => compare.includes(r)) : ROLE_IDS
  const diffs = useMemo(() => {
    const m = new Map<PermissionResource, Set<Action>>()
    if (mode !== "compare" || compare.length < 2) return m
    for (const res of PERMISSION_RESOURCES) {
      const set = new Set<Action>()
      for (const a of ACTIONS) if (new Set(compare.map((r) => permissions[r][res][a.id])).size > 1) set.add(a.id)
      if (set.size) m.set(res, set)
    }
    return m
  }, [mode, compare, permissions])
  const diffCount = [...diffs.values()].reduce((a, s) => a + s.size, 0)
  const resources = mode === "compare" && diffOnly ? PERMISSION_RESOURCES.filter((r) => diffs.has(r)) : PERMISSION_RESOURCES
  const editReason = mode === "compare" ? "Switch to Edit to change rights." : reason

  const toggleCompare = (r: RoleId) =>
    setCompare((list) => {
      if (list.includes(r)) return list.length <= 2 ? list : list.filter((x) => x !== r)
      return list.length >= 3 ? [...list.slice(1), r] : [...list, r]
    })

  return (
    <div className="flex flex-col gap-[var(--gutter)]">
      <InlineAlert tone="info" title="Permissions are enforced across the app">
        A role without a right sees the action disabled with the reason — never a broken page. Switch roles with <span className="font-medium text-foreground">“Sign in as…”</span> in the user menu to try it, for example as a Viewer on Orders.
      </InlineAlert>

      <Card
        flush
        title="Permission matrix"
        description={mode === "compare" ? (compare.length >= 2 ? `${diffCount} difference${diffCount === 1 ? "" : "s"} across ${diffs.size} area${diffs.size === 1 ? "" : "s"}` : "Pick at least two roles to compare.") : `${ROLE_IDS.length} roles × ${PERMISSION_RESOURCES.length} areas. Admin is locked to full access.`}
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Segmented
              label="Matrix mode"
              value={mode}
              onChange={setMode}
              options={[
                { value: "edit", label: <><PencilLine className="size-3.5" /> Edit</> },
                { value: "compare", label: <><GitCompareArrows className="size-3.5" /> Compare</> },
              ]}
            />
            <AlertDialog>
              <Gated allowed={canWrite} reason={reason}>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="sm" className="h-9" disabled={!canWrite}>
                    <RotateCcw /> <span className="max-sm:sr-only">Reset to defaults</span>
                  </Button>
                </AlertDialogTrigger>
              </Gated>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset every role to its default rights?</AlertDialogTitle>
                  <AlertDialogDescription>Custom changes to all roles are undone. People keep their roles; only what each role can do changes.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      const n = restoreDefaults()
                      if (n) logSettingChange("Role permissions", `${n} customised`, "Defaults")
                      toast.success(n ? "Permissions reset to defaults" : "Permissions were already on defaults", { description: n ? `${n} right${n === 1 ? "" : "s"} changed back.` : undefined })
                    }}
                  >
                    Reset permissions
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        }
      >
        <div className="space-y-3 border-t px-[var(--card-p)] py-3">
          {mode === "compare" && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12.5px] text-muted-foreground">Compare</span>
              {ROLE_IDS.map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={compare.includes(r)}
                  onClick={() => toggleCompare(r)}
                  className={cn("h-8 rounded-full border px-3 text-[12.5px] font-medium transition-colors max-sm:h-10", compare.includes(r) ? "border-signal-ink bg-signal text-on-signal" : "text-muted-foreground hover:text-foreground")}
                >
                  {ROLES[r].label}
                </button>
              ))}
              <label className="ms-auto flex min-h-8 items-center gap-2 text-[12.5px]">
                <Checkbox checked={diffOnly} onCheckedChange={(v) => setDiffOnly(!!v)} /> Differences only
              </label>
            </div>
          )}
          <MatrixLegend />
        </div>

        {/* Tablet and desktop: the full grid with a sticky header and resource column. */}
        <div className="relative hidden max-h-[70vh] overflow-auto border-t md:block">
          <table className="w-full border-separate border-spacing-0 text-[13px]">
            <thead className="sticky top-0 z-[3]">
              <tr>
                <th scope="col" className="sticky start-0 z-[2] min-w-[220px] border-b bg-surface-sunken px-[var(--card-p)] py-2.5 text-start text-[12px] font-medium text-muted-foreground">
                  Area
                </th>
                {roles.map((r) => (
                  <th key={r} scope="col" className="min-w-[156px] border-b bg-surface-sunken px-3 py-2.5 text-start text-[12px] font-medium whitespace-nowrap">
                    <span className="flex items-center gap-1.5 text-foreground">
                      {isLocked(r) && <Lock className="size-3.5 text-muted-foreground" />}
                      {ROLES[r].label}
                    </span>
                    <span className="num block text-[11px] font-normal text-faint-foreground">
                      {counts.get(r) ?? 0} member{(counts.get(r) ?? 0) === 1 ? "" : "s"}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {resources.map((res) => {
                const d = diffs.get(res)
                return (
                  <tr key={res} className="group">
                    <th scope="row" className={cn("sticky start-0 z-[1] border-b bg-surface px-[var(--card-p)] py-2.5 text-start font-normal shadow-[inset_-1px_0_0_var(--border)] group-last:border-b-0", d && "bg-[color-mix(in_oklch,var(--warning-line)_8%,var(--surface))]")}>
                      <span className="block font-medium">{res}</span>
                      <span className="block text-[12px] text-muted-foreground">{RESOURCE_HINT[res]}</span>
                    </th>
                    {roles.map((r) => (
                      <td key={r} className={cn("border-b px-3 py-2.5 group-last:border-b-0", d && "bg-[color-mix(in_oklch,var(--warning-line)_5%,var(--surface))]")}>
                        <RightsCell role={r} resource={res} disabled={!canWrite || mode === "compare"} reason={editReason} diff={d} />
                      </td>
                    ))}
                  </tr>
                )
              })}
              {resources.length === 0 && (
                <tr>
                  <td colSpan={roles.length + 1} className="px-[var(--card-p)] py-10 text-center text-[13px] text-muted-foreground">
                    These roles have identical rights.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Phones: one role at a time with full-size toggles; comparison as stacked rows. */}
        <div className="border-t p-[var(--card-p)] md:hidden">
          {mode === "edit" ? (
            <div className="space-y-3">
              <Select value={phoneRole} onValueChange={(v) => setPhoneRole(v as RoleId)}>
                <SelectTrigger aria-label="Role" className="h-11 w-full">
                  <UserCog className="size-4" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLE_IDS.map((r) => (
                    <SelectItem key={r} value={r}>
                      {ROLES[r].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <RoleMatrix role={phoneRole} disabled={!canWrite} reason={reason} large />
            </div>
          ) : (
            <ul className="divide-y rounded-[12px] border">
              {resources.map((res) => (
                <li key={res} className={cn("space-y-2 px-3 py-3", diffs.has(res) && "bg-[color-mix(in_oklch,var(--warning-line)_6%,transparent)]")}>
                  <p className="text-[13px] font-medium">{res}</p>
                  {roles.map((r) => (
                    <div key={r} className="flex items-center justify-between gap-3">
                      <span className="text-[12.5px] text-muted-foreground">{ROLES[r].label}</span>
                      <RightsCell role={r} resource={res} disabled reason={editReason} diff={diffs.get(res)} />
                    </div>
                  ))}
                </li>
              ))}
              {resources.length === 0 && <li className="px-3 py-8 text-center text-[13px] text-muted-foreground">These roles have identical rights.</li>}
            </ul>
          )}
        </div>
      </Card>
    </div>
  )
}
