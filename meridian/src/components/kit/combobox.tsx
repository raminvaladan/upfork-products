"use client"

import { Check, ChevronsUpDown, Plus, type LucideIcon } from "lucide-react"
import * as React from "react"

import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export type ComboboxOption = {
  value: string
  label: string
  icon?: LucideIcon
  /** A muted second line (a balance, an e-mail). */
  description?: string
  /** Extra words the search matches. */
  keywords?: string[]
}

/** The look of a text field, for triggers that open a menu (§7.2 inputs). */
export const fieldTriggerClass =
  "flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-input bg-card px-3 text-left text-sm shadow-xs transition-[color,box-shadow] outline-none hover:bg-accent/60 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-negative data-[placeholder=true]:text-muted-foreground"

/**
 * A searchable, themed select (§11.5; never a native <select>): options with icons and a second line, and an optional
 * "Create …" row for the typed text. Closes on choice, Escape and an outside click.
 */
export function Combobox({
  id,
  options,
  value,
  onChange,
  placeholder = "Choose…",
  searchPlaceholder = "Search…",
  emptyText = "Nothing matches.",
  onCreate,
  createLabel = (query: string) => `Create “${query}”`,
  disabled,
  invalid,
  className,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
}: {
  id?: string
  options: ComboboxOption[]
  value: string | null
  onChange: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  emptyText?: string
  /** Offer to create the typed text as a new option. */
  onCreate?: (query: string) => void
  createLabel?: (query: string) => string
  disabled?: boolean
  invalid?: boolean
  className?: string
  "aria-label"?: string
  "aria-describedby"?: string
}) {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const listId = React.useId()
  const selected = options.find((option) => option.value === value)
  const trimmed = query.trim()
  const exact = options.some((option) => option.label.toLowerCase() === trimmed.toLowerCase())

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setQuery("")
      }}
    >
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-haspopup="listbox"
          aria-label={ariaLabel}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          disabled={disabled}
          data-placeholder={!selected}
          className={cn(fieldTriggerClass, className)}
        >
          <span className="flex min-w-0 items-center gap-2">
            {selected?.icon && <selected.icon aria-hidden strokeWidth={1.75} className="size-4 shrink-0 text-muted-foreground" />}
            <span className="truncate">{selected?.label ?? placeholder}</span>
          </span>
          <ChevronsUpDown aria-hidden strokeWidth={1.75} className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) min-w-56 p-0">
        <Command>
          <CommandInput placeholder={searchPlaceholder} value={query} onValueChange={setQuery} />
          <CommandList id={listId}>
            <CommandEmpty>{onCreate && trimmed ? null : emptyText}</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={`${option.label} ${option.value}`}
                  keywords={option.keywords}
                  onSelect={() => {
                    onChange(option.value)
                    setOpen(false)
                    setQuery("")
                  }}
                >
                  {option.icon && <option.icon aria-hidden strokeWidth={1.75} />}
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate">{option.label}</span>
                    {option.description && <span className="truncate text-caption text-muted-foreground">{option.description}</span>}
                  </span>
                  <Check aria-hidden strokeWidth={2} className={cn("ml-auto size-4 text-primary", option.value === value ? "opacity-100" : "opacity-0")} />
                </CommandItem>
              ))}
            </CommandGroup>
            {onCreate && trimmed && !exact && (
              <>
                <CommandSeparator />
                {/* forceMount on the group too: cmdk hides a group with no matching items, force-mounted ones included. */}
                <CommandGroup forceMount>
                  <CommandItem
                    value={`create ${trimmed}`}
                    forceMount
                    onSelect={() => {
                      onCreate(trimmed)
                      setOpen(false)
                      setQuery("")
                    }}
                  >
                    <Plus aria-hidden strokeWidth={1.75} />
                    {createLabel(trimmed)}
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
