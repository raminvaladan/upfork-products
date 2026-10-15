"use client"

import * as React from "react"
import { LinkIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Kbd } from "@/components/ui/kbd"
import { cn } from "@/lib/utils"
import { toolButton } from "./styles"

/** Accepts "https://…", "mailto:…" or a bare domain ("example.com/page" → https://example.com/page). */
export function normaliseUrl(raw: string): string | null {
  const value = raw.trim()
  if (!value) return null
  if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(value)) return value
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`
  try {
    const url = new URL(withScheme)
    if (!/^https?:$/.test(url.protocol)) return null
    if (!url.hostname.includes(".") && url.hostname !== "localhost") return null
    return url.toString()
  } catch {
    return null
  }
}

export function LinkPopover({
  open,
  onOpenChange,
  initialText,
  onInsert,
  triggerClassName,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialText: string
  onInsert: (markdown: string) => void
  triggerClassName?: string
}) {
  const [url, setUrl] = React.useState("")
  const [text, setText] = React.useState("")
  const [touched, setTouched] = React.useState(false)
  const id = React.useId()

  // Each time it opens: the selected words become the link text.
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setUrl("")
      setText(initialText)
      setTouched(false)
    }
  }

  const normalised = normaliseUrl(url)
  const error = touched && url.trim() && !normalised ? "Enter a valid web address, like https://example.com" : null

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!normalised) return
    const label = text.trim()
    onInsert(label ? `[${label.replace(/[[\]]/g, "")}](${normalised})` : normalised)
    onOpenChange(false)
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              aria-label="Insert link"
              className={cn(toolButton, triggerClassName)}
            />
          }
        >
          <LinkIcon />
        </TooltipTrigger>
        <TooltipContent side="top">
          Insert link <Kbd className="ml-1">Ctrl ⇧ K</Kbd>
        </TooltipContent>
      </Tooltip>
      <PopoverContent side="top" align="start" className="w-80">
        <form onSubmit={submit} className="grid gap-3" noValidate>
          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-url`}>URL</Label>
            <Input
              id={`${id}-url`}
              type="url"
              inputMode="url"
              autoFocus
              placeholder="https://example.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onBlur={() => setTouched(true)}
              aria-invalid={!!error}
              aria-describedby={error ? `${id}-error` : undefined}
            />
            {error && (
              <p id={`${id}-error`} className="text-xs text-destructive">
                {error}
              </p>
            )}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-text`}>Text</Label>
            <Input id={`${id}-text`} placeholder="Link text (optional)" value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={!url.trim()}>
              Insert link
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  )
}
