"use client"

import * as React from "react"
import { Command as CommandPrimitive } from "cmdk"
import { XIcon } from "lucide-react"
import { CommandGroup, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { isEmail } from "./format"
import { MailAvatar } from "./mail-avatar"
import { useMail, useMailContext } from "./mail-context"
import type { Person } from "./types"

/**
 * Addresses as chips, with suggestions from your contacts. Enter or a comma adds one, Backspace on an empty field
 * takes the last one back, pasting a list adds them all; anything that isn't an address shows in red.
 */
export function RecipientInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  autoFocus,
  trailing,
  className,
}: {
  id: string
  label: string
  value: string[]
  onChange: (value: string[]) => void
  placeholder?: string
  autoFocus?: boolean
  trailing?: React.ReactNode
  className?: string
}) {
  const people = useMail((s) => s.people)
  const me = useMail((s) => s.me)
  const large = useMailContext().config.layout === "one"
  const [query, setQuery] = React.useState("")
  const [active, setActive] = React.useState("")
  const [focused, setFocused] = React.useState(false)
  const input = React.useRef<HTMLInputElement>(null)

  const contacts = React.useMemo(() => Object.values(people).filter((p) => p.kind === "person" && p.id !== me.id), [people, me.id])
  const byEmail = React.useMemo(() => new Map(Object.values(people).map((p) => [p.email.toLowerCase(), p])), [people])

  const q = query.trim().toLowerCase()
  const suggestions = q
    ? contacts
        .filter((p) => !value.some((v) => v.toLowerCase() === p.email.toLowerCase()))
        .filter(
          (p) =>
            p.name
              .toLowerCase()
              .split(/\s+/)
              .some((w) => w.startsWith(q)) ||
            p.name.toLowerCase().startsWith(q) ||
            p.email.toLowerCase().startsWith(q),
        )
        .slice(0, 6)
    : []
  const open = focused && suggestions.length > 0

  const add = (addresses: string[]) => {
    const next = [...value]
    for (const raw of addresses) {
      const address = raw.trim().replace(/^<|>$/g, "")
      if (address && !next.some((v) => v.toLowerCase() === address.toLowerCase())) next.push(address)
    }
    if (next.length !== value.length) onChange(next)
    setQuery("")
  }

  const commit = () => {
    if (query.trim()) add([query])
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && !open) {
      if (query.trim()) {
        event.preventDefault()
        commit()
      }
      return
    }
    if ((event.key === "," || event.key === ";") && query.trim()) {
      event.preventDefault()
      const chosen = open ? suggestions.find((p) => p.email === active) : undefined
      add([chosen?.email ?? query])
      return
    }
    if (event.key === "Tab" && query.trim() && !event.shiftKey) {
      event.preventDefault()
      const chosen = open ? (suggestions.find((p) => p.email === active) ?? suggestions[0]) : undefined
      add([chosen?.email ?? query])
      return
    }
    if (event.key === "Backspace" && !query && value.length) {
      event.preventDefault()
      onChange(value.slice(0, -1))
    }
    if (event.key === "Escape" && open) {
      event.stopPropagation()
      setQuery("")
    }
  }

  return (
    <CommandPrimitive
      shouldFilter={false}
      value={active}
      onValueChange={setActive}
      loop
      className={cn("relative", className)}
      label={`${label} recipients`}
    >
      <Popover open={open}>
        <PopoverAnchor asChild>
          <div
            className={cn("flex cursor-text flex-wrap items-center gap-1 py-1.5", large ? "min-h-12" : "min-h-10")}
            onClick={(e) => {
              if (e.target === e.currentTarget) input.current?.focus()
            }}
          >
            <label htmlFor={id} className="w-9 shrink-0 text-sm text-muted-foreground">
              {label}
            </label>
            {value.map((address, i) => (
              <Chip
                large={large}
                key={`${address}-${i}`}
                address={address}
                person={byEmail.get(address.toLowerCase())}
                onRemove={() => {
                  onChange(value.filter((_, j) => j !== i))
                  input.current?.focus()
                }}
              />
            ))}
            <CommandPrimitive.Input
              ref={input}
              id={id}
              value={query}
              onValueChange={setQuery}
              onKeyDown={onKeyDown}
              onFocus={() => setFocused(true)}
              onBlur={() => {
                setFocused(false)
                commit()
              }}
              onPaste={(e) => {
                const text = e.clipboardData.getData("text")
                if (/[,;\s]/.test(text.trim())) {
                  e.preventDefault()
                  add(text.split(/[,;\s]+/))
                }
              }}
              autoFocus={autoFocus}
              autoComplete="off"
              placeholder={value.length ? "" : placeholder}
              aria-label={`${label} recipients`}
              className={cn(
                "min-w-[8rem] flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground",
                large ? "h-10 text-base" : "h-7",
              )}
            />
            {trailing}
          </div>
        </PopoverAnchor>
        <PopoverContent
          align="start"
          sideOffset={2}
          className="w-[min(22rem,var(--radix-popover-trigger-width))] p-1"
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          onMouseDown={(e) => e.preventDefault()}
        >
          <CommandList>
            <CommandGroup heading="Contacts">
              {suggestions.map((p) => (
                <CommandItem key={p.id} value={p.email} onSelect={() => add([p.email])} className="gap-2.5 py-1.5">
                  <MailAvatar person={p} size="sm" />
                  <span className="min-w-0 leading-tight">
                    <span className="block truncate text-sm font-medium">{p.name}</span>
                    <span className="block truncate text-xs text-foreground/60">{p.email}</span>
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </PopoverContent>
      </Popover>
    </CommandPrimitive>
  )
}

function Chip({ address, person, onRemove, large }: { address: string; person?: Person; onRemove: () => void; large?: boolean }) {
  const valid = isEmail(address)
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={cn(
            "inline-flex h-7 max-w-full items-center gap-1.5 rounded-full pr-1 text-[13px] ring-1 ring-inset",
            valid ? "bg-muted pl-0.5 ring-border" : "bg-destructive/10 pl-2.5 text-destructive ring-destructive/30",
          )}
        >
          {valid && (
            <MailAvatar person={person ?? { id: address, name: address, email: address, kind: "person" }} size="xs" className="size-6" />
          )}
          <span className="truncate">{person?.name ?? address}</span>
          <button
            type="button"
            aria-label={`Remove ${person?.name ?? address}`}
            onClick={onRemove}
            onMouseDown={(e) => e.preventDefault()}
            data-hit={large ? 40 : undefined}
            className={cn(
              "relative flex size-5 items-center justify-center rounded-full opacity-60 outline-none hover:bg-foreground/10 hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring",
              // A finger-sized hit area round the small ×.
              large && "after:absolute after:-inset-2.5 after:content-['']",
            )}
          >
            <XIcon className="size-3" />
          </button>
        </span>
      </TooltipTrigger>
      <TooltipContent>{valid ? address : `“${address}” isn't a valid address`}</TooltipContent>
    </Tooltip>
  )
}
