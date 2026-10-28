"use client"

import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { useModKey } from "@/hooks/use-platform"
import { cn } from "@/lib/utils"

/**
 * A shortcut in `kbd` style (§11.7). "mod" becomes ⌘ on macOS and Ctrl elsewhere; keys pressed one after the other
 * (G then F) are joined by "then".
 */
export function KeyboardShortcut({ keys, sequence = false, className }: { keys: string[]; sequence?: boolean; className?: string }) {
  const mod = useModKey()
  const shown = keys.map((key) => (key === "mod" ? mod : key))
  return (
    <KbdGroup className={cn("text-muted-foreground", className)}>
      {shown.map((key, index) => (
        <span key={`${key}-${index}`} className="inline-flex items-center gap-1">
          {sequence && index > 0 && <span className="text-caption">then</span>}
          <Kbd>{key}</Kbd>
        </span>
      ))}
    </KbdGroup>
  )
}
