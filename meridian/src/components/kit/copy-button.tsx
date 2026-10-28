"use client"

import { Check, Copy } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** Copies an identifier (IBAN, SWIFT, invoice ID, error digest) and confirms it in place for 1.5s (§11.7). */
export function CopyButton({ value, label = "Copy", className }: { value: string; label?: string; className?: string }) {
  const [copied, setCopied] = React.useState(false)

  React.useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 1500)
    return () => window.clearTimeout(timer)
  }, [copied])

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
    } catch {
      toast("Couldn't copy", { description: "Your browser blocked the clipboard. Select the text and copy it instead." })
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      onClick={copy}
      aria-label={copied ? "Copied" : label}
      className={cn("text-muted-foreground", className)}
    >
      {copied ? <Check strokeWidth={2} className="text-positive-text" /> : <Copy strokeWidth={1.75} />}
    </Button>
  )
}
