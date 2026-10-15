"use client"

import * as React from "react"
import { MicIcon, MicOffIcon, PhoneOffIcon, VideoIcon, VideoOffIcon, Volume2Icon, VolumeXIcon } from "lucide-react"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import * as A from "./actions"
import { ConversationAvatar, PersonAvatar } from "./avatars"
import { formatDuration } from "./format"
import { contactOf, titleOf } from "./selectors"
import { chat, newId, useChat } from "./store"

function Control({
  label,
  pressed,
  onClick,
  children,
  destructive,
}: {
  label: string
  pressed?: boolean
  onClick: () => void
  children: React.ReactNode
  destructive?: boolean
}) {
  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        aria-label={label}
        aria-pressed={pressed}
        onClick={onClick}
        className={cn(
          "inline-flex size-14 items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/60 [&_svg]:size-5",
          destructive
            ? "bg-destructive text-primary-foreground hover:bg-destructive/90"
            : pressed
              ? "bg-foreground text-background"
              : "border bg-background/70 text-foreground hover:bg-muted"
        )}
      >
        {children}
      </button>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  )
}

/** Demo call UI: rings, connects after a moment, counts the time; ending it leaves a line in the chat. */
export function CallOverlay() {
  const call = useChat((s) => s.call)
  const conversation = useChat((s) => (s.call ? s.conversations.find((c) => c.id === s.call!.conversationId) : undefined))
  const contacts = useChat((s) => s.contacts)
  const me = useChat((s) => s.me)
  const [connectedAt, setConnectedAt] = React.useState<number | null>(null)
  const [now, setNow] = React.useState(0)
  const [muted, setMuted] = React.useState(false)
  const [camera, setCamera] = React.useState(true)
  const [speaker, setSpeaker] = React.useState(true)

  const [lastCall, setLastCall] = React.useState(call)
  if (call !== lastCall) {
    setLastCall(call)
    if (call) {
      setConnectedAt(null)
      setMuted(false)
      setCamera(call.video)
      setSpeaker(true)
    }
  }

  const contact = contactOf(conversation, contacts)
  const answers = !contact || contact.presence !== "offline"

  React.useEffect(() => {
    if (!call) return
    const t = window.setTimeout(() => {
      if (answers) setConnectedAt(Date.now())
    }, 2600)
    return () => window.clearTimeout(t)
  }, [call, answers])

  React.useEffect(() => {
    if (!call) return
    const t = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(t)
  }, [call])

  if (!call || !conversation) return <Dialog open={false} />

  const title = titleOf(conversation, contacts)
  const seconds = connectedAt ? Math.max(0, (now - connectedAt) / 1000) : 0
  const end = () => {
    const kind = call.video ? "Video call" : "Call"
    const line = connectedAt ? `${kind} · ${formatDuration(seconds)}` : `${kind} cancelled`
    chat.apply((d) => A.addSystem(d, conversation.id, newId("sys"), line, Date.now()))
    toast(connectedAt ? `${kind} ended · ${formatDuration(seconds)}` : `${kind} cancelled`)
    chat.ui({ call: null })
  }

  return (
    <Dialog open onOpenChange={(o) => !o && end()}>
      <DialogContent
        showCloseButton={false}
        className="flex h-[min(640px,100dvh)] max-w-[calc(100%-2rem)] flex-col items-center justify-between overflow-hidden p-0 sm:max-w-md max-sm:h-dvh max-sm:max-w-full max-sm:rounded-none"
      >
        {/* The person's photo, blurred, sets the mood behind the call. */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-[-20%] scale-110 opacity-30 blur-3xl saturate-150 dark:opacity-25">
            <ConversationAvatar conversation={conversation} contacts={contacts} me={me} size={480} presence={false} className="size-full!" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-popover/40 via-popover/70 to-popover" />
        </div>

        <div className="relative flex w-full flex-col items-center px-6 pt-14 text-center">
          <div className="relative">
            {!connectedAt && (
              <>
                <span aria-hidden className="parley-ring absolute inset-0 rounded-full border-2 border-foreground/20" />
                <span aria-hidden className="parley-ring-delayed absolute inset-0 rounded-full border-2 border-foreground/20" />
              </>
            )}
            <ConversationAvatar conversation={conversation} contacts={contacts} me={me} size={128} presence={false} />
          </div>
          <DialogTitle className="mt-6 text-2xl font-semibold tracking-tight">{title}</DialogTitle>
          <DialogDescription className="mt-1 font-mono text-sm text-muted-foreground tabular-nums" aria-live="polite">
            {connectedAt ? formatDuration(seconds) : answers ? "Calling…" : "Ringing… no answer yet"}
          </DialogDescription>
          <p className="mt-1 text-xs text-muted-foreground">{call.video ? "Video call" : "Voice call"} · demo</p>
        </div>

        {camera && (
          <div className="absolute right-4 bottom-36 flex h-32 w-24 flex-col items-center justify-center gap-2 rounded-xl border bg-muted/80 shadow-lg backdrop-blur-sm">
            <PersonAvatar person={me} size={44} presenceTooltip={false} />
            <span className="text-[11px] text-muted-foreground">You</span>
          </div>
        )}

        <div className="relative flex w-full items-start justify-center gap-5 px-6 pt-6 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
          <Control label={muted ? "Unmute" : "Mute"} pressed={muted} onClick={() => setMuted((m) => !m)}>
            {muted ? <MicOffIcon /> : <MicIcon />}
          </Control>
          <Control label={camera ? "Camera" : "Camera off"} pressed={!camera} onClick={() => setCamera((c) => !c)}>
            {camera ? <VideoIcon /> : <VideoOffIcon />}
          </Control>
          <Control label="Speaker" pressed={!speaker} onClick={() => setSpeaker((s) => !s)}>
            {speaker ? <Volume2Icon /> : <VolumeXIcon />}
          </Control>
          <Control label="End" destructive onClick={end}>
            <PhoneOffIcon />
          </Control>
        </div>
      </DialogContent>
    </Dialog>
  )
}
