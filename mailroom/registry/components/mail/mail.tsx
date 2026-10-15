"use client"

import * as React from "react"
import { AnimatePresence, motion } from "motion/react"
import { MenuIcon, PenSquareIcon } from "lucide-react"
import { useDefaultLayout, type LayoutStorage } from "react-resizable-panels"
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
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { ComposeHost } from "./compose-window"
import { createMailData } from "./data"
import { preloadEditor } from "./editor"
import { useReducedMotionPref, useWidth } from "./hooks"
import {
  createBus,
  MailProvider,
  useMail,
  useMailActions,
  useMailContext,
  useMailEvent,
  type MailConfig,
  type MailLayout,
} from "./mail-context"
import { MailList } from "./mail-list"
import { MailSidebar } from "./mail-sidebar"
import { patches, createMailStore } from "./store"
import { ShortcutsDialog, useMailShortcuts } from "./shortcuts"
import { ThreadView } from "./thread-view"
import type { Draft, FolderId, MailData, ReplyMode, Thread } from "./types"
import { readUrl, useUrlSync } from "./url-state"
import { useThreadActions } from "./use-thread-actions"

export interface MailProps {
  /** Your mailbox; the demo data when left out. See types.ts for the shape. */
  data?: MailData
  /** The folder to start in (the address bar wins when `urlState` is on). */
  defaultFolder?: FolderId
  /** The conversation open at first, by thread id (the address bar wins when `urlState` is on). */
  defaultThreadId?: string
  /** Mirror ?folder=…&label=…&id=… in the address bar, so views can be linked and Back works. */
  urlState?: boolean
  /** Gmail-style keyboard shortcuts (press ? for the list). */
  shortcuts?: boolean
  /** Mount a sonner <Toaster />. Turn off when your app already has one. */
  toaster?: boolean
  /** How long the list shows its loading skeleton on first load and when the folder changes, in ms (0 = never). */
  loadingDelay?: number
  /** Where pane sizes are remembered in localStorage. */
  storageKey?: string
  /** Called when a new message is sent (after it lands in Sent). */
  onSend?: (draft: Draft) => void
  /** Called when a reply or forward is sent from a conversation. */
  onReply?: (thread: Thread, mode: ReplyMode, html: string) => void
  className?: string
}

/** Widths at which the mail switches layout: three panes, two, or one screen at a time. */
const THREE_PANES = 900
const TWO_PANES = 640

/**
 * A complete mail client: folders and labels, a list with search, sort and multi-select, threaded conversations
 * with an inline reply, and a Compose window. It fills its parent; give the parent a height.
 */
export function Mail({
  data,
  defaultFolder = "inbox",
  defaultThreadId,
  urlState = false,
  shortcuts = true,
  toaster = true,
  loadingDelay = 320,
  storageKey = "mail",
  onSend,
  onReply,
  className,
}: MailProps) {
  const [store] = React.useState(() => {
    const url = urlState ? readUrl() : {}
    return createMailStore(data ?? createMailData(), {
      folder: url.folder ?? defaultFolder,
      label: url.label ?? null,
      selectedId: url.selectedId ?? defaultThreadId ?? null,
    })
  })
  const [bus] = React.useState(createBus)
  const root = React.useRef<HTMLDivElement>(null)
  const width = useWidth(root)
  const layout: MailLayout | null = width === null ? null : width >= THREE_PANES ? "three" : width >= TWO_PANES ? "two" : "one"
  const [deleting, setDeleting] = React.useState<string[] | null>(null)
  const [help, setHelp] = React.useState(false)

  const config = React.useMemo<MailConfig>(() => ({ layout: layout ?? "three", onSend, onReply }), [layout, onSend, onReply])
  const value = React.useMemo(
    () => ({ store, config, emit: bus.emit, subscribe: bus.subscribe, requestDelete: setDeleting, showShortcuts: () => setHelp(true) }),
    [store, config, bus],
  )

  useUrlSync(store, urlState)

  return (
    <MailProvider value={value}>
      <TooltipProvider delayDuration={300} skipDelayDuration={200}>
        <div
          ref={root}
          data-layout={layout ?? undefined}
          className={cn(
            "relative isolate flex h-full min-h-[460px] w-full min-w-0 overflow-hidden bg-background text-foreground",
            layout !== "one" && "rounded-xl border shadow-xs",
            // Phones: every button is at least a 40 px tap target.
            "data-[layout=one]:[&_button:is([data-slot=button],[data-slot=tooltip-trigger]):not([data-hit])]:min-h-10 data-[layout=one]:[&_button:is([data-slot=button],[data-slot=tooltip-trigger]):not([data-hit])]:min-w-10",
            // …and 16 px text in fields, so iOS doesn't zoom in when one is focused.
            "data-[layout=one]:[&_.ProseMirror]:text-base",
            className,
          )}
        >
          {layout === null ? (
            <ShellSkeleton />
          ) : (
            <Layout
              layout={layout}
              shortcuts={shortcuts}
              loadingDelay={loadingDelay}
              storageKey={storageKey}
              onHelp={() => setHelp(true)}
            />
          )}
        </div>
        <ComposeHost />
        <DeleteDialog ids={deleting} onClose={() => setDeleting(null)} />
        <ShortcutsDialog open={help} onOpenChange={setHelp} />
        {toaster && <Toaster position={layout === "one" ? "top-center" : "bottom-left"} closeButton={false} />}
      </TooltipProvider>
    </MailProvider>
  )
}

