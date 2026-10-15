"use client"

import * as React from "react"
import { ArrowLeftIcon, CameraIcon, Trash2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PRESENCE_LABEL, SUGGESTED_CONTACT_IDS } from "@/lib/contacts"
import * as A from "./actions"
import { GroupAvatar, PersonAvatar } from "./avatars"
import { nav } from "./commands"
import { PeoplePicker, type Recipient } from "./people-picker"
import { chat, newId, useChat } from "./store"

const GROUP_REPLIES = ["Sounds good!", "I will take a look.", "Thanks everyone."]
const DM_REPLIES = ["Hi! 👋", "Thanks!", "Let me check."]

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve) => {
    const reader = new FileReader()
    reader.onload = () => {
      // Square, centred, 256 px: the same size as people's photos.
      const img = new window.Image()
      img.onload = () => {
        const canvas = document.createElement("canvas")
        canvas.width = 256
        canvas.height = 256
        const side = Math.min(img.naturalWidth, img.naturalHeight)
        canvas
          .getContext("2d")!
          .drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 256, 256)
        resolve(canvas.toDataURL("image/webp", 0.9))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

export function NewChatDialog() {
  const state = useChat((s) => s.newChat)
  const contacts = useChat((s) => s.contacts)
  const [tab, setTab] = React.useState<"message" | "group">(state.tab)
  const [step, setStep] = React.useState<1 | 2>(1)
  const [members, setMembers] = React.useState<Recipient[]>([])
  const [name, setName] = React.useState("")
  const [photo, setPhoto] = React.useState("")
  const fileRef = React.useRef<HTMLInputElement>(null)

  const [wasOpen, setWasOpen] = React.useState(state.open)
  if (state.open !== wasOpen) {
    setWasOpen(state.open)
    if (state.open) {
      setTab(state.tab)
      setStep(1)
      setMembers([])
      setName("")
      setPhoto("")
    }
  }

  const people = React.useMemo(() => SUGGESTED_CONTACT_IDS.map((id) => contacts[id]).filter(Boolean), [contacts])
  const memberIds = members.filter((r) => r.kind === "contact").map((r) => (r as { id: string }).id)
  const close = () => chat.ui({ newChat: { open: false, tab } })

  const startDirect = (contactId: string) => {
    let id = ""
    chat.apply((d) => {
      const [next, cid] = A.ensureDirect(d, contactId, Date.now(), DM_REPLIES)
      id = cid
      return next
    })
    close()
    nav.open(id)
  }

  const createGroup = () => {
    const groupName = name.trim()
    if (!groupName || !memberIds.length) return
    const id = newId("group")
    chat.apply((d) =>
      A.createGroup(d, {
        id,
        name: groupName,
        photo: photo || undefined,
        memberIds,
        quickReplies: GROUP_REPLIES,
        now: Date.now(),
        systemIds: [newId("sys"), newId("sys")],
      })
    )
    close()
    nav.open(id)
  }

  return (
    <Dialog open={state.open} onOpenChange={(o) => (o ? null : close())}>
      <DialogContent className="gap-4 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New chat</DialogTitle>
          <DialogDescription>Message one person, or bring a few people together in a group.</DialogDescription>
        </DialogHeader>
        <Tabs value={tab} onValueChange={(v) => setTab(v as "message" | "group")} className="gap-4">
          <TabsList className="w-full">
            <TabsTrigger value="message">New message</TabsTrigger>
            <TabsTrigger value="group">New group</TabsTrigger>
          </TabsList>

          <TabsContent value="message">
            <Command className="rounded-lg border">
              <CommandInput placeholder="Search people..." autoFocus />
              <CommandList className="h-[320px] max-h-none">
                <CommandEmpty>No people found.</CommandEmpty>
                <CommandGroup heading="People">
                  {people.map((p) => (
                    <CommandItem key={p.id} value={`${p.name} ${p.email}`} onSelect={() => startDirect(p.id)} className="gap-3 py-2">
                      <PersonAvatar person={p} size={32} presence={p.presence} presenceTooltip={false} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{p.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {p.role} · {PRESENCE_LABEL[p.presence]}
                        </span>
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </TabsContent>

          <TabsContent value="group">
            {step === 1 ? (
              <PeoplePicker
                people={people}
                selected={members}
                onChange={setMembers}
                allowEmails={false}
                label="Members:"
                placeholder="Search people..."
                listLabel="People"
                listHeight={256}
              />
            ) : (
              <div className="grid gap-4">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    aria-label="Upload a group photo"
                    className="group/photo relative shrink-0 rounded-[22px] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    <GroupAvatar name={name || "New group"} members={memberIds.map((id) => contacts[id]).filter(Boolean)} photo={photo || undefined} size={72} />
                    <span className="absolute inset-0 flex items-center justify-center rounded-[20px] bg-foreground/45 text-background opacity-0 transition-opacity group-hover/photo:opacity-100 group-focus-visible/photo:opacity-100">
                      <CameraIcon className="size-5" />
                    </span>
                  </button>
                  <div className="grid flex-1 gap-1.5">
                    <Label htmlFor="group-name">Group name</Label>
                    <Input
                      id="group-name"
                      autoFocus
                      placeholder="e.g. Launch crew"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && createGroup()}
                      maxLength={60}
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span>Photo:</span>
                  <Button type="button" variant="outline" size="xs" onClick={() => fileRef.current?.click()}>
                    <CameraIcon />
                    Upload
                  </Button>
                  {photo ? (
                    <Button type="button" variant="ghost" size="xs" onClick={() => setPhoto("")}>
                      <Trash2Icon />
                      Use members’ photos
                    </Button>
                  ) : (
                    <span>or keep the members’ photos</span>
                  )}
                </div>
                <div className="rounded-lg border p-3">
                  <p className="mb-2 text-xs font-medium text-muted-foreground">
                    {memberIds.length + 1} members, you included
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {memberIds.map((id) => contacts[id]).filter(Boolean).map((p) => (
                      <span key={p.id} className="inline-flex h-7 items-center gap-1.5 rounded-full bg-muted pr-2.5 pl-0.5 text-[13px]">
                        <PersonAvatar person={p} size={22} presenceTooltip={false} />
                        {p.name}
                      </span>
                    ))}
                  </div>
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  tabIndex={-1}
                  aria-hidden
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    if (file) setPhoto(await readAsDataUrl(file))
                    e.target.value = ""
                  }}
                />
              </div>
            )}
          </TabsContent>
        </Tabs>
        {tab === "group" && (
          <DialogFooter>
            {step === 2 && (
              <Button type="button" variant="ghost" className="sm:mr-auto" onClick={() => setStep(1)}>
                <ArrowLeftIcon />
                Back
              </Button>
            )}
            <Button type="button" variant="outline" onClick={close}>
              Cancel
            </Button>
            {step === 1 ? (
              <Button type="button" disabled={!memberIds.length} onClick={() => setStep(2)}>
                Next{memberIds.length > 0 && <span className="font-mono tabular-nums">({memberIds.length})</span>}
              </Button>
            ) : (
              <Button type="button" disabled={!name.trim()} onClick={createGroup}>
                Create group
              </Button>
            )}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}
