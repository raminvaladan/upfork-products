"use client"

import * as React from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { PlusIcon } from "lucide-react"
import { useShallow } from "zustand/react/shallow"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { TooltipProvider } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { BulkActionBar } from "./bulk-bar"
import { commands } from "./commands"
import { ContactDetail } from "./contact-detail"
import { ContactGrid } from "./contact-grid"
import { ContactList } from "./contact-list"
import { ContactTable } from "./contact-table"
import { DEMO_PHOTOS } from "./data"
import { ConfirmDialog, NewContactDialog, ShortcutsDialog } from "./dialogs"
import { NoContactSelected } from "./empty-state"
import { LinksContext, useLayout, usePreloadedPhotos, type Layout } from "./hooks"
import { ImportDialog } from "./import-dialog"
import { EMPTY_FILTERS, STATUSES } from "./logic"
import { ContactsSidebar } from "./sidebar"
import { book, clock, useContacts } from "./store"
import { ActiveFiltersBar, ContactsToolbar, SelectHeader } from "./toolbar"
import type { Contact, ContactLinks, Folder, Label, Status, View } from "./types"
import { useContactShortcuts } from "./use-shortcuts"

export interface ContactsProps {
  /** Your contacts. Without them, the demo address book (33 people) is used. */
  contacts?: Contact[]
  /** Your labels (ids referenced by `contact.labels`). Defaults to Lead, Partner, Customer, Vip, Freelancer, Supplier. */
  labels?: Label[]
  /** Hrefs for Call, Email, Message and Schedule, e.g. into your Mail, Chat and Calendar apps. */
  links?: ContactLinks
  /** Open this contact on load (when the URL doesn't name one). */
  defaultContactId?: string
  /** Start in this view (when the URL and the visitor's last choice don't say). */
  defaultView?: View
  /** Keep folder, label, status, search, view and the open contact in the URL (?folder=…&q=…&id=…). Default true. */
  syncUrl?: boolean
  /** Called after every change to the book, e.g. to save it. */
  onContactsChange?: (contacts: Contact[], labels: Label[]) => void
  className?: string
}

const FOLDERS: Folder[] = ["all", "favourites", "spam", "blocked"]
const VIEWS: View[] = ["list", "grid", "table"]

function readUrl() {
  const p = new URLSearchParams(window.location.search)
  const folder = p.get("folder") as Folder | null
  const status = (p.get("status") ?? "").split(",").filter((s): s is Status => STATUSES.includes(s as Status))
  const view = p.get("view") as View | null
  return {
    filters: {
      ...EMPTY_FILTERS,
      folder: folder && FOLDERS.includes(folder) ? folder : "all",
      label: p.get("label"),
      status,
      query: p.get("q") ?? "",
    },
    view: view && VIEWS.includes(view) ? view : null,
    id: p.get("id"),
  }
}

/** Folder, label, status, search, view and open contact → the address bar (replaceState: no history spam). */
function useUrlSync(enabled: boolean) {
  const state = useContacts(useShallow((s) => ({ f: s.filters, view: s.view, id: s.activeId, ready: s.ready })))
  React.useEffect(() => {
    if (!enabled || !state.ready) return
    const url = new URL(window.location.href)
    const set = (k: string, v: string | null | undefined) => (v ? url.searchParams.set(k, v) : url.searchParams.delete(k))
    set("folder", state.f.folder === "all" ? null : state.f.folder)
    set("label", state.f.label)
    set("status", state.f.status.join(","))
    set("q", state.f.query.trim())
    set("view", state.view === "list" ? null : state.view)
    set("id", state.id)
    if (url.href === window.location.href) return
    try {
      window.history.replaceState(window.history.state, "", url)
    } catch {
      // A sandboxed frame (a live preview) may refuse: the app works the same without the URL.
    }
  }, [enabled, state])
}

function Skeletons({ layout }: { layout: Layout | null }) {
  return (
    <div className="flex min-h-0 flex-1" aria-busy="true" aria-label="Loading contacts">
      {(layout === "wide" || layout === "medium") && (
        <div className="hidden w-[260px] shrink-0 flex-col gap-2 border-r p-4 sm:flex">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="mt-2 h-8 w-full" />
          {Array.from({ length: 10 }, (_, i) => (
            <Skeleton key={i} className="mt-1 h-6 w-full" />
          ))}
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="space-y-3 border-b p-4">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-8 w-full" />
        </div>
        <div className="space-y-1 p-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="flex items-center gap-3 py-2">
              <Skeleton className="size-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-1/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
              <Skeleton className="hidden h-5 w-24 rounded-full sm:block" />
            </div>
          ))}
        </div>
      </div>
      {layout === "wide" && <div className="w-[420px] shrink-0 border-l" />}
    </div>
  )
}

/**
 * Contacts: folders and labels, search, filters, list / grid / table, details with activity and notes, forms,
 * bulk actions, import and export, keyboard shortcuts. Lays out by its own width: three panes when wide, a
 * sheet for details on tablets, full-screen details on phones. Needs one sonner <Toaster /> in your app.
 */
