"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, motion } from "motion/react"
import {
  Maximize2Icon,
  Minimize2Icon,
  MinusIcon,
  MoreVerticalIcon,
  PaperclipIcon,
  SaveIcon,
  SendIcon,
  Trash2Icon,
  UploadIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { Editor, type RichTextHandle } from "./editor"
import { attachmentKind, fileSize, isEmail } from "./format"
import { useReducedMotionPref } from "./hooks"
import { modKey } from "./keys"
import { useMail, useMailActions, useMailContext } from "./mail-context"
import { ActionButton, Hint } from "./parts"
import { RecipientInput } from "./recipient-input"
import type { ComposeMode, ComposeSession, Draft } from "./types"

/** Mounts the Compose window while a session is open. */
export function ComposeHost() {
  const compose = useMail((s) => s.compose)
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
  if (!mounted) return null
  return createPortal(<AnimatePresence>{compose && <ComposeWindow key={compose.key} session={compose} />}</AnimatePresence>, document.body)
}

const AUTOSAVE_MS = 1500

/**
 * A floating window docked bottom-right (expanded, minimized to a bar, or full screen), and a full-screen sheet
 * on phones: recipient chips, Cc/Bcc, subject, rich text, attachments by picker or drop, autosave to Drafts,
 * Send with Undo.
 */
function ComposeWindow({ session }: { session: ComposeSession }) {
  const actions = useMailActions()
  const { config } = useMailContext()
  const reduce = useReducedMotionPref()
  const phone = config.layout === "one"
  const mode: ComposeMode = phone && session.mode !== "minimized" ? "fullscreen" : session.mode
  const initial = session.initial

  const [to, setTo] = React.useState(initial.to)
  const [cc, setCc] = React.useState(initial.cc)
  const [bcc, setBcc] = React.useState(initial.bcc)
  const [showCc, setShowCc] = React.useState(initial.cc.length > 0)
  const [showBcc, setShowBcc] = React.useState(initial.bcc.length > 0)
  const [subject, setSubject] = React.useState(initial.subject)
  const [html, setHtml] = React.useState(initial.html)
  const [files, setFiles] = React.useState(initial.attachments)
  const [dragging, setDragging] = React.useState(false)
  const [confirm, setConfirm] = React.useState(false)
  const [savedAt, setSavedAt] = React.useState<number | null>(null)
  const draftId = React.useRef(session.draftId)
  const editor = React.useRef<RichTextHandle>(null)
  const fileInput = React.useRef<HTMLInputElement>(null)
  const dragDepth = React.useRef(0)

  const draft = (): Draft => ({ to, cc, bcc, subject, html: editor.current?.getHTML() ?? html, attachments: files })
  const hasContent = to.length + cc.length + bcc.length + files.length > 0 || !!subject.trim() || !!html
  const recipients = [...to, ...cc, ...bcc]
  const valid = recipients.length > 0 && recipients.every(isEmail)
  const title = subject.trim() ? subject.trim() : "New Message"

  // Autosave into Drafts a moment after the last change. Once the window is sent, discarded or closed it saves
  // nothing more, even while it animates out.
  const first = React.useRef(true)
  const done = React.useRef(false)
  const autosave = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const finish = () => {
    done.current = true
    clearTimeout(autosave.current)
  }
  React.useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (!hasContent || done.current) return
    autosave.current = setTimeout(() => {
      if (done.current) return
      draftId.current = actions.saveDraft(draft(), draftId.current)
      setSavedAt(Date.now())
    }, AUTOSAVE_MS)
    return () => clearTimeout(autosave.current)
    // Runs when the content changes; draft() reads the same values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to, cc, bcc, subject, html, files])

  const setMode = (next: ComposeMode) => actions.setComposeMode(next)

  const sent = React.useRef(false)
  const send = () => {
    if (!valid || sent.current) return
    sent.current = true
    finish()
    const message = draft()
    const savedAs = draftId.current
    const { undo } = actions.send(message, savedAs)
    config.onSend?.(message)
    actions.closeCompose()
    toast("Message sent", {
      duration: 5000,
      action: {
        label: "Undo",
        onClick: () => {
          // Undo puts the autosaved draft back too: reopen that same draft, not a copy of it.
          undo()
          actions.openCompose(message, savedAs)
          toast("Sending undone")
        },
      },
    })
  }

  const saveNow = () => {
    draftId.current = actions.saveDraft(draft(), draftId.current)
    setSavedAt(Date.now())
    toast("Draft saved")
  }

  const close = () => {
    finish()
    // Closing keeps what was written as a draft, like any mail client.
    if (hasContent) {
      draftId.current = actions.saveDraft(draft(), draftId.current)
      toast("Draft saved", { description: "Find it in Drafts." })
    }
    actions.closeCompose()
  }

  const discard = () => {
    if (hasContent) setConfirm(true)
    else actions.closeCompose()
  }

  const discardNow = () => {
    finish()
    const id = draftId.current
    if (id) actions.change([id], () => null)
    actions.closeCompose()
    setConfirm(false)
    toast("Draft discarded")
  }

  const addFiles = (list: FileList | null) => {
    if (!list?.length) return
    // Copy now: the input is cleared right after, which empties the live FileList.
    const picked = [...list]
    setFiles((current) => [
      ...current,
      ...picked.map((f) => ({
        id: `${f.name}-${f.size}-${f.lastModified}`,
        name: f.name,
        size: f.size,
        kind: attachmentKind(f.name, f.type),
        url: URL.createObjectURL(f),
      })),
    ])
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    // The editor handles its own ⌘↵ and marks the event as handled.
    if (event.defaultPrevented) return
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      send()
    }
    if (event.key === "Escape" && mode === "fullscreen" && !phone) {
      event.preventDefault()
      setMode("expanded")
    }
  }

  const transition = { duration: reduce ? 0 : 0.2, ease: [0.2, 0, 0, 1] as const }
  const windowRef = React.useRef<HTMLDivElement>(null)
  useInertBehind(windowRef, mode === "fullscreen")

  if (mode === "minimized")
    return (
      <motion.div
        role="dialog"
        aria-label={`Compose Mail — ${title}, minimized`}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 16 }}
        transition={transition}
        className="fixed right-4 bottom-0 z-50 w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-t-xl border border-b-0 bg-popover text-popover-foreground shadow-2xl"
      >
        <div className="flex h-11 items-center gap-1 pr-1.5 pl-1">
          <button
            type="button"
            onClick={() => setMode("expanded")}
            className="flex h-9 min-w-0 flex-1 items-center rounded-md px-2.5 text-left text-sm font-medium outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="truncate">
              Compose Mail <span className="text-muted-foreground">— {title}</span>
            </span>
          </button>
          <ActionButton
            label="Expand"
            icon={Maximize2Icon}
            size="icon-xs"
            className="size-7"
            tooltipSide="top"
            onClick={() => setMode("expanded")}
          />
          <ActionButton label="Close" icon={XIcon} size="icon-xs" className="size-7" tooltipSide="top" onClick={close} />
        </div>
      </motion.div>
    )

  const full = mode === "fullscreen"

  return (
    <>
      {full && !phone && (
        <motion.div
          aria-hidden
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={transition}
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]"
          onClick={() => setMode("expanded")}
        />
      )}
      <motion.div
        ref={windowRef}
        role="dialog"
        aria-modal={mode === "fullscreen" || undefined}
        aria-labelledby={`compose-title-${session.key}`}
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
        transition={transition}
        onKeyDown={onKeyDown}
        onDragEnter={(e) => {
          if (![...e.dataTransfer.types].includes("Files")) return
          dragDepth.current++
          setDragging(true)
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={() => {
          dragDepth.current = Math.max(0, dragDepth.current - 1)
          if (dragDepth.current === 0) setDragging(false)
        }}
        onDrop={(e) => {
          e.preventDefault()
          dragDepth.current = 0
          setDragging(false)
          addFiles(e.dataTransfer.files)
        }}
        className={cn(
          "fixed z-50 flex flex-col overflow-hidden bg-popover text-popover-foreground",
          // Phones: 40 px tap targets, and 16 px text so iOS doesn't zoom into fields.
          phone &&
            "[&_.ProseMirror]:text-base [&_button:is([data-slot=button],[data-slot=tooltip-trigger]):not([data-hit])]:min-h-10 [&_button:is([data-slot=button],[data-slot=tooltip-trigger]):not([data-hit])]:min-w-10 [&_input]:text-base [&_label]:text-[15px]",
          phone
            ? "inset-0"
            : full
              ? "inset-x-[max(1.5rem,calc((100vw-60rem)/2))] inset-y-[max(1.5rem,6vh)] rounded-xl border shadow-2xl"
              : "right-4 bottom-0 h-[min(620px,calc(100dvh-2rem))] w-[min(560px,calc(100vw-2rem))] rounded-t-xl border border-b-0 shadow-2xl",
        )}
      >
        {/* Header: title, minimize, full screen, close. Never scrolls away. */}
        <div className="flex h-11 shrink-0 items-center gap-1 border-b bg-muted/40 pr-1.5 pl-4">
          <h2 id={`compose-title-${session.key}`} className="min-w-0 flex-1 truncate text-sm font-medium">
            Compose Mail <span className="text-muted-foreground">— {title}</span>
          </h2>
          {!phone && (
            <>
              <ActionButton
                label="Minimize"
                icon={MinusIcon}
                size="icon-xs"
                className="size-7"
                tooltipSide="top"
                onClick={() => setMode("minimized")}
              />
              <ActionButton
                label={full ? "Exit full screen" : "Full screen"}
                icon={full ? Minimize2Icon : Maximize2Icon}
                size="icon-xs"
                className="size-7"
                tooltipSide="top"
                onClick={() => setMode(full ? "expanded" : "fullscreen")}
              />
            </>
          )}
          <ActionButton label="Close" icon={XIcon} size="icon-xs" className="size-7" tooltipSide="top" onClick={close} />
        </div>

        {/* Fields */}
        <div className="shrink-0 divide-y border-b px-4">
          <RecipientInput
            id={`compose-to-${session.key}`}
            label="To"
            value={to}
            onChange={setTo}
            placeholder="Recipients"
            autoFocus={to.length === 0}
            trailing={
              <span className="ml-auto flex shrink-0 items-center text-sm">
                <CcToggle label="Cc" shown={showCc} onShow={() => setShowCc(true)} large={phone} />
                <span className="text-muted-foreground/50">|</span>
                <CcToggle label="Bcc" shown={showBcc} onShow={() => setShowBcc(true)} large={phone} />
              </span>
            }
          />
          {showCc && (
            <RecipientInput
              id={`compose-cc-${session.key}`}
              label="Cc"
              value={cc}
              onChange={setCc}
              placeholder="Carbon copy recipients"
              autoFocus
            />
          )}
          {showBcc && (
            <RecipientInput
              id={`compose-bcc-${session.key}`}
              label="Bcc"
              value={bcc}
              onChange={setBcc}
              placeholder="Blind carbon copy recipients"
              autoFocus
            />
          )}
          <div className="flex min-h-10 items-center gap-1">
            <label htmlFor={`compose-subject-${session.key}`} className="w-14 shrink-0 text-sm text-muted-foreground">
              Subject
            </label>
            <input
              data-field
              id={`compose-subject-${session.key}`}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Email subject"
              autoComplete="off"
              autoFocus={to.length > 0 && !subject}
              className={cn("min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground", phone ? "h-11" : "h-9")}
            />
          </div>
        </div>

        {/* Body: the only part that scrolls, so the header and footer stay put on short screens. */}
        <Editor
          ref={editor}
          initialHTML={initial.html}
          placeholder="Write your message…"
          ariaLabel="Message body"
          toolbar="full"
          toolbarPosition="top"
          autoFocus={to.length > 0 && !!subject}
          onChange={(value, empty) => setHtml(empty ? "" : value)}
          onSubmit={send}
          className="min-h-0 flex-1 [&>[role=toolbar]]:shrink-0 [&>[role=toolbar]]:border-b [&>[role=toolbar]]:px-3 [&>[role=toolbar]]:py-1"
          contentClassName="min-h-0 flex-1 overflow-y-auto px-4 py-3"
        />

        {files.length > 0 && (
          <ul className="flex max-h-24 shrink-0 flex-wrap gap-1.5 overflow-y-auto border-t px-4 py-2.5" aria-label="Attachments">
            {files.map((f) => (
              <li
                key={f.id}
                className="inline-flex h-7 max-w-full items-center gap-1.5 rounded-full bg-muted pr-1 pl-2.5 text-xs ring-1 ring-border ring-inset"
              >
                <PaperclipIcon className="size-3 text-muted-foreground" />
                <span className="max-w-44 truncate font-medium">{f.name}</span>
                <span className="font-mono text-muted-foreground tabular-nums">{fileSize(f.size)}</span>
                <button
                  type="button"
                  aria-label={`Remove ${f.name}`}
                  onClick={() => setFiles((list) => list.filter((x) => x.id !== f.id))}
                  className="flex size-5 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <XIcon className="size-3" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* Footer */}
        <div className="flex h-14 shrink-0 items-center gap-1 border-t px-3">
          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={valid ? -1 : 0} className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Button onClick={send} disabled={!valid} className="gap-2">
                  <SendIcon />
                  Send
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent side="top">
              <Hint
                label={valid ? "Send" : recipients.length ? "Fix the addresses in red first" : "Add a recipient first"}
                keys={valid ? `${modKey()} ↵` : undefined}
              />
            </TooltipContent>
          </Tooltip>
          <ActionButton
            label="Attach files"
            icon={PaperclipIcon}
            tooltipSide="top"
            onClick={() => fileInput.current?.click()}
            className="ml-1"
          />
          <span aria-live="polite" className="ml-2 hidden truncate text-xs text-muted-foreground sm:inline">
            {savedAt ? "Draft saved" : ""}
          </span>
          <div className="ml-auto flex items-center gap-0.5">
            <DropdownMenu>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="More options"
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <MoreVerticalIcon />
                    </Button>
                  </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent side="top">More options</TooltipContent>
              </Tooltip>
              <DropdownMenuContent align="end" side="top" className="w-48">
                <DropdownMenuItem disabled={!hasContent} onSelect={saveNow}>
                  <SaveIcon />
                  Save draft
                </DropdownMenuItem>
                {!phone && (
                  <DropdownMenuItem onSelect={() => setMode("minimized")}>
                    <MinusIcon />
                    Minimize
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onSelect={() => fileInput.current?.click()}>
                  <PaperclipIcon />
                  Attach files
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={discard}>
                  <Trash2Icon />
                  Discard
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <ActionButton label="Discard" icon={Trash2Icon} tooltipSide="top" onClick={discard} />
          </div>
        </div>

        <input
          ref={fileInput}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            addFiles(e.target.files)
            e.target.value = ""
          }}
        />

        {dragging && (
          <div className="pointer-events-none absolute inset-2 z-10 flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-ring bg-popover/90 text-sm font-medium backdrop-blur-sm">
            <UploadIcon className="size-6 text-muted-foreground" />
            Drop files to attach
          </div>
        )}
      </motion.div>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard this message?</AlertDialogTitle>
            <AlertDialogDescription>
              What you’ve written, its recipients and its attachments will be deleted. This can’t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction onClick={discardNow} className="bg-destructive text-white hover:bg-destructive/90 dark:bg-destructive/60">
              Discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

function CcToggle({ label, shown, onShow, large }: { label: string; shown: boolean; onShow: () => void; large?: boolean }) {
  return (
    <button
      type="button"
      onClick={onShow}
      disabled={shown}
      aria-label={`Add ${label} recipients`}
      className={cn(
        "rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40",
        large ? "h-10 min-w-10 px-2" : "px-1.5 py-1",
      )}
    >
      {label}
    </button>
  )
}

/**
 * While a window covers the page, everything else in <body> is inert (no focus, no clicks, hidden from screen
 * readers), except toasts, so Undo stays reachable.
 */
function useInertBehind(ref: React.RefObject<HTMLElement | null>, active: boolean) {
  React.useEffect(() => {
    const el = ref.current
    if (!active || !el) return
    const own = [...document.body.children].find((child) => child.contains(el))
    const others = [...document.body.children].filter(
      (child): child is HTMLElement =>
        child !== own &&
        child instanceof HTMLElement &&
        !child.inert &&
        !child.querySelector("[data-sonner-toaster]") &&
        child.tagName !== "SCRIPT",
    )
    others.forEach((child) => (child.inert = true))
    return () => others.forEach((child) => (child.inert = false))
  }, [ref, active])
}
