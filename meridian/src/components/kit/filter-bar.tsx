"use client"

import { Search, X } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

/**
 * A search field that reports after the typing stops (200ms, §11.6) and clears with × or Escape. The text shows at
 * once; only `onSearch` waits.
 */
export function SearchInput({
  value,
  onSearch,
  placeholder = "Search",
  label = "Search",
  delay = 200,
  className,
}: {
  value: string
  onSearch: (value: string) => void
  placeholder?: string
  label?: string
  delay?: number
  className?: string
}) {
  const [text, setText] = React.useState(value)
  const [last, setLast] = React.useState(value)
  if (value !== last) {
    setLast(value)
    setText(value)
  }
  const latest = React.useRef(onSearch)
  React.useEffect(() => {
    latest.current = onSearch
  })

  React.useEffect(() => {
    if (text === value) return
    const timer = window.setTimeout(() => latest.current(text), delay)
    return () => window.clearTimeout(timer)
  }, [text, value, delay])

  return (
    <div className={cn("relative w-full sm:w-72", className)}>
      <Search aria-hidden strokeWidth={1.75} className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && text) {
            event.stopPropagation()
            setText("")
            onSearch("")
          }
        }}
        className="h-8 px-8 [&::-webkit-search-cancel-button]:hidden"
      />
      {text && (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Clear search"
          className="absolute top-1/2 right-1 -translate-y-1/2"
          onClick={() => {
            setText("")
            onSearch("")
          }}
        >
          <X strokeWidth={1.75} />
        </Button>
      )}
    </div>
  )
}

/**
 * The row of controls above a table or list (§11.7): search, filters and views on the left, actions on the right, a
 * "Clear" when anything is filtered.
 */
export function FilterBar({
  children,
  actions,
  onClear,
  active = false,
  className,
}: {
  children: React.ReactNode
  actions?: React.ReactNode
  onClear?: () => void
  active?: boolean
  className?: string
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {/* Full width on phones, so the actions wrap below instead of squeezing the search. */}
      <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto sm:flex-1">
        {children}
        {active && onClear && (
          <Button variant="ghost" size="sm" onClick={onClear} className="h-8 text-muted-foreground">
            Clear
            <X strokeWidth={1.75} />
          </Button>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
