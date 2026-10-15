"use client"

import * as React from "react"
import { CheckIcon, CopyIcon, LinkIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { SUGGESTED_CONTACT_IDS } from "@/lib/contacts"
import * as A from "./actions"
import { PeoplePicker, type Recipient } from "./people-picker"
import { chat, newId, useChat } from "./store"

export const INVITE_LINK = "https://app.example.com/chat/invite"

export function CopyField({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = React.useState(false)
  React.useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(t)
  }, [copied])
  return (
    <div className="grid gap-1.5">
      <Label htmlFor="invite-link">{label}</Label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <LinkIcon aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            id="invite-link"
            readOnly
            value={value}
            onFocus={(e) => e.currentTarget.select()}
            className="h-9 w-full rounded-lg border border-input bg-muted/40 pr-2 pl-8 font-mono text-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </div>
        <Button
          type="button"
          variant="outline"
          className="h-9 min-w-24"
          aria-label={copied ? "Link copied" : "Copy invite link"}
          onClick={() => {
            void navigator.clipboard?.writeText(value).then(
              () => {
                setCopied(true)
                toast("Invite link copied")
              },
              () => toast("Couldn't copy the link")
            )
          }}
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
    </div>
  )
}

export function InviteDialog() {
  const invite = useChat((s) => s.invite)
  const contacts = useChat((s) => s.contacts)
  const conversations = useChat((s) => s.conversations)
  const [selected, setSelected] = React.useState<Recipient[]>([])
  const [role, setRole] = React.useState("member")
  const [message, setMessage] = React.useState("")

  const group = invite.conversationId ? conversations.find((c) => c.id === invite.conversationId) : undefined
  const people = React.useMemo(
    () => SUGGESTED_CONTACT_IDS.map((id) => contacts[id]).filter(Boolean).filter((p) => !group || !group.memberIds.includes(p.id)),
    [contacts, group]
  )

  const [wasOpen, setWasOpen] = React.useState(invite.open)
  if (invite.open !== wasOpen) {
    setWasOpen(invite.open)
    if (invite.open) {
      setSelected([])
      setRole("member")
      setMessage("")
    }
  }

  const invalid = selected.some((r) => r.kind === "email" && !r.valid)
  const count = selected.length
  const close = () => chat.ui({ invite: { open: false } })

  const submit = () => {
    if (!count || invalid) return
    if (group) {
      const ids = selected.filter((r) => r.kind === "contact").map((r) => (r as { id: string }).id)
      chat.apply((d) => A.addMembers(d, group.id, ids, newId("sys"), Date.now()))
      toast(`Added ${ids.length} ${ids.length === 1 ? "person" : "people"} to ${group.name}`)
    } else {
      toast(`Invite sent to ${count} ${count === 1 ? "person" : "people"}`, {
        description: `They join as ${role === "admin" ? "admins" : "members"}${message.trim() ? ", with your note" : ""}.`,
      })
    }
    close()
  }

  return (
    <Dialog open={invite.open} onOpenChange={(o) => chat.ui({ invite: o ? invite : { open: false } })}>
      <DialogContent className="gap-5 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{group ? `Add members to ${group.name}` : "Invite"}</DialogTitle>
          <DialogDescription>
            {group ? "Pick people from your workspace." : "Invite people from your team, or anyone by e-mail."}
          </DialogDescription>
        </DialogHeader>

        <PeoplePicker
          people={people}
          selected={selected}
          onChange={setSelected}
          allowEmails={!group}
          listLabel={group ? "People" : "Suggested contacts"}
          listHeight={group ? 280 : 232}
        />

        {!group && (
          <>
            <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
              <div className="grid gap-1.5">
                <Label htmlFor="invite-role">Role</Label>
                <Select value={role} onValueChange={(v) => setRole(String(v))}>
                  <SelectTrigger id="invite-role" className="w-full">
                    <SelectValue>{(v: string) => (v === "admin" ? "Admin" : "Member")}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="member">Member</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="invite-message">Personal message (optional)</Label>
                <Textarea
                  id="invite-message"
                  rows={1}
                  placeholder="Hey! Join us in the workspace chat."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="min-h-9 resize-none"
                />
              </div>
            </div>
            <CopyField value={INVITE_LINK} label="Invite link" />
          </>
        )}

        <DialogFooter className="items-center">
          {invalid && <p className="mr-auto text-xs text-destructive">Fix or remove the invalid e-mail addresses.</p>}
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button type="button" onClick={submit} disabled={!count || invalid}>
            {group ? "Add" : "Invite"}
            {count > 0 && <span className="font-mono tabular-nums">({count})</span>}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
