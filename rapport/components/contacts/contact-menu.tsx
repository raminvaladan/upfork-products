"use client"

import * as React from "react"
import { BanIcon, CalendarPlusIcon, CopyIcon, DownloadIcon, MailIcon, MessageSquareIcon, MoreVerticalIcon, PencilIcon, PhoneIcon, Share2Icon, ShieldAlertIcon, ShieldCheckIcon, StarIcon, StarOffIcon, Trash2Icon, UserCheckIcon } from "lucide-react"
import { ContextMenuItem, ContextMenuSeparator } from "@/components/ui/context-menu"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { commands } from "./commands"
import { useLinks } from "./hooks"
import { formatPhone, icsHref, telHref } from "./logic"
import type { Contact } from "./types"

/** The hrefs of Call, Email, Message and Schedule: the `links` prop, or tel:, mailto:, sms: and an .ics invite. */
export function useActionHrefs(c: Contact) {
  const links = useLinks()
  return {
    call: c.phone ? (links.call?.(c) ?? telHref(c.phone)) : "",
    email: c.email ? (links.email?.(c) ?? `mailto:${c.email}`) : "",
    message: c.phone || links.message ? (links.message?.(c) ?? `sms:${c.phone.replace(/[^\d+]/g, "")}`) : "",
    schedule: links.schedule?.(c) ?? icsHref(c),
  }
}

/** The row, card and context menus, by folder: Contacts / Spam / Blocked (the detail's More adds copy and export). */
export function ContactMenuItems({ contact: c, kind, extended }: { contact: Contact; kind: "dropdown" | "context"; extended?: boolean }) {
  const Item = kind === "dropdown" ? DropdownMenuItem : ContextMenuItem
  const Separator = kind === "dropdown" ? DropdownMenuSeparator : ContextMenuSeparator
  const hint = (keys: string) => (extended && kind === "dropdown" ? <DropdownMenuShortcut>{keys}</DropdownMenuShortcut> : null)
  if (c.place === "blocked")
    return (
      <Item onClick={() => commands.unblock([c.id])}>
        <UserCheckIcon />
        Unblock
      </Item>
    )
  return (
    <>
      <Item onClick={() => commands.edit(c.id)}>
        <PencilIcon />
        Edit
        {hint("E")}
      </Item>
      {c.place === "contacts" ? (
        <>
          <Item onClick={() => commands.toggleFavourite(c.id)}>
            {c.favourite ? <StarOffIcon /> : <StarIcon />}
            {c.favourite ? "Unfavourite" : "Favourite"}
            {hint("F")}
          </Item>
          <Item onClick={() => commands.spam([c.id])}>
            <ShieldAlertIcon />
            Spam
          </Item>
        </>
      ) : (
        <Item onClick={() => commands.notSpam([c.id])}>
          <ShieldCheckIcon />
          Not spam
        </Item>
      )}
      <Item onClick={() => commands.block([c.id])}>
        <BanIcon />
        Block
      </Item>
      {extended && (
        <>
          <Separator />
          <Item onClick={() => commands.copy(c.email, "Email")} disabled={!c.email}>
            <CopyIcon />
            Copy email
          </Item>
          <Item onClick={() => commands.copy(formatPhone(c.phone), "Phone number")} disabled={!c.phone}>
            <CopyIcon />
            Copy phone
          </Item>
          <Item onClick={() => commands.exportList([c], "vcf")}>
            <DownloadIcon />
            Export vCard
          </Item>
          <Item onClick={() => commands.share(c)}>
            <Share2Icon />
            Share
          </Item>
        </>
      )}
      <Separator />
      <Item variant="destructive" onClick={() => commands.remove([c.id])}>
        <Trash2Icon />
        Delete
        {hint("Del")}
      </Item>
    </>
  )
}

/** The ⋮ button of a row or card. */
export function RowMenu({
  contact,
  className,
  onOpenChange,
  align = "end",
}: {
  contact: Contact
  className?: string
  onOpenChange?: (open: boolean) => void
  align?: "start" | "end"
}) {
  return (
    <DropdownMenu onOpenChange={onOpenChange}>
      <Tooltip>
        <TooltipTrigger
          render={
            <DropdownMenuTrigger
              aria-label={`More actions for ${contact.firstName} ${contact.lastName}`}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              className={cn(
                "inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-expanded:bg-accent aria-expanded:text-foreground pointer-coarse:size-10 [&_svg]:size-4",
                className
              )}
            />
          }
        >
          <MoreVerticalIcon />
        </TooltipTrigger>
        <TooltipContent side="top">More actions</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align={align} className="w-48">
        <ContactMenuItems contact={contact} kind="dropdown" />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const quick =
  "inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-disabled:pointer-events-none aria-disabled:opacity-40 [&_svg]:size-4"

function QuickLink({ href, label, children, className }: { href: string; label: string; children: React.ReactNode; className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <a
            href={href || undefined}
            role={href ? undefined : "link"}
            aria-label={label}
            aria-disabled={!href || undefined}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className={cn(quick, className)}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side="top">{href ? label : `${label} (no number)`}</TooltipContent>
    </Tooltip>
  )
}

/** Call, Email, Message and Favourite: they cross-fade in over a row's end on hover (pointer devices). */
export function QuickActions({ contact: c, className, favourite = true }: { contact: Contact; className?: string; favourite?: boolean }) {
  const href = useActionHrefs(c)
  return (
    <span className={cn("flex items-center gap-0.5", className)}>
      <QuickLink href={href.call} label={`Call ${c.firstName}`}>
        <PhoneIcon />
      </QuickLink>
      <QuickLink href={href.email} label={`Email ${c.firstName}`}>
        <MailIcon />
      </QuickLink>
      <QuickLink href={href.message} label={`Message ${c.firstName}`}>
        <MessageSquareIcon />
      </QuickLink>
      {favourite && (
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                tabIndex={-1}
                aria-label={c.favourite ? "Remove from Favourites" : "Add to Favourites"}
                aria-pressed={c.favourite}
                onClick={(e) => {
                  e.stopPropagation()
                  commands.toggleFavourite(c.id)
                }}
                className={quick}
              />
            }
          >
            <StarIcon className={cn(c.favourite && "fill-foreground text-foreground")} />
          </TooltipTrigger>
          <TooltipContent side="top">{c.favourite ? "Unfavourite" : "Favourite"}</TooltipContent>
        </Tooltip>
      )}
    </span>
  )
}

export const ScheduleIcon = CalendarPlusIcon
