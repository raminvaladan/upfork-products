"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import type { ColumnDef } from "@tanstack/react-table"
import { Ban, Download, KeyRound, ShieldCheck, ShieldOff, UserCheck, UserPlus } from "lucide-react"
import * as React from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { DataTable } from "@/components/data-table/data-table"
import { ColumnHeader, RowActionsTrigger } from "@/components/data-table/parts"
import { EntityLogo } from "@/components/kit/entity-logo"
import { FormSheet } from "@/components/kit/form-sheet"
import { Money } from "@/components/kit/money"
import { SectionCard } from "@/components/kit/section-card"
import { StatusBadge } from "@/components/kit/status-badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useWorkspace } from "@/hooks/use-workspace"
import { entities, entityById } from "@/lib/data/entities"
import { dataActions } from "@/lib/data/store"
import { formatTimeAgo } from "@/lib/format"
import { useTeam } from "@/lib/queries/invoicing"
import type { Status } from "@/lib/status"
import type { TeamMember, TeamRole } from "@/types/finance"
import { entityIds, type EntityId } from "@/types/entity"

/**
 * §12.1 row 5, "Team & access" (the reference's users table, re-framed): who can do what in which entity, with
 * approval limits and 2FA. Rows open the member; the … menu edits permissions, resets 2FA or suspends; "Invite member"
 * adds someone as Invited.
 */

const roles: TeamRole[] = ["Owner", "Admin", "Approver", "Analyst", "Viewer"]
const roleIcon = { Owner: ShieldCheck, Admin: ShieldCheck, Approver: ShieldCheck, Analyst: ShieldOff, Viewer: ShieldOff } as const
const roleNote: Record<TeamRole, string> = {
  Owner: "Everything, in every entity",
  Admin: "Manages members, accounts and settings",
  Approver: "Approves payments up to a limit",
  Analyst: "Reads and exports; can't move money",
  Viewer: "Reads only",
}
const memberStatus: Record<TeamMember["status"], { status: Status; label: string }> = {
  active: { status: "active", label: "Active" },
  invited: { status: "pending", label: "Invited" },
  suspended: { status: "stopped", label: "Suspended" },
}

function ApprovalLimit({ limit }: { limit: TeamMember["approvalLimit"] }) {
  if (limit === "unlimited") return <>Unlimited</>
  if (limit === null) return <span className="text-muted-foreground">—</span>
  return <Money value={limit} showCents={false} />
}

function suspend(member: TeamMember) {
  const next = member.status === "suspended" ? "active" : "suspended"
  dataActions.updateMembers([member.id], { status: next })
  toast(next === "suspended" ? `${member.name} is suspended` : `${member.name} is active again`, {
    action: { label: "Undo", onClick: () => dataActions.updateMembers([member.id], { status: member.status }) },
  })
}

function resetTwoFactor(member: TeamMember) {
  dataActions.updateMembers([member.id], { twoFactor: false })
  toast(`2FA reset for ${member.name}`, { description: "They'll set it up again at their next sign-in." })
}

