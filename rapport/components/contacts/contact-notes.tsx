"use client"

import * as React from "react"
import { CalendarIcon, MailIcon, MessageSquareIcon, PencilIcon, PhoneIcon, StickyNoteIcon, TagIcon, Trash2Icon, UserPlusIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { Textarea } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { ContactAvatar, IconButton } from "./bits"
import { commands } from "./commands"
import { actorOf } from "./data"
import { formatDateTime, formatRelative } from "./logic"
import type { ActivityKind, Contact } from "./types"

const KIND_ICON: Record<ActivityKind, React.ComponentType> = {
  created: UserPlusIcon,
  email: MailIcon,
  chat: MessageSquareIcon,
  meeting: CalendarIcon,
  call: PhoneIcon,
  label: TagIcon,
  note: StickyNoteIcon,
}

function When({ at, now }: { at: number; now: number }) {
  return (
    <Tooltip>
      <TooltipTrigger render={<time dateTime={new Date(at).toISOString()} className="cursor-default font-mono text-[11px] whitespace-nowrap text-muted-foreground tabular-nums" />}>
        {formatRelative(at, now)}
      </TooltipTrigger>
      <TooltipContent>{formatDateTime(at)}</TooltipContent>
    </Tooltip>
  )
}

/** A vertical timeline: e-mails, messages, meetings, calls, labels, notes and the day the contact was added. */
export function ContactActivity({ contact: c, now }: { contact: Contact; now: number }) {
  return (
    <ol className="relative grid gap-5 before:absolute before:top-2 before:bottom-2 before:left-[15px] before:w-px before:bg-border">
      {c.activity.map((a) => {
        const Icon = KIND_ICON[a.kind]
        const actor = actorOf(a.actor, c)
        return (
          <li key={a.id} className="relative flex gap-3">
            <span className="relative flex size-8 shrink-0 items-center justify-center rounded-full border bg-card text-muted-foreground [&_svg]:size-3.5">
              <Icon />
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex items-start gap-2">
                <p className="min-w-0 flex-1 text-sm font-medium">{a.text}</p>
                <When at={a.at} now={now} />
              </div>
              {a.detail && <p className={cn("mt-0.5 text-[13px] text-muted-foreground", a.kind === "chat" && "italic")}>{a.kind === "chat" ? `“${a.detail}”` : a.detail}</p>}
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                <ContactAvatar person={actor} size={18} className="text-[8px]" />
                {actor.name}
              </p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function NoteEditor({ initial, onSave, onCancel, submit }: { initial: string; onSave: (text: string) => void; onCancel?: () => void; submit: string }) {
  const [text, setText] = React.useState(initial)
  const save = () => {
    if (!text.trim()) return
    onSave(text)
    if (!onCancel) setText("")
  }
  return (
    <div className="grid gap-2">
      <Textarea
        value={text}
        autoFocus={!!onCancel}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault()
            save()
          } else if (e.key === "Escape" && onCancel) {
            e.stopPropagation()
            onCancel()
          }
        }}
        placeholder="Add a note…"
        aria-label={onCancel ? "Edit note" : "Add a note"}
        className="min-h-20 resize-y text-sm"
      />
      <div className="flex items-center justify-end gap-2">
        <span className="mr-auto hidden items-center gap-1 text-[11px] text-muted-foreground sm:flex">
          <Kbd>Ctrl</Kbd>
          <Kbd>Enter</Kbd>
        </span>
        {onCancel && (
          <Button size="sm" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button size="sm" disabled={!text.trim() || text.trim() === initial.trim()} onClick={save}>
          {submit}
        </Button>
      </div>
    </div>
  )
}

/** Notes by you (editable) and your team (read-only), newest first. The contact's note is the first entry. */
export function ContactNotes({ contact: c, now }: { contact: Contact; now: number }) {
  const [editing, setEditing] = React.useState<string | null>(null)
  return (
    <div className="grid gap-4">
      <NoteEditor initial="" submit="Add note" onSave={(t) => commands.addNote(c.id, t)} />
      {c.notes.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">No notes yet.</p>}
      <ul className="grid gap-3">
        {c.notes.map((n) => {
          const author = actorOf(n.author, c)
          const mine = n.author === "me"
          return (
            <li key={n.id} className="group/note rounded-lg border bg-background p-3 dark:bg-input/20">
              <div className="flex items-center gap-2">
                <ContactAvatar person={author} size={24} className="text-[9px]" />
                <span className="text-[13px] font-medium">{author.name}</span>
                <When at={n.editedAt ?? n.at} now={now} />
                {n.editedAt && <span className="text-[11px] text-muted-foreground">· edited</span>}
                {mine && editing !== n.id && (
                  <span className="ml-auto flex opacity-0 transition-opacity group-hover/note:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100">
                    <IconButton label="Edit note" icon={<PencilIcon />} size="icon-sm" onClick={() => setEditing(n.id)} />
                    <IconButton label="Delete note" icon={<Trash2Icon />} size="icon-sm" onClick={() => commands.deleteNote(c.id, n.id)} className="hover:text-destructive" />
                  </span>
                )}
              </div>
              {editing === n.id ? (
                <div className="mt-2">
                  <NoteEditor
                    initial={n.text}
                    submit="Save"
                    onCancel={() => setEditing(null)}
                    onSave={(t) => {
                      commands.editNote(c.id, n.id, t)
                      setEditing(null)
                    }}
                  />
                </div>
              ) : (
                <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-foreground/85">{n.text}</p>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
