"use client"

import * as React from "react"
import { BanIcon, CheckIcon, ChevronDownIcon, ContactIcon, DownloadIcon, MoreHorizontalIcon, PaletteIcon, PencilIcon, PlusIcon, ShieldAlertIcon, StarIcon, Trash2Icon, UploadIcon, UserPlusIcon, UsersIcon } from "lucide-react"
import { useShallow } from "zustand/react/shallow"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Kbd } from "@/components/ui/kbd"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import { LabelDot } from "./bits"
import { commands } from "./commands"
import { useVisible } from "./hooks"
import { FOLDER_LABEL, LABEL_COLORS, LABEL_DOT, refinementCount } from "./logic"
import { filters } from "./selection"
import { book, useContacts } from "./store"
import type { Folder, Label, LabelColor } from "./types"

const FOLDER_ICON: Record<Folder, React.ComponentType<{ className?: string }>> = {
  all: UsersIcon,
  favourites: StarIcon,
  spam: ShieldAlertIcon,
  blocked: BanIcon,
}

function NavItem({ active, onClick, children, count, menu }: { active: boolean; onClick: () => void; children: React.ReactNode; count: number; menu?: React.ReactNode }) {
  return (
    <li className="group/nav relative">
      <button
        type="button"
        aria-current={active ? "page" : undefined}
        onClick={onClick}
        className={cn(
          "relative flex h-8 w-full items-center gap-2.5 rounded-md pr-2 pl-2.5 text-sm text-foreground/80 transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-10 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground",
          active && "bg-accent font-medium text-foreground [&_svg]:text-foreground",
          menu && "group-hover/nav:pr-9 group-has-aria-expanded/nav:pr-9"
        )}
      >
        {active && <span aria-hidden className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-primary" />}
        {children}
        <span
          className={cn(
            "ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[11px] tabular-nums",
            active ? "bg-background font-semibold text-foreground shadow-xs ring-1 ring-border" : "text-muted-foreground",
            menu && "group-hover/nav:opacity-0 group-has-aria-expanded/nav:opacity-0"
          )}
        >
          {count}
        </span>
      </button>
      {menu}
    </li>
  )
}

function ColorPicker({ value, onChange }: { value: LabelColor; onChange: (c: LabelColor) => void }) {
  return (
    <div role="radiogroup" aria-label="Colour" className="flex gap-1.5">
      {LABEL_COLORS.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          aria-label={c[0].toUpperCase() + c.slice(1)}
          onClick={() => onChange(c)}
          className={cn(
            "flex size-7 items-center justify-center rounded-full border outline-none focus-visible:ring-2 focus-visible:ring-ring",
            value === c ? "border-foreground/40 bg-accent" : "hover:bg-accent"
          )}
        >
          <span className={cn("flex size-3.5 items-center justify-center rounded-full", LABEL_DOT[c])}>{value === c && <CheckIcon className="size-2.5 text-white" strokeWidth={3} />}</span>
        </button>
      ))}
    </div>
  )
}

/** Name and colour, for a new label or a rename. */
export function LabelEditor({ initial, submit, onDone }: { initial?: Label; submit: string; onDone: (name: string, color: LabelColor) => void }) {
  const labels = useContacts((s) => s.labels)
  const [name, setName] = React.useState(initial?.name ?? "")
  const [color, setColor] = React.useState<LabelColor>(initial?.color ?? "blue")
  const clean = name.trim()
  const taken = labels.some((l) => l.id !== initial?.id && l.name.toLowerCase() === clean.toLowerCase())
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (clean && !taken) onDone(clean, color)
      }}
    >
      <div className="grid gap-1.5">
        <label className="text-xs font-medium" htmlFor="label-name">
          Name
        </label>
        <Input id="label-name" autoFocus value={name} maxLength={24} onChange={(e) => setName(e.target.value)} placeholder="e.g. Investor" aria-invalid={taken || undefined} />
        {taken && <p className="text-xs text-destructive">A label with this name exists.</p>}
      </div>
      <div className="grid gap-1.5">
        <span className="text-xs font-medium">Colour</span>
        <ColorPicker value={color} onChange={setColor} />
      </div>
      <Button type="submit" size="sm" disabled={!clean || taken}>
        {submit}
      </Button>
    </form>
  )
}

