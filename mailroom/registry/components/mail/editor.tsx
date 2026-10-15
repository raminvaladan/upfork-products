"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import type { RichTextProps } from "./rich-text"

export type { RichTextHandle } from "./rich-text"

type RichTextModule = typeof import("./rich-text")
let loaded: RichTextModule | null = null
const load = () =>
  import("./rich-text").then((module) => {
    loaded = module
    return module
  })
const RichText = React.lazy(load)

let preloaded = false
/** Fetches the editor in the background, so opening Compose or the reply box never waits for it. */
export function preloadEditor() {
  if (preloaded) return
  preloaded = true
  void load()
}

/**
 * The rich-text editor, loaded on first use. Until it arrives, a stand-in of the same size shows the placeholder,
 * so nothing jumps.
 */
export function Editor(props: RichTextProps) {
  // Already fetched (it preloads while the page is idle): mount it in this very render.
  if (loaded) return <loaded.default {...props} />
  return (
    <React.Suspense fallback={<Standin {...props} />}>
      <RichText {...props} />
    </React.Suspense>
  )
}

function Standin({ placeholder, toolbarPosition, footer, className, contentClassName, toolbar }: RichTextProps) {
  const bar = <div aria-hidden className={cn("h-8", toolbar === "full" ? "w-60" : "w-36")} />
  const content = <div className={cn("text-sm leading-6 text-muted-foreground", contentClassName)}>{placeholder}</div>
  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      {toolbarPosition === "top" && bar}
      {content}
      {toolbarPosition === "bottom" && (
        <div className="flex items-center gap-1 pt-2">
          {bar}
          {footer}
        </div>
      )}
    </div>
  )
}
