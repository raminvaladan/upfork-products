"use client"

import { useMemo, useState } from "react"
import { Ban, Laptop, LogOut, MonitorSmartphone, RotateCw, ShieldCheck, ShieldOff, Smartphone, Tablet, UserCheck, X } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Facts } from "@/components/system/page"
import { EntityLink } from "@/components/system/entity"
import { CopyId } from "@/components/system/detail"
import { UserAvatar } from "@/components/shell/user-menu"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useSettings } from "@/lib/settings"
import { useUi } from "@/lib/ui-store"
import { ROLES } from "@/lib/data/seed/catalog"
import { hashString } from "@/lib/data/seed/rng"
import { resendInvite, revokeInvite, updateUser } from "@/lib/api-network"
import { HOUR, MINUTE } from "@/lib/data/time"
import type { RoleId, User, WarehouseCode } from "@/lib/domain/types"
import { Chip, Gated, LinkifyAll, UserStatusBadge, useSettingsAccess } from "./shared"

const DEVICES = [
  { label: "Desktop browser", icon: Laptop },
  { label: "Wayline mobile app", icon: Smartphone },
  { label: "Tablet browser", icon: Tablet },
  { label: "Laptop browser", icon: MonitorSmartphone },
]

/** Signed-in sessions (mock, deterministic per person). */
function sessionsFor(u: User, cities: string[]) {
  if (u.status !== "active" || !u.lastActiveAt) return []
  const h = hashString(u.id)
  const n = 1 + (h % 3)
  return Array.from({ length: n }, (_, i) => {
    const d = DEVICES[(h >>> (i * 3)) % DEVICES.length]
    return {
      id: `${u.id}-S${i + 1}`,
      device: d.label,
      icon: d.icon,
      place: cities[(h >>> (i * 5)) % cities.length],
      ip: `10.${40 + (h % 20)}.··.··`,
      seen: u.lastActiveAt - i * ((h % 7) + 2) * HOUR - i * 17 * MINUTE,
      current: i === 0,
    }
  })
}

export function UserDrawer({ user, onClose }: { user: User | null; onClose: () => void }) {
  const dir = useUi((s) => s.dir)
  return (
    <Sheet open={!!user} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side={dir === "rtl" ? "left" : "right"} className="w-full gap-0 overflow-y-auto p-0 sm:max-w-[460px]">
        {user && <DrawerBody key={user.id} user={user} />}
      </SheetContent>
    </Sheet>
  )
}