export function Contacts({ contacts, labels, links, defaultContactId, defaultView, syncUrl = true, onContactsChange, className }: ContactsProps) {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const layout = useLayout(rootRef)
  const { ready, view, activeId, detailOpen, navOpen, book: data } = useContacts(
    useShallow((s) => ({ ready: s.ready, view: s.view, activeId: s.activeId, detailOpen: s.detailOpen, navOpen: s.navOpen, book: s.contacts }))
  )
  const allLabels = useContacts((s) => s.labels)
  const selecting = useContacts((s) => s.selectMode || s.selection.length > 0)
  const reduce = useReducedMotion()
  const photos = React.useMemo(() => (contacts ? contacts.map((c) => c.avatar) : DEMO_PHOTOS), [contacts])
  const photosReady = usePreloadedPhotos(photos)

  React.useEffect(() => {
    book.get().init({ contacts, labels, now: clock() })
    const url = syncUrl ? readUrl() : null
    const known = (id: string | null | undefined) => (id && book.get().contacts.some((c) => c.id === id) ? id : null)
    const id = known(url?.id) ?? known(defaultContactId)
    book.ui((s) => ({
      ...(url && { filters: url.filters }),
      view: url?.view ?? (s.view !== "list" ? s.view : (defaultView ?? s.view)),
      activeId: id,
      detailOpen: !!id,
    }))
    // Once, on mount: later prop changes don't reset what the visitor did.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  React.useEffect(() => {
    if (ready && onContactsChange) onContactsChange(data, allLabels)
  }, [ready, data, allLabels, onContactsChange])

  useUrlSync(syncUrl)
  useContactShortcuts(rootRef)

  const active = data.find((c) => c.id === activeId)
  const shown = ready && photosReady && !!layout
  // The table takes the whole width; its details open in a sheet.
  const threePane = layout === "wide" && view !== "table"
  const sidebarInline = layout === "wide" || layout === "medium"
  const phone = layout === "phone"

  const main = (
    <div data-contacts-main className="@container/main relative flex min-w-0 flex-1 flex-col">
      <ContactsToolbar layout={layout ?? "wide"} />
      <ActiveFiltersBar />
      <SelectHeader />
      {view === "grid" ? <ContactGrid /> : view === "table" ? <ContactTable /> : <ContactList layout={layout ?? "wide"} />}
      <BulkActionBar />
      {phone && !selecting && (
        <button
          type="button"
          aria-label="New contact"
          onClick={() => commands.compose()}
          className="absolute right-5 bottom-5 z-20 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-6"
        >
          <PlusIcon />
        </button>
      )}
    </div>
  )

  return (
    <LinksContext.Provider value={links ?? {}}>
      <TooltipProvider delay={350}>
        <div
          ref={rootRef}
          data-layout={layout ?? undefined}
          className={cn("relative flex h-full min-h-[32rem] w-full overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs", phone && "rounded-none border-x-0", className)}
        >
          {!shown ? (
            <Skeletons layout={layout} />
          ) : (
            <>
              {sidebarInline && (
                <aside className="flex w-[260px] shrink-0 flex-col border-r bg-card" aria-label="Contacts navigation">
                  <ContactsSidebar onImport={() => book.ui({ importOpen: true })} />
                </aside>
              )}
              {main}
              {threePane && (
                <aside className="flex w-[420px] shrink-0 flex-col border-l" aria-label="Contact details">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={active?.id ?? "none"}
                      initial={reduce ? false : { opacity: 0, x: 8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={reduce ? undefined : { opacity: 0 }}
                      transition={{ duration: 0.16, ease: "easeOut" }}
                      className="flex min-h-0 flex-1 flex-col"
                    >
                      {active ? <ContactDetail contact={active} /> : <NoContactSelected />}
                    </motion.div>
                  </AnimatePresence>
                </aside>
              )}
            </>
          )}
        </div>

        {shown && !sidebarInline && (
          <Sheet open={navOpen} onOpenChange={(o) => book.ui({ navOpen: o })}>
            <SheetContent side="left" className="w-[280px] gap-0 p-0 data-[side=left]:w-[280px]">
              <SheetTitle className="sr-only">Contacts navigation</SheetTitle>
              <SheetDescription className="sr-only">Folders, labels, import and export.</SheetDescription>
              <ContactsSidebar onImport={() => book.ui({ importOpen: true, navOpen: false })} />
            </SheetContent>
          </Sheet>
        )}
        {shown && !threePane && (
          <Sheet open={detailOpen && !!active} onOpenChange={(o) => !o && commands.close()}>
            <SheetContent
              side="right"
              showCloseButton={false}
              // Focus the panel itself, not its first button (no tooltip popping up on open).
              initialFocus={() => document.querySelector<HTMLElement>("[data-detail-root]")}
              className={cn("gap-0 p-0", phone ? "data-[side=right]:w-full data-[side=right]:sm:max-w-none" : "data-[side=right]:w-[440px] data-[side=right]:sm:max-w-[440px]")}
            >
              <SheetTitle className="sr-only">{active ? `${active.firstName} ${active.lastName}` : "Contact"}</SheetTitle>
              <SheetDescription className="sr-only">Contact details</SheetDescription>
              {active && <ContactDetail contact={active} back={phone} />}
            </SheetContent>
          </Sheet>
        )}
        <NewContactDialog phone={phone} />
        <ImportDialog />
        <ShortcutsDialog />
        <ConfirmDialog />
      </TooltipProvider>
    </LinksContext.Provider>
  )
}
