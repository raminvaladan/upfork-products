"use client"

import { FileText, Paperclip, X } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { formatNumber } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { Transaction } from "@/types/finance"

export type Receipt = NonNullable<Transaction["receipt"]>

const accepted = ["image/png", "image/jpeg", "image/webp", "image/heic", "application/pdf"]
const maxBytes = 10 * 1024 * 1024

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${formatNumber(bytes / 1024, { decimals: 0 })} KB`
  return `${formatNumber(bytes / (1024 * 1024), { decimals: 1 })} MB`
}

/**
 * A receipt drop zone (§12.4 "receipt dropzone", "Attach receipt"): drop or choose one image or PDF up to 10 MB. The
 * template keeps the file's name, size and type with the transaction (a real backend would upload it); the file
 * itself stays in the browser.
 */
export function ReceiptDropzone({
  value,
  onChange,
  id,
  className,
}: {
  value: Receipt | null | undefined
  onChange: (receipt: Receipt | null) => void
  id?: string
  className?: string
}) {
  const input = React.useRef<HTMLInputElement>(null)
  const [over, setOver] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const errorId = React.useId()

  function take(file: File | undefined) {
    if (!file) return
    if (!accepted.includes(file.type)) return setError("Use a PNG, JPG, WebP, HEIC or PDF file")
    if (file.size > maxBytes) return setError("Keep the file under 10 MB")
    setError(null)
    onChange({ name: file.name, size: file.size, type: file.type })
  }

  if (value) {
    return (
      <div className={cn("flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5", className)}>
        <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <FileText strokeWidth={1.75} className="size-4" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-body-strong">{value.name}</span>
          <span className="text-caption text-muted-foreground">
            {value.type === "application/pdf" ? "PDF" : "Image"} · {formatBytes(value.size)}
          </span>
        </span>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove ${value.name}`} onClick={() => onChange(null)}>
          <X strokeWidth={1.75} />
        </Button>
      </div>
    )
  }

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <button
        id={id}
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(event) => {
          event.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault()
          setOver(false)
          take(event.dataTransfer.files[0])
        }}
        aria-describedby={error ? errorId : undefined}
        className={cn(
          "flex w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed bg-card px-4 py-5 text-center transition-colors duration-(--dur-fast) hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          over && "border-primary bg-primary-soft/40",
          error && "border-negative/40",
        )}
      >
        <Paperclip aria-hidden strokeWidth={1.75} className="size-4 text-muted-foreground" />
        <span className="text-body-strong">Drop a receipt or choose a file</span>
        <span className="text-caption text-muted-foreground">PNG, JPG, HEIC or PDF · up to 10 MB</span>
      </button>
      <input
        ref={input}
        type="file"
        accept={accepted.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          take(event.target.files?.[0])
          event.target.value = ""
        }}
      />
      {error && (
        <p id={errorId} className="text-caption text-negative-text">
          {error}
        </p>
      )}
    </div>
  )
}
