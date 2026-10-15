"use client"

import * as React from "react"
import type { LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import type { LabelColor, MailLabel } from "./types"

/** The five label hues as whole class names, so Tailwind finds them. */
export const LABEL_STYLES: Record<LabelColor, { dot: string; pill: string; swatch: string }> = {
  violet: {
    dot: "bg-violet-500",
    pill: "bg-violet-500/10 text-violet-700 ring-violet-500/20 hover:bg-violet-500/15 dark:text-violet-300",
    swatch: "bg-violet-500 ring-violet-500",
  },
  teal: {
    dot: "bg-teal-500",
    pill: "bg-teal-500/10 text-teal-700 ring-teal-500/20 hover:bg-teal-500/15 dark:text-teal-300",
    swatch: "bg-teal-500 ring-teal-500",
  },
  orange: {
    dot: "bg-orange-500",
    pill: "bg-orange-500/10 text-orange-700 ring-orange-500/20 hover:bg-orange-500/15 dark:text-orange-300",
    swatch: "bg-orange-500 ring-orange-500",
  },
  lime: {
    dot: "bg-lime-500",
    pill: "bg-lime-500/10 text-lime-700 ring-lime-500/25 hover:bg-lime-500/15 dark:text-lime-300",
    swatch: "bg-lime-500 ring-lime-500",
  },
  pink: {
    dot: "bg-pink-500",
    pill: "bg-pink-500/10 text-pink-700 ring-pink-500/20 hover:bg-pink-500/15 dark:text-pink-300",
    swatch: "bg-pink-500 ring-pink-500",
  },
}

export const LABEL_COLORS = Object.keys(LABEL_STYLES) as LabelColor[]

/**
 * Muted text that sits on a muted or accent surface. shadcn's muted-foreground on muted is 4.3:1, a little under AA;
 * the foreground at 60% is the same palette and clears it in both themes.
 */
export const TEXT_ON_MUTED = "text-foreground/60"

export function LabelDot({ color, className }: { color: LabelColor; className?: string }) {
  return <span aria-hidden className={cn("inline-block size-2 shrink-0 rounded-full", LABEL_STYLES[color].dot, className)} />
}

export function LabelPill({ label, onClick, className }: { label: MailLabel; onClick?: () => void; className?: string }) {
  const classes = cn(
    "inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium ring-1 transition-colors ring-inset",
    LABEL_STYLES[label.color].pill,
    className,
  )
  const body = (
    <>
      <LabelDot color={label.color} className="size-1.5" />
      {label.name}
    </>
  )
  if (!onClick) return <span className={classes}>{body}</span>
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label.name} label, manage labels`}
      data-hit={40}
      className={cn(
        classes,
        "relative cursor-pointer outline-none after:absolute after:inset-x-0 after:-inset-y-2 after:content-[''] focus-visible:ring-2 focus-visible:ring-ring",
      )}
    >
      {body}
    </button>
  )
}

/** "E", "G I", "⌘ ↵": each key in its own cap. */
export function Keys({ keys, className }: { keys: string; className?: string }) {
  return (
    <KbdGroup className={className}>
      {keys.split(" ").map((key, i) => (
        <Kbd key={i} className="font-mono text-[11px] text-foreground/60">
          {key}
        </Kbd>
      ))}
    </KbdGroup>
  )
}

export function Hint({ label, keys }: { label: string; keys?: string }) {
  return (
    <span className="flex items-center gap-2">
      {label}
      {keys ? <Keys keys={keys} /> : null}
    </span>
  )
}

type ActionButtonProps = Omit<React.ComponentProps<typeof Button>, "children"> & {
  label: string
  icon: LucideIcon
  keys?: string
  tooltipSide?: "top" | "bottom" | "left" | "right"
  destructive?: boolean
  pressed?: boolean
  iconClassName?: string
}

/** An icon-only button with its name for screen readers and a tooltip showing the name and its shortcut. */
export function ActionButton({
  label,
  icon: Icon,
  keys,
  tooltipSide = "bottom",
  destructive,
  pressed,
  className,
  iconClassName,
  size = "icon-sm",
  ...props
}: ActionButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size={size}
          aria-label={label}
          aria-pressed={pressed}
          className={cn(
            "text-muted-foreground hover:text-foreground",
            destructive && "text-destructive hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/15",
            className,
          )}
          {...props}
        >
          <Icon className={iconClassName} />
        </Button>
      </TooltipTrigger>
      <TooltipContent side={tooltipSide}>
        <Hint label={label} keys={keys} />
      </TooltipContent>
    </Tooltip>
  )
}

/** Text with the search matches marked. */
export function Highlight({ text, ranges }: { text: string; ranges: [number, number][] }) {
  if (ranges.length === 0) return <>{text}</>
  const parts: React.ReactNode[] = []
  let at = 0
  ranges.forEach(([from, to], i) => {
    if (from > at) parts.push(text.slice(at, from))
    parts.push(
      <mark key={i} className="rounded-[3px] bg-primary/10 px-px font-medium text-foreground">
        {text.slice(from, to)}
      </mark>,
    )
    at = to
  })
  if (at < text.length) parts.push(text.slice(at))
  return <>{parts}</>
}

/** A small count in a fixed-width slot; nothing when zero, so labels never jump. */
export function Count({ value, active, className }: { value: number; active?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "ml-auto min-w-6 text-right font-mono text-xs tabular-nums",
        active ? "font-semibold text-foreground" : "text-muted-foreground",
        value === 0 && "invisible",
        className,
      )}
    >
      {value}
    </span>
  )
}

/** The editor's look: lists, links, images, quotes and the placeholder, without a global stylesheet. */
export const EDITOR_CLASSES = cn(
  "text-sm leading-6 outline-none [&_.ProseMirror]:min-h-[inherit] [&_.ProseMirror]:outline-none",
  "[&_li_p]:my-0 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-0 [&_p+p]:mt-3 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5",
  "[&_a]:font-medium [&_a]:underline [&_a]:underline-offset-2 [&_strong]:font-semibold",
  "[&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground",
  "[&_img]:my-2 [&_img]:max-h-72 [&_img]:max-w-full [&_img]:rounded-md [&_img]:ring-1 [&_img]:ring-border [&_img.ProseMirror-selectednode]:ring-2 [&_img.ProseMirror-selectednode]:ring-ring",
  "[&_.is-editor-empty:first-child]:before:pointer-events-none [&_.is-editor-empty:first-child]:before:float-left [&_.is-editor-empty:first-child]:before:h-0 [&_.is-editor-empty:first-child]:before:text-muted-foreground [&_.is-editor-empty:first-child]:before:content-[attr(data-placeholder)]",
)
