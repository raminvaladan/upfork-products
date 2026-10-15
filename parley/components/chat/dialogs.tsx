"use client"

import * as React from "react"
import { BanIcon, CheckIcon, EraserIcon, LogOutIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { cn } from "@/lib/utils"
import * as A from "./actions"
import { ConversationAvatar } from "./avatars"
import { plainText } from "./format"
import { sortByActivity, titleOf } from "./selectors"
import { chat, newId, useChat } from "./store"

const CONFIRM_ICON = { trash: Trash2Icon, eraser: EraserIcon, ban: BanIcon, logout: LogOutIcon }

/** Every destructive action asks here first (no window.confirm anywhere). */
export function ConfirmDialog() {
  const confirm = useChat((s) => s.confirm)
  const [shown, setShown] = React.useState(confirm)
  if (confirm && confirm !== shown) setShown(confirm)
  const Icon = shown?.icon ? CONFIRM_ICON[shown.icon] : Trash2Icon
  return (
    <AlertDialog open={!!confirm} onOpenChange={(o) => !o && chat.ui({ confirm: null })}>
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-destructive/10 text-destructive dark:bg-destructive/20">
            <Icon />
          </AlertDialogMedia>
          <AlertDialogTitle>{shown?.title}</AlertDialogTitle>
          <AlertDialogDescription>{shown?.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => {
              const run = confirm?.onConfirm
              chat.ui({ confirm: null })
              run?.()
            }}
          >
            {shown?.action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function ForwardDialog() {
  const forward = useChat((s) => s.forward)
  const conversations = useChat((s) => s.conversations)
  const messages = useChat((s) => s.messages)
  const contacts = useChat((s) => s.contacts)
  const me = useChat((s) => s.me)
  const [picked, setPicked] = React.useState<string[]>([])
  const [last, setLast] = React.useState(forward)
  if (forward !== last) {
    setLast(forward)
    if (forward) setPicked([])
  }
  const source = forward ? messages[forward.conversationId]?.find((m) => m.id === forward.messageId) : undefined
  const targets = sortByActivity(
    conversations.filter((c) => !c.archived && !c.blocked),
    messages
  )
  const close = () => chat.ui({ forward: null })
  const send = () => {
    if (!source || !picked.length) return
    chat.apply((d) => A.forwardMessage(d, source, picked.map((conversationId) => ({ conversationId, id: newId("msg") })), Date.now()))
    toast(`Forwarded to ${picked.length} ${picked.length === 1 ? "chat" : "chats"}`)
    close()
  }
  return (
    <Dialog open={!!forward && !!source} onOpenChange={(o) => !o && close()}>
      <DialogContent className="gap-4 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Forward message</DialogTitle>
          <DialogDescription className="line-clamp-2">
            “{source ? plainText(source.text) || source.attachments?.map((a) => a.name).join(", ") : ""}”
          </DialogDescription>
        </DialogHeader>
        <Command className="rounded-lg border">
          <CommandInput placeholder="Search chats..." autoFocus />
          <CommandList className="h-72 max-h-none">
            <CommandEmpty>No chats found.</CommandEmpty>
            <CommandGroup heading="Chats">
              {targets.map((c) => {
                const on = picked.includes(c.id)
                return (
                  <CommandItem
                    key={c.id}
                    value={`${titleOf(c, contacts)} ${c.id}`}
                    onSelect={() => setPicked((p) => (on ? p.filter((x) => x !== c.id) : [...p, c.id]))}
                    className="gap-3 py-2"
                    data-checked={on || undefined}
                  >
                    <ConversationAvatar conversation={c} contacts={contacts} me={me} size={32} presence={false} />
                    <span className="flex-1 truncate font-medium">{titleOf(c, contacts)}</span>
                    <span
                      className={cn(
                        "flex size-5 items-center justify-center rounded-full border",
                        on ? "border-primary bg-primary text-primary-foreground" : "border-input"
                      )}
                    >
                      {on && <CheckIcon className="size-3" />}
                    </span>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </CommandList>
        </Command>
        <DialogFooter>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button onClick={send} disabled={!picked.length}>
            Forward{picked.length > 0 && <span className="font-mono tabular-nums">({picked.length})</span>}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const noop = () => () => {}

export const SHORTCUTS: Array<{ keys: string[][]; action: string }> = [
  { keys: [["/"]], action: "Search conversations" },
  { keys: [["Alt", "↑"], ["Alt", "↓"]], action: "Previous / next conversation" },
  { keys: [["↑"], ["↓"]], action: "Move through the list, Enter opens" },
  { keys: [["Esc"]], action: "Cancel reply or edit, close panels" },
  { keys: [["Enter"], ["Shift", "Enter"]], action: "Send / new line" },
  { keys: [["Ctrl", "B"], ["Ctrl", "I"]], action: "Bold / italic" },
  { keys: [["Ctrl", "Shift", "K"]], action: "Insert link" },
  { keys: [["↑"]], action: "Edit my last message (empty composer)" },
  { keys: [["Tab"]], action: "Use the first suggested reply (empty composer)" },
  { keys: [["R"]], action: "Reply (focused message)" },
  { keys: [["E"]], action: "React (focused message)" },
  { keys: [["?"]], action: "Show keyboard shortcuts" },
]

export function ShortcutsDialog() {
  const open = useChat((s) => s.shortcutsOpen)
  const mac = React.useSyncExternalStore(
    noop,
    () => /Mac|iPhone|iPad/.test(navigator.platform),
    () => false
  )
  const label = (k: string) => (mac ? ({ Ctrl: "⌘", Alt: "⌥", Shift: "⇧" } as Record<string, string>)[k] ?? k : k)
  return (
    <Dialog open={open} onOpenChange={(o) => chat.ui({ shortcutsOpen: o })}>
      <DialogContent className="gap-4 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>{mac ? "⌘ K stays with the dashboard's command palette." : "Ctrl K stays with the dashboard's command palette."}</DialogDescription>
        </DialogHeader>
        <dl className="divide-y rounded-lg border">
          {SHORTCUTS.map((s) => (
            <div key={s.action} className="flex items-center justify-between gap-4 px-3 py-2">
              <dt className="text-sm">{s.action}</dt>
              <dd className="flex shrink-0 items-center gap-1.5">
                {s.keys.map((combo, i) => (
                  <React.Fragment key={i}>
                    {i > 0 && <span className="text-xs text-muted-foreground">/</span>}
                    <KbdGroup>
                      {combo.map((k) => (
                        <Kbd key={k}>{label(k)}</Kbd>
                      ))}
                    </KbdGroup>
                  </React.Fragment>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  )
}
