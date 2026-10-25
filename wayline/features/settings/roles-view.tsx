"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { ArrowRight, KeyRound, Lock, RotateCcw, ShieldCheck, Users } from "lucide-react"
import { toast } from "sonner"
import { UserAvatar } from "@/components/shell/user-menu"
import { InlineAlert } from "@/components/system/states"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useSettings } from "@/lib/settings"
import { useUi } from "@/lib/ui-store"
import { PERMISSION_RESOURCES, ROLES } from "@/lib/data/seed/catalog"
import { isRevokedInvite, logSettingChange } from "@/lib/api-network"
import type { RoleId } from "@/lib/domain/types"
import { ACTIONS, MatrixLegend, ROLE_IDS, RoleMatrix, countRights, isLocked, restoreDefaults } from "./permission-matrix"
import { Gated, useSettingsAccess, useSettingsCrumbs } from "./shared"

export function RolesSettings() {
  useSettingsCrumbs("roles")
  const db = useDb()
  const f = useFormat()
  const permissions = useSettings((s) => s.permissions)
  const [editing, setEditing] = useState<RoleId | null>(null)
  const members = useMemo(() => {
    const m = new Map<RoleId, typeof db.users>()
    for (const u of db.users) if (!isRevokedInvite(u)) m.set(u.role, [...(m.get(u.role) ?? []), u])
    return m
  }, [db])

  return (
    <div className="flex flex-col gap-[var(--gutter)]">
      <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
        {ROLE_IDS.map((r) => {
          const list = members.get(r) ?? []
          const rights = countRights(permissions[r])
          const full = PERMISSION_RESOURCES.filter((res) => ACTIONS.every((a) => permissions[r][res][a.id])).length
          const readOnly = PERMISSION_RESOURCES.filter((res) => permissions[r][res].read && !permissions[r][res].write && !permissions[r][res].create && !permissions[r][res].delete).length
          const none = PERMISSION_RESOURCES.filter((res) => !permissions[r][res].read).length
          const partial = PERMISSION_RESOURCES.length - full - readOnly - none
          return (
            <article key={r} className="flex flex-col gap-4 rounded-[var(--radius)] border bg-surface p-[var(--card-p)] shadow-card">
              <header className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="flex items-center gap-2 text-[15px] font-semibold">
                    {isLocked(r) ? <Lock className="size-4 text-muted-foreground" /> : <ShieldCheck className="size-4 text-muted-foreground" />}
                    {ROLES[r].label}
                  </h3>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">{ROLES[r].description}</p>
                </div>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span tabIndex={0} className="num shrink-0 rounded-full bg-surface-sunken px-2 py-0.5 text-[12px]">
                      {rights.on}/{rights.total}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>
                    {rights.on} of {rights.total} rights across {PERMISSION_RESOURCES.length} areas
                  </TooltipContent>
                </Tooltip>
              </header>

              <div className="h-1.5 overflow-hidden rounded-full bg-surface-sunken" role="img" aria-label={`${Math.round((rights.on / rights.total) * 100)}% of rights granted`}>
                <div className="h-full rounded-full bg-signal transition-[width] duration-500" style={{ width: `${(rights.on / rights.total) * 100}%` }} />
              </div>

              <dl className="grid grid-cols-4 gap-1.5 text-[12px]" aria-label={`Access across ${PERMISSION_RESOURCES.length} areas`}>
                {[
                  ["Full", full],
                  ["Can edit", partial],
                  ["Read only", readOnly],
                  ["None", none],
                ].map(([k, v]) => (
                  <div key={k as string} className="rounded-[10px] bg-surface-sunken px-2 py-2">
                    <dt className="truncate text-muted-foreground">{k}</dt>
                    <dd className="num text-[15px] font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>

              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center">
                  {list.length === 0 ? (
                    <span className="text-[12.5px] text-muted-foreground">No members yet</span>
                  ) : (
                    <>
                      <div className="flex -space-x-2 rtl:space-x-reverse">
                        {list.slice(0, 5).map((u) => (
                          <Tooltip key={u.id}>
                            <TooltipTrigger asChild>
                              <Link href={`/settings/team?user=${u.id}`} className="rounded-full ring-2 ring-surface" aria-label={u.name}>
                                <UserAvatar name={u.name} hue={u.hue} size={28} />
                              </Link>
                            </TooltipTrigger>
                            <TooltipContent>
                              {u.name} · {u.status === "invited" ? "invited" : u.title}
                            </TooltipContent>
                          </Tooltip>
                        ))}
                      </div>
                      <span className="ms-2.5 text-[12.5px] text-muted-foreground">
                        <span className="num">{f.number(list.length)}</span> member{list.length === 1 ? "" : "s"}
                        {list.length > 5 && <span className="num"> · +{list.length - 5}</span>}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="mt-auto flex flex-wrap gap-2 border-t pt-3">
                <Button variant="outline" size="sm" className="max-sm:h-10" asChild>
                  <Link href={`/settings/team?role=${r}`}>
                    <Users /> View members
                  </Link>
                </Button>
                <Button size="sm" variant={isLocked(r) ? "ghost" : "secondary"} className="max-sm:h-10" onClick={() => setEditing(r)}>
                  <KeyRound /> {isLocked(r) ? "View permissions" : "Edit permissions"}
                </Button>
              </div>
            </article>
          )
        })}
      </div>

      <InlineAlert tone="info" title="Roles are enforced everywhere">
        Actions a role can&apos;t take stay visible but disabled, with the reason on hover. Try it with “Sign in as…” in the user menu, or compare roles side by side on{" "}
        <Link href="/settings/permissions" className="font-medium text-signal-ink hover:underline">
          Permissions <ArrowRight className="inline size-3.5 rtl:-scale-x-100" />
        </Link>
      </InlineAlert>

      <RoleEditor role={editing} onClose={() => setEditing(null)} />
    </div>
  )
}

function RoleEditor({ role, onClose }: { role: RoleId | null; onClose: () => void }) {
  const dir = useUi((s) => s.dir)
  const { canWrite, reason } = useSettingsAccess()
  const permissions = useSettings((s) => s.permissions)
  const rights = role ? countRights(permissions[role]) : null
  return (
    <Sheet open={!!role} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side={dir === "rtl" ? "left" : "right"} className="w-full gap-0 p-0 sm:max-w-[520px]">
        {role && (
          <>
            <SheetHeader className="border-b px-5 py-4">
              <SheetTitle className="flex items-center gap-2">
                {isLocked(role) && <Lock className="size-4 text-muted-foreground" />} {ROLES[role].label} permissions
              </SheetTitle>
              <SheetDescription>{ROLES[role].description}</SheetDescription>
              {rights && (
                <p className="num text-[12px] text-muted-foreground">
                  {rights.on} of {rights.total} rights granted
                </p>
              )}
            </SheetHeader>
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {isLocked(role) ? (
                <InlineAlert tone="info" title="Admin is locked to full access">
                  Every workspace needs someone who can manage settings, roles and billing, so the Admin role can&apos;t be narrowed.
                </InlineAlert>
              ) : (
                <p className="text-[12.5px] text-muted-foreground">Changes apply immediately to everyone with this role. Granting Write, Create or Delete also grants Read; removing Read removes the rest.</p>
              )}
              <MatrixLegend />
              <div className="max-sm:hidden">
                <RoleMatrix role={role} disabled={!canWrite} reason={reason} />
              </div>
              <div className="sm:hidden">
                <RoleMatrix role={role} disabled={!canWrite} reason={reason} large />
              </div>
            </div>
            {!isLocked(role) && (
              <SheetFooter className="flex-row justify-between border-t px-5 py-3">
                <Gated allowed={canWrite} reason={reason}>
                  <Button
                    variant="ghost"
                    disabled={!canWrite}
                    onClick={() => {
                      const n = restoreDefaults([role])
                      if (n) logSettingChange(`${ROLES[role].label} permissions`, `${n} customised`, "Defaults")
                      toast.success(n ? `${ROLES[role].label} restored to defaults` : "Already on defaults", { description: n ? `${n} right${n === 1 ? "" : "s"} changed back.` : undefined })
                    }}
                  >
                    <RotateCcw /> Restore defaults
                  </Button>
                </Gated>
                <Button onClick={onClose}>Done</Button>
              </SheetFooter>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

