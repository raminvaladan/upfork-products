"use client"

import * as React from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { BanIcon, DownloadIcon, ShieldAlertIcon, ShieldCheckIcon, StarIcon, TagIcon, TagsIcon, Trash2Icon, UserCheckIcon, XIcon } from "lucide-react"
import { useShallow } from "zustand/react/shallow"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { LabelDot } from "./bits"
import { commands } from "./commands"
import { selection } from "./selection"
import { useContacts } from "./store"

const pill =
  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium text-background/85 outline-none transition-colors hover:bg-background/15 hover:text-background focus-visible:ring-2 focus-visible:ring-background/60 aria-expanded:bg-background/15 pointer-coarse:h-10 [&_svg]:size-4 [&_svg]:shrink-0"

function Action({ label, icon, onClick, children, destructive, short }: { label: string; icon: React.ReactNode; onClick?: () => void; children?: React.ReactNode; destructive?: boolean; short?: boolean }) {
  const body = (
    <>
      {icon}
      <span className={cn(short && "sr-only @min-[46rem]/main:not-sr-only")}>{children ?? label}</span>
    </>
  )
  return (
    <Tooltip>
      <TooltipTrigger render={<button type="button" aria-label={label} onClick={onClick} className={cn(pill, destructive && "text-background hover:bg-destructive")} />}>{body}</TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  )
}

/** The floating pill docked at the bottom center while contacts are selected. */
export function BulkActionBar() {
  const { selected, folder, labels, contacts } = useContacts(
    useShallow((s) => ({ selected: s.selection, folder: s.filters.folder, labels: s.labels, contacts: s.contacts }))
  )
  const reduce = useReducedMotion()
  const picked = contacts.filter((c) => selected.includes(c.id))
  const ids = picked.map((c) => c.id)
  const allFavourite = picked.length > 0 && picked.every((c) => c.favourite)
  const spam = folder === "spam"
  const blocked = folder === "blocked"
  return (
    <AnimatePresence>
      {ids.length > 0 && (
        <motion.div
          role="toolbar"
          aria-label={`${ids.length} selected`}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-auto absolute inset-x-3 bottom-4 z-30 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] items-center gap-0.5 overflow-x-auto rounded-full bg-foreground p-1 text-background shadow-xl ring-1 ring-foreground/10 [scrollbar-width:none]"
        >
          <span className="inline-flex h-8 shrink-0 items-center gap-1.5 pr-1 pl-2 text-[13px] font-semibold @min-[30rem]/main:pr-2 @min-[30rem]/main:pl-3">
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-background px-1.5 font-mono text-[11px] text-foreground tabular-nums">{ids.length}</span>
            <span className="sr-only @min-[30rem]/main:not-sr-only">selected</span>
          </span>
          <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-background/20" />
          {!blocked && (
            <>
              <DropdownMenu>
                <DropdownMenuTrigger className={pill} aria-label="Add or remove a label">
                  <TagIcon />
                  <span className="sr-only @min-[46rem]/main:not-sr-only">Labels</span>
                </DropdownMenuTrigger>
                <DropdownMenuContent side="top" align="start" className="w-52">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Add label</DropdownMenuLabel>
                    {labels.map((l) => (
                      <DropdownMenuItem key={l.id} onClick={() => commands.addLabel(ids, l.id)}>
                        <LabelDot label={l} />
                        {l.name}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Remove label</DropdownMenuLabel>
                    {labels
                      .filter((l) => picked.some((c) => c.labels.includes(l.id)))
                      .map((l) => (
                        <DropdownMenuItem key={l.id} onClick={() => commands.removeLabel(ids, l.id)}>
                          <TagsIcon />
                          {l.name}
                        </DropdownMenuItem>
                      ))}
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
              {!spam && (
                <Action label={allFavourite ? "Remove from Favourites" : "Add to Favourites"} icon={<StarIcon className={cn(allFavourite && "fill-current")} />} onClick={() => commands.favourite(ids, !allFavourite)} short>
                  {allFavourite ? "Unfavourite" : "Favourite"}
                </Action>
              )}
              {spam ? (
                <Action label="Not spam" icon={<ShieldCheckIcon />} onClick={() => commands.notSpam(ids)} />
              ) : (
                <Action label="Move to Spam" icon={<ShieldAlertIcon />} onClick={() => commands.spam(ids)} short>
                  Spam
                </Action>
              )}
            </>
          )}
          {blocked ? (
            <Action label="Unblock" icon={<UserCheckIcon />} onClick={() => commands.unblock(ids)} />
          ) : (
            <Action label="Block" icon={<BanIcon />} onClick={() => commands.block(ids)} short />
          )}
          <DropdownMenu>
            <DropdownMenuTrigger className={pill} aria-label="Export the selection">
              <DownloadIcon />
              <span className="sr-only @min-[46rem]/main:not-sr-only">Export</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="end" className="w-44">
              <DropdownMenuItem onClick={() => commands.exportList(picked, "csv", "selection")}>CSV (.csv)</DropdownMenuItem>
              <DropdownMenuItem onClick={() => commands.exportList(picked, "vcf", "selection")}>vCard (.vcf)</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Action label={`Delete ${ids.length}`} icon={<Trash2Icon />} onClick={() => commands.remove(ids)} destructive short>
            Delete
          </Action>
          <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-background/20" />
          <Tooltip>
            <TooltipTrigger render={<button type="button" aria-label="Clear selection" onClick={() => selection.exit()} className={cn(pill, "w-8 justify-center px-0 pointer-coarse:w-10")} />}>
              <XIcon />
            </TooltipTrigger>
            <TooltipContent side="top">Clear selection</TooltipContent>
          </Tooltip>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
