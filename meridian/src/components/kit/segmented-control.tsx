"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export type SegmentedOption<T extends string> = {
  value: T
  label: React.ReactNode
  /** Accessible name when `label` is an icon only. */
  ariaLabel?: string
}

/**
 * A radio group drawn as a segmented control (§7.2: the selected segment is a card with a shadow inside a muted
 * track). Arrow keys move the selection, Tab enters and leaves the group.
 */
export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  fullWidth = false,
  size = "md",
  className,
}: {
  value: T
  options: readonly SegmentedOption<T>[]
  onChange: (value: T) => void
  ariaLabel: string
  fullWidth?: boolean
  /** `sm` (24px) sits in card headers next to a title; `md` (28px) everywhere else. */
  size?: "sm" | "md"
  className?: string
}) {
  const refs = React.useRef<(HTMLButtonElement | null)[]>([])

  function onKeyDown(event: React.KeyboardEvent, index: number) {
    const forward = event.key === "ArrowRight" || event.key === "ArrowDown"
    const back = event.key === "ArrowLeft" || event.key === "ArrowUp"
    if (!forward && !back) return
    event.preventDefault()
    const next = (index + (forward ? 1 : -1) + options.length) % options.length
    onChange(options[next].value)
    refs.current[next]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex max-w-full gap-0.5 rounded-[10px] bg-muted p-0.5",
        fullWidth && "flex w-full",
        className,
      )}
    >
      {options.map((option, index) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            ref={(node) => {
              refs.current[index] = node
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={option.ariaLabel}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-lg text-caption whitespace-nowrap transition-[color,background-color,box-shadow] duration-(--dur-fast) [&_svg]:size-3.5 [&_svg]:shrink-0",
              size === "sm" ? "h-6 px-2" : "h-7 px-2.5",
              fullWidth && "flex-1",
              selected
                ? "bg-card text-foreground shadow-xs inset-shadow-highlight"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
