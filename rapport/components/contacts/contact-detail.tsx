"use client"

import * as React from "react"
import {
  ArrowLeftIcon,
  BriefcaseBusinessIcon,
  Building2Icon,
  CalendarIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CopyIcon,
  MailIcon,
  MapPinIcon,
  MessageSquareIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PhoneIcon,
  StarIcon,
  XIcon,
} from "lucide-react"
import { useShallow } from "zustand/react/shallow"
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { ContactAvatar, IconButton, LabelChip, NewBadge, StatusIndicator } from "./bits"
import { commands } from "./commands"
import { ContactMenuItems, ScheduleIcon, useActionHrefs } from "./contact-menu"
import { ContactActivity, ContactNotes } from "./contact-notes"
import { ContactForm } from "./contact-form"
import { useVisible } from "./hooks"
import { formatDate, formatDateTime, formatPhone, formatRelative, fullName, isNew } from "./logic"
import { book, useContacts, type DetailTab } from "./store"
import type { Contact, Label } from "./types"

function ActionButton({ href, label, hint, icon, download }: { href: string; label: string; hint: string; icon: React.ReactNode; download?: string }) {
  const external = /^https?:/.test(href)
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <a
            href={href || undefined}
            download={download}
            target={external ? "_blank" : undefined}
            rel={external ? "noreferrer" : undefined}
            role={href ? undefined : "link"}
            aria-label={hint}
            aria-disabled={!href || undefined}
            className="flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg border bg-background text-xs font-medium text-foreground/80 transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-disabled:pointer-events-none aria-disabled:opacity-45 dark:bg-input/30 [&_svg]:size-4"
          />
        }
      >
        {icon}
        {label}
      </TooltipTrigger>
      <TooltipContent side="bottom">{href ? hint : `${hint}: no number`}</TooltipContent>
    </Tooltip>
  )
}

function InfoRow({ icon, label, children, copy, mono }: { icon: React.ReactNode; label: string; children: React.ReactNode; copy?: { text: string; what: string }; mono?: boolean }) {
  return (
    <div className="group/info flex min-h-10 items-center gap-3 rounded-md">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground [&_svg]:size-4">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{label}</p>
        <div className={cn("truncate text-sm", mono && "font-mono text-[13px] tabular-nums")}>{children}</div>
      </div>
      {copy && (
        <IconButton
          label={`Copy ${copy.what.toLowerCase()}`}
          icon={<CopyIcon />}
          size="icon-sm"
          side="left"
          onClick={() => commands.copy(copy.text, copy.what)}
          className="opacity-0 group-hover/info:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
        />
      )}
    </div>
  )
}

