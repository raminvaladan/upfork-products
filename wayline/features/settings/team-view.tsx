"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { parseAsArrayOf, parseAsString, useQueryStates } from "nuqs"
import { Link2, MailPlus, RotateCw, ShieldAlert, ShieldCheck, UserPlus, Users, X } from "lucide-react"
import { toast } from "sonner"
import { Card } from "@/components/system/page"
import { DataTable, type FilterDef, type ViewDef } from "@/components/data-table/data-table"
import { EntityLink } from "@/components/system/entity"
import { UserAvatar } from "@/components/shell/user-menu"
import { Button } from "@/components/ui/button"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { ROLES } from "@/lib/data/seed/catalog"
import { inviteToken, isRevokedInvite, resendInvite, revokeInvite } from "@/lib/api-network"
import { DAY } from "@/lib/data/time"
import type { RoleId, User } from "@/lib/domain/types"
import { Chip, Gated, UserStatusBadge, useSettingsAccess, useSettingsCrumbs } from "./shared"
import { InviteDialog } from "./invite-dialog"
import { UserDrawer } from "./user-drawer"

const INVITE_VALID_DAYS = 7

/** When an invite went out: the latest invite or re-send in the activity log (seeded invites predate the log). */
export function invitedAt(db: ReturnType<typeof useDb>, u: User) {
  const e = db.activity.find((a) => a.entity.id === u.id && (a.action === "invited" || a.action === "re-sent invite"))
  return e?.at ?? db.anchor - 2 * DAY
}