export function TeamAccess() {
  const query = useTeam()
  const [openId, setOpenId] = React.useState<string | null>(null)
  const [inviting, setInviting] = React.useState(false)
  // the member from the latest data, so the sheet shows a change as soon as it lands
  const open = query.data?.find((member) => member.id === openId) ?? null

  const columns = React.useMemo<ColumnDef<TeamMember, unknown>[]>(
    () => [
      {
        id: "member",
        accessorKey: "name",
        header: ({ column }) => <ColumnHeader column={column} title="Member" />,
        cell: ({ row }) => (
          <span className="flex items-center gap-2.5">
            <EntityLogo name={row.original.name} size="sm" />
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-body-strong">{row.original.name}</span>
              <span className="truncate text-caption text-muted-foreground">{row.original.email}</span>
            </span>
          </span>
        ),
        meta: { label: "Member", csv: (row) => `${row.name} <${row.email}>` },
        enableHiding: false,
      },
      {
        id: "role",
        accessorKey: "role",
        header: ({ column }) => <ColumnHeader column={column} title="Role" />,
        cell: ({ row }) => {
          const Icon = roleIcon[row.original.role]
          return (
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <Icon aria-hidden strokeWidth={1.75} className="size-4 text-muted-foreground" />
              {row.original.role}
            </span>
          )
        },
        sortingFn: (a, b) => roles.indexOf(a.original.role) - roles.indexOf(b.original.role),
        meta: { label: "Role" },
      },
      {
        id: "entity",
        accessorKey: "entityId",
        header: ({ column }) => <ColumnHeader column={column} title="Entity" />,
        cell: ({ row }) => <span className="whitespace-nowrap">{entityById(row.original.entityId).shortName}</span>,
        meta: { label: "Entity", csv: (row) => entityById(row.entityId).shortName },
      },
      {
        id: "limit",
        accessorFn: (row) => (row.approvalLimit === "unlimited" ? Number.MAX_SAFE_INTEGER : (row.approvalLimit ?? -1)),
        header: ({ column }) => <ColumnHeader column={column} title="Approval limit" />,
        cell: ({ row }) => <ApprovalLimit limit={row.original.approvalLimit} />,
        meta: { label: "Approval limit", align: "right", csv: (row) => (row.approvalLimit === "unlimited" ? "Unlimited" : (row.approvalLimit ?? "")) },
      },
      {
        id: "twoFactor",
        accessorFn: (row) => (row.twoFactor ? "on" : "off"),
        header: ({ column }) => <ColumnHeader column={column} title="2FA" />,
        cell: ({ row }) => (row.original.twoFactor ? <StatusBadge status="active" label="On" /> : <StatusBadge status="inactive" label="Off" />),
        meta: { label: "2FA" },
      },
      {
        id: "status",
        accessorKey: "status",
        header: ({ column }) => <ColumnHeader column={column} title="Status" />,
        cell: ({ row }) => <StatusBadge {...memberStatus[row.original.status]} />,
        meta: { label: "Status", csv: (row) => memberStatus[row.status].label },
      },
      {
        id: "lastActive",
        accessorFn: (row) => row.lastActiveAt ?? "",
        header: ({ column }) => <ColumnHeader column={column} title="Last active" />,
        cell: ({ row }) => <span className="whitespace-nowrap text-muted-foreground">{row.original.lastActiveAt ? formatTimeAgo(row.original.lastActiveAt) : "Never"}</span>,
        meta: { label: "Last active" },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => (
          <DropdownMenu>
            <RowActionsTrigger label={`Actions for ${row.original.name}`} />
            <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
              <DropdownMenuItem onSelect={() => setOpenId(row.original.id)}>View</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setOpenId(row.original.id)}>Edit permissions</DropdownMenuItem>
              <DropdownMenuItem disabled={!row.original.twoFactor} onSelect={() => resetTwoFactor(row.original)}>
                Reset 2FA
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant={row.original.status === "suspended" ? "default" : "destructive"} disabled={row.original.role === "Owner"} onSelect={() => suspend(row.original)}>
                {row.original.status === "suspended" ? "Reactivate" : "Suspend"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
        enableSorting: false,
        enableHiding: false,
        meta: { className: "w-12 text-right" },
      },
    ],
    [],
  )

  return (
    <SectionCard title="Team & access" description="Who can approve and move money, in which entity">
      <DataTable
        title="Team & access"
        data={query.data}
        loading={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
        columns={columns}
        getRowId={(row) => row.id}
        facets={[
          { columnId: "role", title: "Role", options: roles.map((value) => ({ value, label: value })) },
          { columnId: "entity", title: "Entity", options: entityIds.map((value) => ({ value, label: entityById(value).shortName })) },
          { columnId: "status", title: "Status", options: (["active", "invited", "suspended"] as const).map((value) => ({ value, label: memberStatus[value].label })) },
        ]}
        searchPlaceholder="Search name or e-mail"
        searchText={(row) => `${row.name} ${row.email} ${row.role}`}
        initialPageSize={5}
        pageSizes={[5, 10, 25]}
        exportable={false}
        onRowClick={(row) => setOpenId(row.id)}
        bulkActions={(selected, clear) => (
          <>
            <Button variant="ghost" size="sm" onClick={() => toast(`${selected.length} members exported`)}>
              <Download strokeWidth={1.75} />
              Export
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-negative-text hover:text-negative-text"
              onClick={() => {
                const ids = selected.filter((member) => member.role !== "Owner").map((member) => member.id)
                dataActions.updateMembers(ids, { status: "suspended" })
                clear()
                toast(`${ids.length} ${ids.length === 1 ? "member" : "members"} suspended`, { description: ids.length < selected.length ? "Owners can't be suspended." : undefined })
              }}
            >
              <Ban strokeWidth={1.75} />
              Suspend
            </Button>
          </>
        )}
        toolbarActions={
          <Button variant="secondary" size="sm" className="h-8" onClick={() => setInviting(true)}>
            <UserPlus strokeWidth={1.75} />
            Invite member
          </Button>
        }
        renderCard={(member) => (
          <span className="flex items-center gap-3">
            <EntityLogo name={member.name} size="md" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="flex items-baseline justify-between gap-2">
                <span className="truncate text-body-strong">{member.name}</span>
                <span className="shrink-0 text-small text-muted-foreground">{member.role}</span>
              </span>
              <span className="flex items-center justify-between gap-2 text-caption text-muted-foreground">
                <span className="truncate">
                  {entityById(member.entityId).shortName} · {member.lastActiveAt ? formatTimeAgo(member.lastActiveAt) : "Never signed in"}
                </span>
                <StatusBadge {...memberStatus[member.status]} className="h-5" />
              </span>
            </span>
          </span>
        )}
        emptyTitle="No members match these filters"
      />
      <MemberSheet member={open} onOpenChange={(next) => !next && setOpenId(null)} />
      <InviteSheet open={inviting} onOpenChange={setInviting} />
    </SectionCard>
  )
}

function MemberSheet({ member, onOpenChange }: { member: TeamMember | null; onOpenChange: (open: boolean) => void }) {
  return (
    <Sheet open={Boolean(member)} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 bg-popover p-0 sm:max-w-md">
        {member && (
          <>
            <SheetHeader className="gap-3 border-b p-5">
              <div className="flex items-center gap-3">
                <EntityLogo name={member.name} size="lg" />
                <div className="flex min-w-0 flex-col">
                  <SheetTitle className="truncate text-h2">{member.name}</SheetTitle>
                  <SheetDescription className="truncate">{member.email}</SheetDescription>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <StatusBadge {...memberStatus[member.status]} />
                {member.twoFactor ? <StatusBadge status="active" label="2FA on" /> : <StatusBadge status="inactive" label="2FA off" />}
              </div>
            </SheetHeader>
            <div className="flex flex-col gap-6 overflow-y-auto p-5">
              <div className="flex flex-col gap-2">
                <Label htmlFor="member-role">Role</Label>
                <Select
                  value={member.role}
                  disabled={member.role === "Owner"}
                  onValueChange={(role) => {
                    dataActions.updateMembers([member.id], { role: role as TeamRole })
                    toast(`${member.name} is now ${role === "Admin" || role === "Owner" || role === "Analyst" ? "an" : "a"} ${role}`)
                  }}
                >
                  <SelectTrigger id="member-role" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {roles
                      .filter((role) => role !== "Owner")
                      .map((role) => (
                        <SelectItem key={role} value={role}>
                          <span className="flex flex-col">
                            {role}
                            <span className="text-caption text-muted-foreground">{roleNote[role]}</span>
                          </span>
                        </SelectItem>
                      ))}
                    {member.role === "Owner" && <SelectItem value="Owner">Owner</SelectItem>}
                  </SelectContent>
                </Select>
                <p className="text-caption text-muted-foreground">{roleNote[member.role]}</p>
              </div>
              <dl className="grid grid-cols-[9rem_1fr] gap-x-4 gap-y-3 text-small">
                <dt className="text-muted-foreground">Entity</dt>
                <dd>{entityById(member.entityId).name}</dd>
                <dt className="text-muted-foreground">Approval limit</dt>
                <dd className="tabular-nums">
                  <ApprovalLimit limit={member.approvalLimit} />
                </dd>
                <dt className="text-muted-foreground">Last active</dt>
                <dd>{member.lastActiveAt ? formatTimeAgo(member.lastActiveAt) : "Never signed in"}</dd>
              </dl>
              <div className="flex flex-wrap gap-2 border-t pt-5">
                <Button variant="secondary" size="sm" disabled={!member.twoFactor} onClick={() => resetTwoFactor(member)}>
                  <KeyRound strokeWidth={1.75} />
                  Reset 2FA
                </Button>
                <Button variant={member.status === "suspended" ? "secondary" : "destructive"} size="sm" disabled={member.role === "Owner"} onClick={() => suspend(member)}>
                  {member.status === "suspended" ? <UserCheck strokeWidth={1.75} /> : <Ban strokeWidth={1.75} />}
                  {member.status === "suspended" ? "Reactivate" : "Suspend"}
                </Button>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

const inviteSchema = z.object({
  name: z.string().trim().min(1, "Enter their name"),
  email: z.email("Enter a valid e-mail address"),
  role: z.enum(["Admin", "Approver", "Analyst", "Viewer"]),
  entityId: z.enum(entityIds),
})

type InviteValues = z.infer<typeof inviteSchema>

function InviteSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { entityId } = useWorkspace()
  const form = useForm<InviteValues>({ resolver: zodResolver(inviteSchema), defaultValues: { name: "", email: "", role: "Analyst", entityId } })

  function onSubmit(values: InviteValues) {
    const member = dataActions.inviteMember({ ...values, entityId: values.entityId as EntityId })
    onOpenChange(false)
    form.reset({ name: "", email: "", role: "Analyst", entityId })
    toast(`Invitation sent to ${member.email}`, { description: `${member.name} joins ${entityById(member.entityId).shortName} as ${member.role}.` })
  }

  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title="Invite member" description="They get an e-mail to join the workspace." formId="invite-member" submitLabel="Send invitation">
      <Form {...form}>
        <form id="invite-member" onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input autoComplete="off" placeholder="Their full name" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Work e-mail</FormLabel>
                <FormControl>
                  <Input type="email" autoComplete="off" placeholder="name@company.example" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {roles
                        .filter((role) => role !== "Owner")
                        .map((role) => (
                          <SelectItem key={role} value={role}>
                            {role}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="entityId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Entity</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {entities.map((entity) => (
                        <SelectItem key={entity.id} value={entity.id}>
                          {entity.shortName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </form>
      </Form>
    </FormSheet>
  )
}
