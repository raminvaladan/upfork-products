"use client"

import * as React from "react"
import { CheckIcon, MailIcon, XIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { PersonAvatar } from "./avatars"
import { ChatScrollArea } from "./chat-scroll-area"
import type { Contact } from "./types"

export type Recipient = { kind: "contact"; id: string } | { kind: "email"; email: string; valid: boolean }

const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/

export function recipientKey(r: Recipient) {
  return r.kind === "contact" ? `c:${r.id}` : `e:${r.email.toLowerCase()}`
}

/**
 * Chips + a list: pick people (↑/↓ and Enter, or click), type an e-mail address and press Enter (invalid ones
 * show as destructive chips), Backspace removes the last chip. The list keeps a fixed height while it filters.
 */
export function PeoplePicker({
  people,
  selected,
  onChange,
  allowEmails = true,
  label = "To:",
  placeholder = "Search people or emails...",
  listLabel = "Suggested contacts",
  listHeight = 240,
  autoFocus = true,
}: {
  people: Contact[]
  selected: Recipient[]
  onChange: (next: Recipient[]) => void
  allowEmails?: boolean
  label?: string
  placeholder?: string
  listLabel?: string
  listHeight?: number
  autoFocus?: boolean
}) {
  const [query, setQuery] = React.useState("")
  const [active, setActive] = React.useState(0)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const listId = React.useId()
  const byId = React.useMemo(() => new Map(people.map((p) => [p.id, p])), [people])
  const selectedIds = new Set(selected.filter((r) => r.kind === "contact").map((r) => (r as { id: string }).id))

  const q = query.trim().toLowerCase()
  const matches = people.filter((p) => !q || p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q))
  const typedEmail = allowEmails && q.includes("@") ? query.trim() : ""
  const showEmailRow = !!typedEmail && !matches.some((p) => p.email.toLowerCase() === typedEmail.toLowerCase())
  const rows = matches.length
  const current = Math.min(active, Math.max(0, rows - 1))

  const toggle = (p: Contact) => {
    if (selectedIds.has(p.id)) onChange(selected.filter((r) => !(r.kind === "contact" && r.id === p.id)))
    else onChange([...selected, { kind: "contact", id: p.id }])
    setQuery("")
    inputRef.current?.focus()
  }

  const addEmail = (raw: string) => {
    const email = raw.trim().replace(/[,;]+$/, "")
    if (!email) return
    const contact = people.find((p) => p.email.toLowerCase() === email.toLowerCase())
    if (contact) {
      if (!selectedIds.has(contact.id)) onChange([...selected, { kind: "contact", id: contact.id }])
    } else if (!selected.some((r) => r.kind === "email" && r.email.toLowerCase() === email.toLowerCase())) {
      onChange([...selected, { kind: "email", email, valid: EMAIL.test(email) }])
    }
    setQuery("")
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" && rows) {
      e.preventDefault()
      setActive((current + 1) % rows)
    } else if (e.key === "ArrowUp" && rows) {
      e.preventDefault()
      setActive((current - 1 + rows) % rows)
    } else if (e.key === "Enter") {
      e.preventDefault()
      if (rows && !showEmailRow) toggle(matches[current])
      else if (typedEmail) addEmail(typedEmail)
    } else if ((e.key === "," || e.key === ";" || e.key === " ") && allowEmails && query.includes("@")) {
      e.preventDefault()
      addEmail(query)
    } else if (e.key === "Backspace" && !query && selected.length) {
      onChange(selected.slice(0, -1))
    }
  }

  return (
    <div className="grid gap-3">
      <div
        onClick={() => inputRef.current?.focus()}
        className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border border-input px-2 py-1.5 transition-[color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30"
      >
        <span className="pl-1 text-sm text-muted-foreground">{label}</span>
        {selected.map((r) => {
          const contact = r.kind === "contact" ? byId.get(r.id) : undefined
          const invalid = r.kind === "email" && !r.valid
          const name = contact?.name ?? (r.kind === "email" ? r.email : "")
          return (
            <span
              key={recipientKey(r)}
              className={cn(
                "inline-flex h-7 max-w-full items-center gap-1.5 rounded-full border pr-1 text-[13px]",
                contact ? "pl-0.5" : "pl-2",
                invalid ? "border-destructive/40 bg-destructive/10 text-destructive" : "bg-muted"
              )}
              title={invalid ? `${name} is not a valid e-mail address` : name}
            >
              {contact ? <PersonAvatar person={contact} size={22} presenceTooltip={false} /> : <MailIcon className="size-3.5 shrink-0" />}
              <span className="truncate">{name}</span>
              {invalid && <span className="sr-only">(not a valid e-mail address)</span>}
              <button
                type="button"
                aria-label={`Remove ${name}`}
                onClick={(e) => {
                  e.stopPropagation()
                  onChange(selected.filter((x) => recipientKey(x) !== recipientKey(r)))
                }}
                className="inline-flex size-5 shrink-0 items-center justify-center rounded-full outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <XIcon className="size-3" />
              </button>
            </span>
          )
        })}
        <input
          ref={inputRef}
          autoFocus={autoFocus}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
          }}
          onKeyDown={onKeyDown}
          onBlur={() => {
            if (allowEmails && query.includes("@")) addEmail(query)
          }}
          placeholder={selected.length ? "" : placeholder}
          role="combobox"
          aria-expanded
          aria-controls={listId}
          aria-activedescendant={rows && !showEmailRow ? `${listId}-${matches[current]?.id}` : undefined}
          aria-label={placeholder}
          className="h-7 min-w-32 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>

      <div>
        <div className="px-1 pb-1.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">{listLabel}</div>
        <ChatScrollArea className="rounded-lg border" style={{ height: listHeight }}>
          <div id={listId} role="listbox" aria-multiselectable aria-label={listLabel} className="p-1">
            {showEmailRow && (
              <button
                type="button"
                onClick={() => addEmail(typedEmail)}
                className="flex w-full items-center gap-3 rounded-md bg-accent px-2 py-2 text-left text-sm outline-none"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <MailIcon className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs text-muted-foreground">No matches.</span>
                  <span className="block truncate">
                    Press <kbd className="font-sans font-medium">Enter</kbd> to invite <span className="font-medium">{typedEmail}</span>
                  </span>
                </span>
              </button>
            )}
            {matches.map((p, i) => {
              const isSelected = selectedIds.has(p.id)
              return (
                <button
                  key={p.id}
                  id={`${listId}-${p.id}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  tabIndex={-1}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => toggle(p)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left outline-none",
                    i === current && !showEmailRow && "bg-accent"
                  )}
                >
                  <PersonAvatar person={p} size={32} presence={p.presence} presenceTooltip={false} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{p.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{p.email}</span>
                  </span>
                  <span
                    className={cn(
                      "flex size-5 items-center justify-center rounded-full border transition-colors",
                      isSelected ? "border-primary bg-primary text-primary-foreground" : "border-input"
                    )}
                  >
                    {isSelected && <CheckIcon className="size-3" />}
                  </span>
                </button>
              )
            })}
            {!rows && !showEmailRow && (
              <p className="px-2 py-8 text-center text-sm text-muted-foreground">No people match ‘{query.trim()}’.</p>
            )}
          </div>
        </ChatScrollArea>
      </div>
    </div>
  )
}
