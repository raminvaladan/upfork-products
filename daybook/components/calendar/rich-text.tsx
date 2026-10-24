"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

const ALLOWED = new Set(["P", "BR", "STRONG", "B", "EM", "I", "A", "UL", "OL", "LI"])

/** Plain text (old data) or rich text: plain text becomes paragraphs. */
const isHtml = (s: string) => /^\s*</.test(s)

function toNodes(node: Node, key: string): React.ReactNode {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent
  if (node.nodeType !== Node.ELEMENT_NODE) return null
  const el = node as Element
  const children = Array.from(el.childNodes).map((c, i) => toNodes(c, `${key}.${i}`))
  if (!ALLOWED.has(el.tagName)) return <React.Fragment key={key}>{children}</React.Fragment>
  switch (el.tagName) {
    case "P":
      return <p key={key}>{children}</p>
    case "BR":
      return <br key={key} />
    case "STRONG":
    case "B":
      return <strong key={key}>{children}</strong>
    case "EM":
    case "I":
      return <em key={key}>{children}</em>
    case "UL":
      return <ul key={key}>{children}</ul>
    case "OL":
      return <ol key={key}>{children}</ol>
    case "LI":
      return <li key={key}>{children}</li>
    case "A": {
      const href = el.getAttribute("href") ?? ""
      const safe = /^(https?:|mailto:)/i.test(href)
      return safe ? (
        <a key={key} href={href} target="_blank" rel="noreferrer noopener">
          {children}
        </a>
      ) : (
        <React.Fragment key={key}>{children}</React.Fragment>
      )
    }
  }
}

export const proseClass =
  "space-y-1.5 text-[13px] leading-relaxed text-foreground/85 [&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-2 [&_ol]:list-decimal [&_ol]:space-y-0.5 [&_ol]:pl-5 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:space-y-0.5 [&_ul]:pl-5"

/** A description, drawn from a short allow-list of tags (never as raw HTML). */
export function RichText({ value, className }: { value?: string; className?: string }) {
  const nodes = React.useMemo(() => {
    if (!value?.trim()) return null
    if (!isHtml(value) || typeof DOMParser === "undefined") return value.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)
    const doc = new DOMParser().parseFromString(`<div>${value}</div>`, "text/html")
    return Array.from(doc.body.firstChild?.childNodes ?? []).map((n, i) => toNodes(n, String(i)))
  }, [value])
  if (!nodes) return null
  return <div className={cn(proseClass, className)}>{nodes}</div>
}

/** Text a plain-text description would have as rich text. */
export function asHtml(value: string) {
  if (!value.trim() || isHtml(value)) return value
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  return value
    .split(/\n{2,}/)
    .map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("")
}