/** Effects that belong to the mailbox as a whole, then the layout for the width. */
function Layout({
  layout,
  shortcuts,
  loadingDelay,
  storageKey,
  onHelp,
}: {
  layout: MailLayout
  shortcuts: boolean
  loadingDelay: number
  storageKey: string
  onHelp: () => void
}) {
  const { store } = useMailContext()
  const folder = useMail((s) => s.view.folder)
  const label = useMail((s) => s.view.label)
  const selectedId = useMail((s) => s.selectedId)
  const actions = useMailActions()
  const [foldersOpen, setFoldersOpen] = React.useState(false)

  // The skeleton on first load and on every folder change.
  React.useEffect(() => {
    if (loadingDelay <= 0) return actions.setLoading(false)
    actions.setLoading(true)
    const id = setTimeout(() => actions.setLoading(false), loadingDelay)
    return () => clearTimeout(id)
  }, [folder, label, loadingDelay, actions])

  // Opening a conversation reads it.
  React.useEffect(() => {
    if (!selectedId) return
    const thread = store.getState().threads.find((t) => t.id === selectedId)
    if (thread?.unread) store.getState().actions.change([selectedId], patches.read(true))
  }, [selectedId, store])

  // Snoozed conversations come back on time.
  React.useEffect(() => {
    const wake = () => {
      const woken = store.getState().actions.wakeSnoozed()
      if (woken.length)
        toast(
          woken.length === 1
            ? "A snoozed conversation is back in your Inbox"
            : `${woken.length} snoozed conversations are back in your Inbox`,
        )
    }
    const id = setInterval(wake, 20_000)
    return () => clearInterval(id)
  }, [store])

  // The editor comes in the background once the page is quiet.
  React.useEffect(() => {
    const idle = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 1200))
    const cancel = window.cancelIdleCallback ?? window.clearTimeout
    const id = idle(() => preloadEditor())
    return () => cancel(id)
  }, [])

  useMailEvent((event) => {
    if (event.type === "open-folders") setFoldersOpen(true)
  })

  /** Opens a conversation from the list: drafts go to Compose. */
  const open = React.useCallback(
    (id: string) => {
      const thread = store.getState().threads.find((t) => t.id === id)
      if (thread?.folder === "drafts" && thread.draft) store.getState().actions.openCompose(thread.draft, thread.id)
    },
    [store],
  )

  useMailShortcuts({
    enabled: shortcuts,
    onOpen: open,
    onBack: () => {
      if (layout !== "one" || !store.getState().selectedId) return false
      store.getState().actions.select(null)
      return true
    },
    onHelp,
  })

  const menu = (
    <Button variant="ghost" size="icon" aria-label="Open folders" onClick={() => setFoldersOpen(true)} className="-ml-1.5 shrink-0">
      <MenuIcon />
    </Button>
  )

  return (
    <>
      {layout === "three" && <ThreePanes storageKey={storageKey} onOpen={open} />}
      {layout === "two" && <TwoPanes storageKey={storageKey} onOpen={open} leading={menu} />}
      {layout === "one" && <OnePane onOpen={open} leading={menu} />}
      {layout !== "three" && (
        <Sheet open={foldersOpen} onOpenChange={setFoldersOpen}>
          <SheetContent side="left" showCloseButton={false} className="w-[min(18rem,85vw)] gap-0 p-0" aria-describedby={undefined}>
            <SheetTitle className="sr-only">Folders</SheetTitle>
            <MailSidebar onNavigate={() => setFoldersOpen(false)} />
          </SheetContent>
        </Sheet>
      )}
    </>
  )
}

/** localStorage that never throws (private windows, blocked storage). */
const safeStorage: LayoutStorage = {
  getItem: (key) => {
    try {
      return window.localStorage.getItem(key)
    } catch {
      return null
    }
  },
  setItem: (key, value) => {
    try {
      window.localStorage.setItem(key, value)
    } catch {
      // Sizes just aren't remembered.
    }
  },
}

const HANDLE = cn(
  "transition-colors duration-150 hover:bg-ring/60 focus-visible:bg-ring data-[separator=active]:bg-ring",
  "[&>div]:opacity-0 [&>div]:transition-opacity [&>div]:duration-150 hover:[&>div]:opacity-100 focus-visible:[&>div]:opacity-100 data-[separator=active]:[&>div]:opacity-100",
)