function Overview({ contact: c, now }: { contact: Contact; now: number }) {
  const labels = useContacts((s) => s.labels)
  const chips = c.labels.map((id) => labels.find((l) => l.id === id)).filter((l): l is Label => !!l)
  const href = useActionHrefs(c)
  return (
    <div className="grid gap-4">
      <section aria-labelledby="info-title" className="grid gap-1">
        <h3 id="info-title" className="text-sm font-semibold">
          Contact Info
        </h3>
        <div className="grid gap-1 @min-[30rem]/detail:grid-cols-2 @min-[30rem]/detail:gap-x-4">
          <InfoRow icon={<PhoneIcon />} label="Phone" mono copy={c.phone ? { text: formatPhone(c.phone), what: "Phone number" } : undefined}>
            {c.phone ? (
              <a href={href.call} className="rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                {formatPhone(c.phone)}
              </a>
            ) : (
              <span className="text-muted-foreground">No phone</span>
            )}
          </InfoRow>
          <InfoRow icon={<MailIcon />} label="Email" copy={{ text: c.email, what: "Email" }}>
            <a href={`mailto:${c.email}`} className="rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
              {c.email}
            </a>
          </InfoRow>
          <InfoRow icon={<MapPinIcon />} label="City">
            {c.city || <span className="text-muted-foreground">—</span>}
          </InfoRow>
          <InfoRow icon={<CalendarIcon />} label="Added on" mono>
            <Tooltip>
              <TooltipTrigger render={<span className="cursor-default" />}>{formatDate(c.addedAt)}</TooltipTrigger>
              <TooltipContent>
                {formatRelative(c.addedAt, now)} · {formatDateTime(c.addedAt)}
              </TooltipContent>
            </Tooltip>
          </InfoRow>
          <InfoRow icon={<Building2Icon />} label="Company">
            {c.company || <span className="text-muted-foreground">—</span>}
          </InfoRow>
          <InfoRow icon={<BriefcaseBusinessIcon />} label="Job title">
            {c.jobTitle || <span className="text-muted-foreground">—</span>}
          </InfoRow>
        </div>
      </section>
      <Separator />
      <section aria-labelledby="note-title" className="grid gap-2">
        <h3 id="note-title" className="text-sm font-semibold">
          Note
        </h3>
        {c.note ? (
          <p className="text-sm leading-relaxed whitespace-pre-line text-foreground/85">{c.note}</p>
        ) : (
          <p className="text-sm text-muted-foreground">No note yet. Add one from Edit or the Notes tab.</p>
        )}
      </section>
      <Separator />
      <section aria-labelledby="labels-title" className="grid gap-2">
        <h3 id="labels-title" className="text-sm font-semibold">
          Labels
        </h3>
        {chips.length ? (
          <div className="flex flex-wrap gap-1.5">
            {chips.map((l) => (
              <LabelChip key={l.id} label={l} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No labels.</p>
        )}
      </section>
    </div>
  )
}

export function ContactDetail({ contact: c, back, showClose = true }: { contact: Contact; back?: boolean; showClose?: boolean }) {
  const { editing, tab, now } = useContacts(useShallow((s) => ({ editing: s.editing, tab: s.detailTab, now: s.now })))
  const { list } = useVisible()
  const href = useActionHrefs(c)
  const index = list.findIndex((x) => x.id === c.id)
  const prev = index > 0 ? list[index - 1] : undefined
  const next = index >= 0 && index < list.length - 1 ? list[index + 1] : undefined
  const scrollRef = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [c.id])

  return (
    <div data-detail-root tabIndex={-1} className="@container/detail flex h-full min-h-0 flex-col bg-card outline-none" aria-label={`${fullName(c)}, contact details`} role="region">
      <div className="flex h-12 shrink-0 items-center gap-1 border-b px-2">
        {back ? (
          <button
            type="button"
            onClick={() => commands.close()}
            className="inline-flex h-9 items-center gap-1 rounded-md px-2 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-10"
          >
            <ArrowLeftIcon className="size-4" />
            Contacts
          </button>
        ) : (
          showClose && <IconButton label="Close" icon={<XIcon />} shortcut="Esc" onClick={() => commands.close()} />
        )}
        <div className="ml-auto flex items-center gap-0.5">
          {index >= 0 && (
            <span className="mr-1 font-mono text-xs text-muted-foreground tabular-nums">
              {index + 1} of {list.length}
            </span>
          )}
          <IconButton label="Previous contact" shortcut="K" icon={<ChevronUpIcon />} disabled={!prev} onClick={() => prev && commands.open(prev.id)} />
          <IconButton label="Next contact" shortcut="J" icon={<ChevronDownIcon />} disabled={!next} onClick={() => next && commands.open(next.id)} />
          {!editing && c.place !== "blocked" && <IconButton label="Edit" shortcut="E" icon={<PencilIcon />} onClick={() => commands.edit(c.id)} />}
        </div>
      </div>

      {editing ? (
        <ContactForm key={c.id} contact={c} />
      ) : (
        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
          <div
            aria-hidden
            className="h-24 border-b bg-muted bg-[radial-gradient(var(--border)_1.5px,transparent_1.6px)] [background-size:14px_14px] [background-position:7px_7px]"
          />
          <div className="px-5 pb-6">
            <ContactAvatar person={c} size={96} className="-mt-12 ring-4 ring-card" />
            <div className="mt-3 flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <h2 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-lg leading-tight font-semibold tracking-tight">
                  <span className="min-w-0 break-words">{fullName(c)}</span>
                  {isNew(c, now) && <NewBadge />}
                </h2>
                {(c.jobTitle || c.company) && <p className="mt-0.5 text-[13px] text-muted-foreground">{[c.jobTitle, c.company].filter(Boolean).join(" · ")}</p>}
              </div>
              {c.place === "contacts" && (
                <IconButton
                  label={c.favourite ? "Remove from Favourites" : "Add to Favourites"}
                  shortcut="F"
                  aria-pressed={c.favourite}
                  icon={<StarIcon className={cn(c.favourite && "fill-foreground text-foreground")} />}
                  onClick={() => commands.toggleFavourite(c.id)}
                  className="-mt-0.5 -mr-1.5"
                />
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
              <StatusIndicator status={c.status} />
              {c.labels.length > 0 && <span aria-hidden className="h-3.5 w-px bg-border" />}
              <DetailLabels ids={c.labels} />
            </div>
            <a href={`mailto:${c.email}`} className="mt-2 inline-block max-w-full truncate rounded-sm text-sm text-muted-foreground outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
              {c.email}
            </a>

            <div className="mt-4 flex gap-2">
              <ActionButton href={href.call} label="Call" hint={c.phone ? `Call ${formatPhone(c.phone)}` : "Call"} icon={<PhoneIcon />} />
              <ActionButton href={href.email} label="Email" hint={`Email ${c.firstName}`} icon={<MailIcon />} />
              <ActionButton href={href.message} label="Message" hint={`Message ${c.firstName}`} icon={<MessageSquareIcon />} />
              <ActionButton
                href={href.schedule}
                label="Schedule"
                hint={`Schedule a meeting with ${c.firstName}`}
                icon={<ScheduleIcon />}
                download={href.schedule.startsWith("data:") ? `meeting-${c.id}.ics` : undefined}
              />
              <DropdownMenu>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <DropdownMenuTrigger
                        aria-label="More actions"
                        className="flex h-14 w-14 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border bg-background text-xs font-medium text-foreground/80 outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-expanded:bg-accent dark:bg-input/30 [&_svg]:size-4"
                      />
                    }
                  >
                    <MoreHorizontalIcon />
                    More
                  </TooltipTrigger>
                  <TooltipContent side="bottom">More actions</TooltipContent>
                </Tooltip>
                <DropdownMenuContent align="end" className="w-52">
                  <ContactMenuItems contact={c} kind="dropdown" extended />
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <Tabs value={tab} onValueChange={(v) => book.ui({ detailTab: v as DetailTab })} className="mt-5 gap-4">
              <TabsList className="w-full">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="activity">
                  Activity <span className="font-mono text-[11px] text-muted-foreground tabular-nums">{c.activity.length}</span>
                </TabsTrigger>
                <TabsTrigger value="notes">
                  Notes <span className="font-mono text-[11px] text-muted-foreground tabular-nums">{c.notes.length}</span>
                </TabsTrigger>
              </TabsList>
              <TabsContent value="overview">
                <Overview contact={c} now={now} />
              </TabsContent>
              <TabsContent value="activity">
                <ContactActivity contact={c} now={now} />
              </TabsContent>
              <TabsContent value="notes">
                <ContactNotes contact={c} now={now} />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      )}
    </div>
  )
}

function DetailLabels({ ids }: { ids: string[] }) {
  const labels = useContacts((s) => s.labels)
  return (
    <span className="flex flex-wrap gap-1.5">
      {ids
        .map((id) => labels.find((l) => l.id === id))
        .filter((l): l is Label => !!l)
        .map((l) => (
          <LabelChip key={l.id} label={l} />
        ))}
    </span>
  )
}