export function TeamSettings() {
  useSettingsCrumbs("team")
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const { canWrite, reason } = useSettingsAccess()
  const [inviting, setInviting] = useState(false)
  const [qs, setQs] = useQueryStates({ user: parseAsString, role: parseAsString, f: parseAsArrayOf(parseAsString, ";") }, { history: "replace" })

  // ?role=dispatcher (from Roles) becomes the table's role filter.
  useEffect(() => {
    if (qs.role && qs.role in ROLES) setQs({ role: null, f: [`role:${qs.role}`] })
    else if (qs.role) setQs({ role: null })
  }, [qs.role, setQs])

  const rows = useMemo(() => db.users.filter((u) => !isRevokedInvite(u)), [db])
  const users = useMemo(() => new Map(db.users.map((u) => [u.id, u])), [db])
  const pending = rows.filter((u) => u.status === "invited")
  const selected = qs.user ? users.get(qs.user) ?? null : null

  const views: Array<ViewDef<User>> = [
    { id: "all", label: "All" },
    { id: "active", label: "Active", filter: (u) => u.status === "active" },
    { id: "invited", label: "Invited", filter: (u) => u.status === "invited" },
    { id: "suspended", label: "Suspended", filter: (u) => u.status === "suspended" },
  ]
  const filters: Array<FilterDef<User>> = [
    { id: "role", label: "Role", options: (Object.keys(ROLES) as RoleId[]).map((r) => ({ value: r, label: ROLES[r].label, count: rows.filter((u) => u.role === r).length })), match: (u, v) => v.includes(u.role) },
    { id: "wh", label: "Warehouse", options: db.warehouses.map((w) => ({ value: w.code, label: w.name })), match: (u, v) => u.warehouses === "all" || v.some((c) => (u.warehouses as string[]).includes(c)) },
    { id: "2fa", label: "Two-factor", options: [{ value: "on", label: "On" }, { value: "off", label: "Off" }], match: (u, v) => v.includes(u.twoFactor ? "on" : "off") },
  ]
  const href = (id: string) => {
    const p = new URLSearchParams(typeof window === "undefined" ? "" : window.location.search)
    p.set("user", id)
    return `/settings/team?${p.toString()}`
  }

  const columns = useMemo<Array<ColumnDef<User, unknown>>>(
    () => [
      {
        id: "name",
        accessorFn: (u) => u.name,
        header: "Name",
        meta: { sticky: "start", width: 230, label: "Name", csv: (u) => u.name },
        cell: ({ row }) => {
          const u = row.original
          return (
            <Link
              href={href(u.id)}
              scroll={false}
              data-user-id={u.id}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return
                e.preventDefault()
                setQs({ user: u.id })
              }}
              className="flex min-w-0 items-center gap-2.5"
            >
              <UserAvatar name={u.name} hue={u.hue} size={30} />
              <span className="min-w-0">
                <span className="block truncate font-medium hover:underline">{u.name}</span>
                <span className="block truncate text-[12px] text-muted-foreground">{u.email}</span>
              </span>
            </Link>
          )
        },
      },
      { id: "role", accessorFn: (u) => ROLES[u.role].label, header: "Role", meta: { width: 140, label: "Role" }, cell: ({ row }) => ROLES[row.original.role].label },
      {
        id: "scope",
        accessorFn: (u) => (u.warehouses === "all" ? "All warehouses" : u.warehouses.join(" ")),
        header: "Warehouses",
        meta: { width: 180, label: "Warehouses" },
        cell: ({ row }) =>
          row.original.warehouses === "all" ? (
            <span className="text-muted-foreground">All warehouses</span>
          ) : (
            <span className="flex flex-wrap gap-x-2 gap-y-0.5">
              {row.original.warehouses.map((c) => (
                <EntityLink key={c} type="warehouse" id={c} />
              ))}
            </span>
          ),
      },
      { id: "status", accessorFn: (u) => u.status, header: "Status", meta: { width: 115, label: "Status" }, cell: ({ row }) => <UserStatusBadge status={row.original.status} /> },
      {
        id: "2fa",
        accessorFn: (u) => (u.twoFactor ? 1 : 0),
        header: "Two-factor",
        meta: { width: 105, label: "Two-factor", csv: (u) => (u.twoFactor ? "On" : "Off") },
        cell: ({ row }) => (row.original.twoFactor ? <Chip family="success" icon={ShieldCheck} label="On" hint="Two-factor sign-in is set up" /> : <Chip family="warning" icon={ShieldAlert} label="Off" hint="Signs in with a password only" />),
      },
      { id: "title", accessorFn: (u) => u.title, header: "Title", meta: { width: 220, label: "Title", hidden: true } },
      {
        id: "last",
        accessorFn: (u) => u.lastActiveAt,
        header: "Last active",
        meta: { width: 115, label: "Last active", align: "end", csv: (u) => (u.lastActiveAt ? new Date(u.lastActiveAt).toISOString() : "") },
        cell: ({ row }) => <span className="text-muted-foreground">{row.original.lastActiveAt ? f.relative(row.original.lastActiveAt, now) : "Never"}</span>,
      },
    ],
    [f, now, setQs],
  )

  /** Whole-row click (and Enter on a focused row) opens the person's drawer. */
  const openFromRow = (target: HTMLElement) => {
    const row = target.closest("tr[data-row-index], li")
    const id = row?.querySelector("[data-user-id]")?.getAttribute("data-user-id")
    if (id) setQs({ user: id })
  }

  return (
    <div className="flex flex-col gap-[var(--gutter)]">
      {pending.length > 0 && (
        <Card title="Pending invites" description={`${pending.length} ${pending.length === 1 ? "person hasn't" : "people haven't"} accepted yet. Invite links stay valid for ${INVITE_VALID_DAYS} days.`}>
          <ul className="divide-y">
            {pending.map((u) => {
              const sent = invitedAt(db, u)
              const expires = sent + INVITE_VALID_DAYS * DAY
              return (
                <li key={u.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <UserAvatar name={u.name} hue={u.hue} size={30} />
                    <div className="min-w-0">
                      <button type="button" onClick={() => setQs({ user: u.id })} className="block truncate text-start text-[13px] font-medium hover:underline">
                        {u.email}
                      </button>
                      <p className="text-[12px] text-muted-foreground">
                        {ROLES[u.role].label} · sent {f.relative(sent, now)} · {expires > now ? <>expires {f.relative(expires, now)}</> : <span className="text-warning-fg">expired</span>}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Gated allowed={canWrite} reason={reason}>
                      <Button variant="outline" size="sm" className="max-sm:h-10" disabled={!canWrite} onClick={() => resendInvite(u)}>
                        <RotateCw /> Resend
                      </Button>
                    </Gated>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="max-sm:h-10"
                      onClick={async () => {
                        const url = `${location.origin}/invite/${inviteToken(u)}`
                        try {
                          await navigator.clipboard.writeText(url)
                          toast.success("Invite link copied", { description: "It's the link in their email — open it in a private window to see what they see." })
                        } catch {
                          toast.error("Couldn't copy", { description: url })
                        }
                      }}
                    >
                      <Link2 /> Copy link
                    </Button>
                    <Gated allowed={canWrite} reason={reason}>
                      <Button variant="ghost" size="sm" className="text-critical-fg max-sm:h-10" disabled={!canWrite} onClick={() => revokeInvite(u)}>
                        <X /> Revoke
                      </Button>
                    </Gated>
                  </div>
                </li>
              )
            })}
          </ul>
        </Card>
      )}

      <div
        onClick={(e) => {
          const t = e.target as HTMLElement
          if (t.closest("a,button,input,[role=checkbox],[role=menuitem]")) return
          openFromRow(t)
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.target as HTMLElement).matches("tr[data-row-index]")) openFromRow(e.target as HTMLElement)
        }}
      >
        <DataTable
          id="team"
          data={rows}
          columns={columns}
          getRowId={(u) => u.id}
          searchPlaceholder="Name, email or title"
          search={(u, q) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.title.toLowerCase().includes(q)}
          views={views}
          filters={filters}
          initialSort={[{ id: "name", desc: false }]}
          onPreview={(u) => setQs({ user: u.id })}
          rowClassName={() => "cursor-pointer"}
          exportName="team"
          toolbar={
            <Gated allowed={canWrite} reason={reason}>
              <Button size="sm" className="h-9" disabled={!canWrite} onClick={() => setInviting(true)}>
                <UserPlus /> <span className="max-sm:sr-only">Invite people</span>
              </Button>
            </Gated>
          }
          mobileCard={(u) => (
            <div className="flex items-center gap-3" data-user-id={u.id}>
              <UserAvatar name={u.name} hue={u.hue} size={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{u.name}</p>
                <p className="truncate text-[12.5px] text-muted-foreground">
                  {ROLES[u.role].label} · {u.lastActiveAt ? f.relative(u.lastActiveAt, now) : "never signed in"}
                </p>
              </div>
              <UserStatusBadge status={u.status} />
            </div>
          )}
          empty={{ icon: Users, title: "No teammates yet", description: "Invite the people who run your network. Each gets a role and the warehouses they work in.", action: canWrite ? <Button onClick={() => setInviting(true)}><MailPlus /> Invite people</Button> : undefined }}
        />
      </div>

      <InviteDialog open={inviting} onOpenChange={setInviting} />
      <UserDrawer user={selected} onClose={() => setQs({ user: null })} />
    </div>
  )
}