function ThreePanes({ storageKey, onOpen }: { storageKey: string; onOpen: (id: string) => void }) {
  const { defaultLayout, onLayoutChanged } = useDefaultLayout({ id: `${storageKey}-panes-3`, storage: safeStorage })
  const [collapsed, setCollapsed] = React.useState(false)
  return (
    <ResizablePanelGroup orientation="horizontal" defaultLayout={defaultLayout} onLayoutChanged={onLayoutChanged}>
      <ResizablePanel
        id="folders"
        defaultSize="17%"
        minSize={196}
        maxSize={300}
        collapsible
        collapsedSize={60}
        onResize={(size) => setCollapsed(size.inPixels < 120)}
        className="min-w-0"
      >
        <MailSidebar collapsed={collapsed} />
      </ResizablePanel>
      <ResizableHandle withHandle className={HANDLE} />
      <ResizablePanel id="list" defaultSize="32%" minSize={300} maxSize="50%" className="min-w-0">
        <MailList onOpen={onOpen} />
      </ResizablePanel>
      <ResizableHandle withHandle className={HANDLE} />
      <ResizablePanel id="thread" defaultSize="51%" minSize={380} className="min-w-0">
        <ThreadView />
      </ResizablePanel>
    </ResizablePanelGroup>
  )
}

function TwoPanes({ storageKey, onOpen, leading }: { storageKey: string; onOpen: (id: string) => void; leading: React.ReactNode }) {
  const { defaultLayout, onLayoutChanged } = useDefaultLayout({ id: `${storageKey}-panes-2`, storage: safeStorage })
  return (
    <ResizablePanelGroup orientation="horizontal" defaultLayout={defaultLayout} onLayoutChanged={onLayoutChanged}>
      <ResizablePanel id="list" defaultSize="42%" minSize={280} maxSize="60%" className="min-w-0">
        <MailList onOpen={onOpen} leading={leading} />
      </ResizablePanel>
      <ResizableHandle withHandle className={HANDLE} />
      <ResizablePanel id="thread" defaultSize="58%" minSize={320} className="min-w-0">
        <ThreadView />
      </ResizablePanel>
    </ResizablePanelGroup>
  )
}

function OnePane({ onOpen, leading }: { onOpen: (id: string) => void; leading: React.ReactNode }) {
  const selectedId = useMail((s) => s.selectedId)
  const { select, openCompose } = useMailActions()
  const reduce = useReducedMotionPref()
  const showThread = !!selectedId
  const transition = { duration: reduce ? 0 : 0.22, ease: [0.2, 0, 0, 1] as const }

  return (
    <div className="relative flex min-w-0 flex-1 overflow-hidden">
      <div className="flex min-w-0 flex-1 flex-col" inert={showThread}>
        <MailList onOpen={onOpen} leading={leading} />
      </div>
      <AnimatePresence initial={false}>
        {showThread && (
          <motion.div
            key="thread"
            initial={reduce ? { opacity: 0 } : { x: "100%" }}
            animate={reduce ? { opacity: 1 } : { x: 0 }}
            exit={reduce ? { opacity: 0 } : { x: "100%" }}
            transition={transition}
            className="absolute inset-0 z-10 flex flex-col bg-background shadow-[-8px_0_24px_-12px_rgb(0_0_0/0.2)]"
          >
            <ThreadView onBack={() => select(null)} />
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {!showThread && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={transition}
            className="absolute right-4 bottom-4 z-20"
          >
            <Button
              size="icon-lg"
              aria-label="Compose"
              onClick={() => openCompose()}
              className="size-14 rounded-2xl shadow-lg [&_svg:not([class*='size-'])]:size-5"
            >
              <PenSquareIcon />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function DeleteDialog({ ids, onClose }: { ids: string[] | null; onClose: () => void }) {
  const actions = useThreadActions()
  const n = ids?.length ?? 0
  return (
    <AlertDialog open={!!ids} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{n > 1 ? `Delete ${n} conversations forever?` : "Delete this conversation forever?"}</AlertDialogTitle>
          <AlertDialogDescription>
            {n > 1 ? "They" : "It"} will be removed from Trash for good, with every message and attachment.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              if (ids) actions.deleteNow(ids)
              onClose()
            }}
            className="bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:bg-destructive/60"
          >
            Delete forever
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function ShellSkeleton() {
  return (
    <div className="flex flex-1" aria-hidden>
      <div className="hidden w-[17%] min-w-48 shrink-0 border-r bg-sidebar p-3 lg:block">
        <Skeleton className="h-9 w-full" />
        <div className="mt-6 grid gap-2">
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} className="h-7 w-full" />
          ))}
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col border-r md:max-w-[42%] lg:max-w-[32%]">
        <div className="flex h-14 items-center border-b px-4">
          <Skeleton className="h-5 w-24" />
        </div>
        <div className="grid gap-3 p-4">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </div>
      <div className="hidden flex-1 md:block">
        <div className="h-14 border-b" />
      </div>
    </div>
  )
}
