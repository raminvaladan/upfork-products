"use client"

import { Check, ChevronDown } from "lucide-react"
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react"

import { cn } from "@/lib/utils"

export type MiniOption<Id extends string> = { id: Id; label: string }

/**
 * A themed single choice for a toolbar: sort, currency. Base UI's Select is a fair weight for one list of seven words on a page with a budget, and a native `<select>` isn't allowed
 * (BUILD-RULES). The list opens on click or Enter, arrow keys and Home and End move, typing isn't needed for so few, Escape and an outside click close it, and focus returns to the button.
 */
export function MiniSelect<Id extends string>({
  value,
  options,
  onChange,
  label,
  prefix,
  className,
  align = "end",
  placeholder,
}: {
  value: Id | null
  options: readonly MiniOption<Id>[]
  onChange: (id: Id) => void
  label: string
  prefix?: string
  className?: string
  align?: "start" | "end"
  /** What the button says before anything is chosen. */
  placeholder?: string
}) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const id = useId()
  const current = options.find((option) => option.id === value)

  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", outside)
    list.current?.focus({ preventScroll: true })
    return () => document.removeEventListener("pointerdown", outside)
  }, [open])

  const close = () => {
    setOpen(false)
    button.current?.focus({ preventScroll: true })
  }
  const choose = (next: Id) => {
    onChange(next)
    close()
  }
  const openList = () => {
    setActive(
      Math.max(
        0,
        options.findIndex((option) => option.id === value),
      ),
    )
    setOpen(true)
  }
  const onListKey = (event: KeyboardEvent) => {
    const last = options.length - 1
    const move = (index: number) => {
      event.preventDefault()
      setActive(index)
    }
    if (event.key === "ArrowDown") move(active === last ? 0 : active + 1)
    else if (event.key === "ArrowUp") move(active === 0 ? last : active - 1)
    else if (event.key === "Home") move(0)
    else if (event.key === "End") move(last)
    else if (event.key === "Escape") {
      event.preventDefault()
      event.stopPropagation()
      close()
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      choose((options[active] as MiniOption<Id>).id)
    } else if (event.key === "Tab") setOpen(false)
  }

  return (
    <div ref={box} className={cn("relative", className)} data-mini-select="">
      <button
        ref={button}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${prefix ?? `${label}:`} ${current?.label ?? placeholder ?? ""}`}
        onClick={() => (open ? setOpen(false) : openList())}
        className="flex min-h-11 w-full items-center justify-between gap-2 rounded-control border border-input-strong/60 bg-card ps-3.5 pe-3 text-sm transition-colors duration-150 hover:bg-muted"
      >
        <span className="truncate">
          {prefix && current ? <span className="text-muted-foreground max-sm:hidden">{prefix} </span> : null}
          <span className="font-medium">{current?.label ?? placeholder}</span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>
      {open ? (
        <ul
          ref={list}
          role="listbox"
          tabIndex={0}
          aria-label={label}
          aria-activedescendant={`${id}-${active}`}
          onKeyDown={onListKey}
          className={cn(
            "mini-select-list absolute top-full z-30 mt-1.5 max-h-80 min-w-full overflow-y-auto rounded-base border border-border bg-popover p-1 text-popover-foreground shadow-lg outline-none",
            align === "end" ? "end-0" : "start-0",
          )}
          data-lenis-prevent=""
        >
          {options.map((option, index) => (
            <li
              key={option.id}
              id={`${id}-${index}`}
              role="option"
              aria-selected={option.id === value}
              data-active={index === active ? "" : undefined}
              onPointerEnter={() => setActive(index)}
              onClick={() => choose(option.id)}
              className="flex min-h-11 cursor-default items-center justify-between gap-4 rounded-control px-3 text-sm whitespace-nowrap aria-selected:font-medium data-active:bg-muted"
            >
              {option.label}
              {option.id === value ? <Check aria-hidden="true" className="size-4 text-primary-text" /> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
