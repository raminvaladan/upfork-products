"use client"

import { useEffect, useState } from "react"
import { Loader2, Send } from "lucide-react"
import { cn } from "@/lib/utils"
import { Field } from "@/components/system/form-page"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useDb } from "@/lib/data/store"
import { ROLES } from "@/lib/data/seed/catalog"
import { inviteUser } from "@/lib/api-network"
import type { RoleId, WarehouseCode } from "@/lib/domain/types"
import { Segmented } from "./shared"

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** Invite a teammate: role, warehouse scope and an optional note. They appear as "Invited" until they sign in. */
export function InviteDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const db = useDb()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<RoleId>("dispatcher")
  const [scope, setScope] = useState<"all" | "some">("some")
  const [warehouses, setWarehouses] = useState<WarehouseCode[]>([])
  const [message, setMessage] = useState("")
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!open) return
    setName("")
    setEmail("")
    setRole("dispatcher")
    setScope("some")
    setWarehouses([])
    setMessage("")
    setTouched(false)
  }, [open])
  // Roles that work across the network default to every warehouse.
  useEffect(() => {
    setScope(role === "admin" || role === "ops_manager" || role === "finance" || role === "viewer" ? "all" : "some")
  }, [role])

  const taken = db.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.status !== "suspended")
  const emailError = !email.trim() ? "Enter their work email." : !EMAIL.test(email.trim()) ? "That doesn't look like an email address." : taken ? "Someone with this email is already on the team." : undefined
  const scopeError = scope === "some" && warehouses.length === 0 ? "Pick at least one warehouse, or choose all warehouses." : undefined
  const submit = async () => {
    setTouched(true)
    if (emailError || scopeError) return
    setBusy(true)
    try {
      await inviteUser({ name, email, role, warehouses: scope === "all" ? "all" : warehouses, message })
      onOpenChange(false)
    } catch {
      // The write layer already showed the error toast.
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Invite people</DialogTitle>
          <DialogDescription>They get an email with a sign-in link and start with the role and warehouses you choose.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="invite-email" label="Work email" required error={touched ? emailError : undefined}>
              <Input id="invite-email" type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} onBlur={() => email && setTouched(true)} aria-invalid={touched && !!emailError} className="max-sm:h-11" />
            </Field>
            <Field id="invite-name" label="Name" description="Optional — they can change it.">
              <Input id="invite-name" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} className="max-sm:h-11" />
            </Field>
          </div>
          <Field id="invite-role" label="Role" description={ROLES[role].description}>
            <Select value={role} onValueChange={(v) => setRole(v as RoleId)}>
              <SelectTrigger id="invite-role" className="w-full max-sm:h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(ROLES) as RoleId[]).map((r) => (
                  <SelectItem key={r} value={r}>
                    {ROLES[r].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <fieldset className="space-y-2">
            <legend className="text-[13px] font-medium">Warehouse scope</legend>
            <Segmented label="Warehouse scope" value={scope} onChange={setScope} options={[{ value: "all", label: "All warehouses" }, { value: "some", label: "Selected warehouses" }]} className="w-full" />
            {scope === "some" && (
              <ul className="grid gap-1.5 sm:grid-cols-2">
                {db.warehouses.map((w) => {
                  const on = warehouses.includes(w.code)
                  return (
                    <li key={w.code}>
                      <label className={cn("flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[10px] border px-3 py-2 text-[13px] transition-colors sm:min-h-10", on && "border-signal-ink bg-accent")}>
                        <Checkbox checked={on} onCheckedChange={(v) => setWarehouses((list) => (v ? [...list, w.code] : list.filter((x) => x !== w.code)))} />
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{w.name}</span>
                          <span className="num block text-[11.5px] text-muted-foreground">{w.code}</span>
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            )}
            {touched && scopeError && <p className="text-[12px] font-medium text-critical-fg">{scopeError}</p>}
          </fieldset>
          <Field id="invite-message" label="Personal note" description="Optional — added to the invite email.">
            <Textarea id="invite-message" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Welcome aboard — your first shift starts Monday at the dock office." />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="max-sm:h-11">
              Cancel
            </Button>
            <Button type="submit" disabled={busy} className="max-sm:h-11">
              {busy ? <Loader2 className="animate-spin" /> : <Send />} Send invite
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