function DrawerBody({ user: u }: { user: User }) {
  const db = useDb()
  const now = useNow(30_000)
  const f = useFormat()
  const me = useSettings((s) => s.userId)
  const { canWrite, reason } = useSettingsAccess()
  const self = u.id === me
  const [editScope, setEditScope] = useState(false)
  const [scope, setScope] = useState<WarehouseCode[] | "all">(u.warehouses)
  const users = useMemo(() => new Map(db.users.map((x) => [x.id, x])), [db])
  const cities = useMemo(() => {
    const codes = u.warehouses === "all" ? db.warehouses.map((w) => w.code) : u.warehouses
    return codes.map((c) => db.warehouses.find((w) => w.code === c)).filter(Boolean).map((w) => `${w!.city}, ${w!.state}`)
  }, [db, u.warehouses])
  const sessions = sessionsFor(u, cities.length ? cities : ["Bronx, NY"])
  const recent = useMemo(() => db.activity.filter((a) => a.actor === u.id).slice(0, 6), [db, u.id])
  const selfReason = "You can't change your own role, scope or status — ask another admin."
  const editable = canWrite && !self

  return (
    <>
      <SheetHeader className="border-b px-5 py-4">
        <div className="flex items-center gap-3 pe-8">
          <UserAvatar name={u.name} hue={u.hue} size={44} />
          <div className="min-w-0">
            <SheetTitle className="truncate">{u.name}</SheetTitle>
            <SheetDescription className="truncate">{u.title}</SheetDescription>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <UserStatusBadge status={u.status} />
          {u.twoFactor ? <Chip family="success" icon={ShieldCheck} label="Two-factor on" /> : <Chip family="warning" icon={ShieldOff} label="Two-factor off" />}
          {self && <span className="micro rounded-full border px-2 py-0.5 text-muted-foreground">You</span>}
        </div>
      </SheetHeader>

      <div className="flex-1 space-y-6 px-5 py-5">
        <section aria-labelledby="ud-account">
          <h3 id="ud-account" className="micro mb-1 text-faint-foreground">
            Account
          </h3>
          <Facts
            rows={[
              ["User ID", <CopyId key="id" id={u.id} />],
              ["Email", <a key="e" href={`mailto:${u.email}`} className="text-signal-ink hover:underline">{u.email}</a>],
              [
                "Role",
                <Gated key="r" allowed={editable} reason={self ? selfReason : reason}>
                  <Select value={u.role} disabled={!editable} onValueChange={(v) => updateUser(u, { role: v as RoleId })}>
                    <SelectTrigger size="sm" aria-label="Role" className="w-48 max-sm:h-10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent align="end">
                      {(Object.keys(ROLES) as RoleId[]).map((r) => (
                        <SelectItem key={r} value={r}>
                          {ROLES[r].label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Gated>,
              ],
              [
                "Last active",
                u.lastActiveAt ? (
                  <Tooltip key="la">
                    <TooltipTrigger asChild>
                      <span tabIndex={0} className="num">
                        {f.relative(u.lastActiveAt, now)}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>{f.dateTime(u.lastActiveAt)}</TooltipContent>
                  </Tooltip>
                ) : (
                  <span key="la" className="text-muted-foreground">Hasn&apos;t signed in yet</span>
                ),
              ],
            ]}
          />
          <p className="mt-2 text-[12px] text-muted-foreground">{ROLES[u.role].description}</p>
        </section>

        <section aria-labelledby="ud-scope">
          <div className="mb-1.5 flex items-center justify-between">
            <h3 id="ud-scope" className="micro text-faint-foreground">
              Warehouse scope
            </h3>
            {!editScope && (
              <Gated allowed={editable} reason={self ? selfReason : reason}>
                <Button variant="ghost" size="xs" disabled={!editable} onClick={() => (setScope(u.warehouses), setEditScope(true))}>
                  Change
                </Button>
              </Gated>
            )}
          </div>
          {!editScope ? (
            u.warehouses === "all" ? (
              <p className="text-[13px]">All warehouses</p>
            ) : (
              <ul className="space-y-1">
                {u.warehouses.map((c) => (
                  <li key={c} className="flex items-center justify-between text-[13px]">
                    <span>{db.warehouses.find((w) => w.code === c)?.name ?? c}</span>
                    <EntityLink type="warehouse" id={c} />
                  </li>
                ))}
              </ul>
            )
          ) : (
            <div className="space-y-2">
              <label className="flex min-h-10 items-center gap-2.5 rounded-[10px] border px-3 text-[13px]">
                <Checkbox checked={scope === "all"} onCheckedChange={(v) => setScope(v ? "all" : [])} /> All warehouses
              </label>
              {scope !== "all" &&
                db.warehouses.map((w) => {
                  const on = scope.includes(w.code)
                  return (
                    <label key={w.code} className={cn("flex min-h-10 items-center gap-2.5 rounded-[10px] border px-3 text-[13px]", on && "border-signal-ink bg-accent")}>
                      <Checkbox checked={on} onCheckedChange={(v) => setScope((s) => (s === "all" ? s : v ? [...s, w.code] : s.filter((x) => x !== w.code)))} />
                      <span className="flex-1">{w.name}</span>
                      <span className="num text-[11.5px] text-muted-foreground">{w.code}</span>
                    </label>
                  )
                })}
              <div className="flex justify-end gap-2 pt-1">
                <Button variant="ghost" size="sm" onClick={() => setEditScope(false)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={scope !== "all" && scope.length === 0}
                  onClick={() => {
                    updateUser(u, { warehouses: scope })
                    setEditScope(false)
                  }}
                >
                  Save scope
                </Button>
              </div>
            </div>
          )}
        </section>

        <section aria-labelledby="ud-security">
          <h3 id="ud-security" className="micro mb-1.5 text-faint-foreground">
            Security
          </h3>
          <div className="flex items-center justify-between gap-3 rounded-[12px] border p-3">
            <div className="min-w-0">
              <p className="text-[13px] font-medium">{u.twoFactor ? "Two-factor sign-in is on" : "Two-factor sign-in is off"}</p>
              <p className="text-[12px] text-muted-foreground">{u.twoFactor ? "Authenticator app codes at every new sign-in." : "They sign in with a password only."}</p>
            </div>
            {u.twoFactor ? (
              <Gated allowed={canWrite} reason={reason}>
                <Button variant="outline" size="sm" disabled={!canWrite} onClick={() => updateUser(u, { twoFactor: false })}>
                  <RotateCw /> Reset
                </Button>
              </Gated>
            ) : (
              <Button variant="outline" size="sm" disabled={u.status !== "active"} onClick={() => toast.success(`Reminder sent to ${u.name}`, { description: "They'll be asked to set up two-factor at their next sign-in (demo)." })}>
                Remind
              </Button>
            )}
          </div>
          <div className="mt-3">
            <div className="mb-1 flex items-center justify-between">
              <p className="text-[13px] font-medium">Sessions</p>
              {sessions.length > 0 && (
                <Gated allowed={canWrite} reason={reason}>
                  <Button variant="ghost" size="xs" disabled={!canWrite} onClick={() => toast.success(`Signed ${u.name} out of ${sessions.length} session${sessions.length === 1 ? "" : "s"}`, { description: "They'll need to sign in again on those devices (demo)." })}>
                    <LogOut /> Sign out all
                  </Button>
                </Gated>
              )}
            </div>
            {sessions.length === 0 ? (
              <p className="text-[12.5px] text-muted-foreground">No active sessions.</p>
            ) : (
              <ul className="divide-y rounded-[12px] border">
                {sessions.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 px-3 py-2.5">
                    <s.icon className="size-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px]">
                        {s.device} {s.current && <span className="text-[12px] text-success-fg">· most recent</span>}
                      </p>
                      <p className="truncate text-[12px] text-muted-foreground">
                        {s.place} · <span className="num">{s.ip}</span>
                      </p>
                    </div>
                    <span className="num shrink-0 text-[12px] text-faint-foreground">{f.relative(s.seen, now)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section aria-labelledby="ud-activity">
          <h3 id="ud-activity" className="micro mb-1.5 text-faint-foreground">
            Recent activity
          </h3>
          {recent.length === 0 ? (
            <p className="text-[12.5px] text-muted-foreground">{u.status === "invited" ? "Nothing yet — they haven't signed in." : "No recorded changes yet."}</p>
          ) : (
            <ul className="space-y-2">
              {recent.map((a) => (
                <li key={a.id} className="flex items-start justify-between gap-3 text-[12.5px]">
                  <span className="min-w-0">
                    <LinkifyAll text={a.summary} users={users} />
                  </span>
                  <span className="num shrink-0 text-faint-foreground">{f.relative(a.at, now)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t px-5 py-3">
        {u.status === "invited" ? (
          <>
            <Gated allowed={canWrite} reason={reason}>
              <Button variant="ghost" className="text-critical-fg" disabled={!canWrite} onClick={() => revokeInvite(u)}>
                <X /> Revoke invite
              </Button>
            </Gated>
            <Gated allowed={canWrite} reason={reason}>
              <Button variant="outline" disabled={!canWrite} onClick={() => resendInvite(u)}>
                <RotateCw /> Resend invite
              </Button>
            </Gated>
          </>
        ) : u.status === "suspended" ? (
          <Gated allowed={editable} reason={self ? selfReason : reason}>
            <Button disabled={!editable} onClick={() => updateUser(u, { status: "active" })}>
              <UserCheck /> Reactivate
            </Button>
          </Gated>
        ) : (
          <Gated allowed={editable} reason={self ? selfReason : reason}>
            <Button variant="outline" className="text-critical-fg" disabled={!editable} onClick={() => updateUser(u, { status: "suspended" })}>
              <Ban /> Suspend access
            </Button>
          </Gated>
        )}
      </div>
    </>
  )
}