export function NewLabelButton({ className, onCreated }: { className?: string; onCreated?: (l: Label) => void }) {
  const [open, setOpen] = React.useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(
          "flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-sm text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-10 [&_svg]:size-4",
          className
        )}
      >
        <PlusIcon />
        New label
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64" aria-label="New label">
        <LabelEditor
          submit="Create label"
          onDone={(name, color) => {
            const label = commands.createLabel(name, color)
            setOpen(false)
            onCreated?.(label)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}

function LabelMenu({ label }: { label: Label }) {
  const [renaming, setRenaming] = React.useState(false)
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Options for ${label.name}`}
          className="absolute top-1/2 right-1 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground opacity-0 outline-none group-hover/nav:opacity-100 hover:bg-background hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring aria-expanded:opacity-100 pointer-coarse:opacity-100 [&_svg]:size-4"
        >
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onClick={() => setRenaming(true)}>
            <PencilIcon />
            Rename
          </DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <PaletteIcon />
              Change color
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-36">
              {LABEL_COLORS.map((c) => (
                <DropdownMenuItem key={c} onClick={() => commands.recolorLabel(label.id, c)}>
                  <span className={cn("size-2.5 rounded-full", LABEL_DOT[c])} />
                  <span className="capitalize">{c}</span>
                  {label.color === c && <CheckIcon className="ml-auto" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => commands.deleteLabel(label.id)}>
            <Trash2Icon />
            Delete label
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Popover open={renaming} onOpenChange={setRenaming}>
        <PopoverTrigger nativeButton={false} render={<span aria-hidden tabIndex={-1} className="absolute inset-y-0 right-0 w-px" />} />
        <PopoverContent align="end" side="right" className="w-64" aria-label={`Rename ${label.name}`}>
          <LabelEditor
            initial={label}
            submit="Save"
            onDone={(name, color) => {
              commands.renameLabel(label.id, name)
              if (color !== label.color) commands.recolorLabel(label.id, color)
              setRenaming(false)
            }}
          />
        </PopoverContent>
      </Popover>
    </>
  )
}

export function ContactsSidebar({ onImport }: { onImport: () => void }) {
  const { counts, list } = useVisible()
  const { f, labels, selected } = useContacts(useShallow((s) => ({ f: s.filters, labels: s.labels, selected: s.selection })))
  const [labelsOpen, setLabelsOpen] = React.useState(true)
  const refined = refinementCount(f) > 0
  const contacts = useContacts((s) => s.contacts)
  const exportable = selected.length ? contacts.filter((c) => selected.includes(c.id)) : list

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2.5 px-4 pt-4 pb-3">
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground [&_svg]:size-4">
          <ContactIcon />
        </span>
        <h2 className="text-lg font-semibold tracking-tight">Contacts</h2>
      </div>
      <div className="px-3 pb-3">
        <Button className="w-full pointer-coarse:h-10" onClick={() => commands.compose(f.label ? { labels: [f.label] } : undefined)}>
          <UserPlusIcon />
          New Contact
          <Kbd className="ml-auto bg-primary-foreground/15 text-primary-foreground">N</Kbd>
        </Button>
      </div>
      <nav aria-label="Folders and labels" className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 [scrollbar-width:thin]">
        <ul className="space-y-0.5">
          {(Object.keys(FOLDER_LABEL) as Folder[]).map((folder) => {
            const Icon = FOLDER_ICON[folder]
            return (
              <NavItem key={folder} active={f.folder === folder && !f.label} onClick={() => filters.folder(folder)} count={counts.folders[folder]}>
                <Icon />
                {FOLDER_LABEL[folder]}
              </NavItem>
            )
          })}
        </ul>
        {refined && (
          <p className="mt-2 px-2.5 text-[11px] text-muted-foreground">
            Counts follow your filters.{" "}
            <button type="button" className="font-medium text-foreground underline-offset-2 hover:underline" onClick={() => filters.clearRefinements()}>
              Clear
            </button>
          </p>
        )}
        <Separator className="my-3" />
        <Collapsible open={labelsOpen} onOpenChange={setLabelsOpen}>
          <CollapsibleTrigger className="flex h-7 w-full items-center gap-1 rounded-md px-2.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            Labels
            <ChevronDownIcon className={cn("ml-auto size-3.5 transition-transform duration-200", !labelsOpen && "-rotate-90")} />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ul className="mt-1 space-y-0.5">
              {labels.map((l) => (
                <NavItem key={l.id} active={f.label === l.id} onClick={() => filters.label(f.label === l.id ? null : l.id)} count={counts.labels[l.id] ?? 0} menu={<LabelMenu label={l} />}>
                  <span className="flex size-4 items-center justify-center">
                    <LabelDot label={l} className="size-2.5" />
                  </span>
                  <span className="truncate">{l.name}</span>
                </NavItem>
              ))}
            </ul>
            <NewLabelButton className="mt-0.5" />
          </CollapsibleContent>
        </Collapsible>
      </nav>
      <div className="grid grid-cols-2 gap-2 border-t p-3">
        <Button variant="outline" size="sm" className="pointer-coarse:h-10" onClick={onImport}>
          <UploadIcon />
          Import
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="outline" size="sm" className="pointer-coarse:h-10">
                <DownloadIcon />
                Export
              </Button>
            }
          />
          <DropdownMenuContent align="end" side="top" className="w-56">
            <p className="px-1.5 py-1 text-xs text-muted-foreground">
              {selected.length ? `${selected.length} selected` : `${list.length} in this view`}
            </p>
            <DropdownMenuItem onClick={() => commands.exportList(exportable, "csv")}>CSV (.csv)</DropdownMenuItem>
            <DropdownMenuItem onClick={() => commands.exportList(exportable, "vcf")}>vCard (.vcf)</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}

export const openImport = () => book.ui({ importOpen: true, navOpen: false })
