"use client"

import * as React from "react"
import { CheckIcon, CopyIcon } from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * A small, safe Markdown renderer for chat messages: bold, italic, strikethrough, `inline code`, fenced code
 * blocks (with a copy button), links (http, https, mailto only), bare URLs, bulleted and numbered lists and
 * @mentions. It builds React elements from tokens and never injects HTML.
 */

type Inline =
  | { t: "text"; v: string }
  | { t: "code"; v: string }
  | { t: "strong" | "em" | "del"; c: Inline[] }
  | { t: "link"; href: string; c: Inline[] }
  | { t: "mention"; name: string }

type Block =
  | { t: "p"; lines: Inline[][] }
  | { t: "ul" | "ol"; items: Inline[][]; start: number }
  | { t: "code"; lang: string; code: string }

const SAFE_HREF = /^(https?:\/\/|mailto:)/i

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function mentionRegex(names: string[]) {
  if (!names.length) return null
  const alts = [...names].sort((a, b) => b.length - a.length).map(escapeRegExp).join("|")
  return new RegExp(`@(${alts})(?![\\p{L}])`, "u")
}

interface Rule {
  re: RegExp
  build: (m: RegExpExecArray, mentions: RegExp | null) => Inline
}

const RULES: Rule[] = [
  { re: /`([^`\n]+)`/, build: (m) => ({ t: "code", v: m[1] }) },
  {
    re: /\[([^\]\n]+)\]\(((?:https?:\/\/|mailto:)[^\s)]+)\)/,
    build: (m, mentions) => ({ t: "link", href: m[2], c: parseInline(m[1], mentions) }),
  },
  { re: /\*\*([^*\n](?:[^\n]*?[^*\n])?)\*\*/, build: (m, mentions) => ({ t: "strong", c: parseInline(m[1], mentions) }) },
  { re: /~~([^~\n]+)~~/, build: (m, mentions) => ({ t: "del", c: parseInline(m[1], mentions) }) },
  { re: /(?<![\w*])\*(?![\s*])([^*\n]*?[^\s*])\*(?![\w*])/, build: (m, mentions) => ({ t: "em", c: parseInline(m[1], mentions) }) },
  { re: /(?<![\w_])_(?![\s_])([^_\n]*?[^\s_])_(?![\w_])/, build: (m, mentions) => ({ t: "em", c: parseInline(m[1], mentions) }) },
  {
    re: /https?:\/\/[^\s<>()]+[^\s<>().,:;"'!?\]]/,
    build: (m) => ({ t: "link", href: m[0], c: [{ t: "text", v: m[0].replace(/^https?:\/\//, "") }] }),
  },
]

function parseInline(src: string, mentions: RegExp | null): Inline[] {
  const out: Inline[] = []
  let rest = src
  while (rest) {
    let best: { index: number; length: number; node: Inline } | null = null
    const rules: Rule[] = mentions ? [...RULES, { re: mentions, build: (m) => ({ t: "mention", name: m[1] }) }] : RULES
    for (const rule of rules) {
      const m = rule.re.exec(rest)
      if (m && (best === null || m.index < best.index)) best = { index: m.index, length: m[0].length, node: rule.build(m, mentions) }
    }
    if (!best) {
      out.push({ t: "text", v: rest })
      break
    }
    if (best.index > 0) out.push({ t: "text", v: rest.slice(0, best.index) })
    out.push(best.node)
    rest = rest.slice(best.index + best.length)
  }
  return out
}

export function parseMarkdown(src: string, mentionNames: string[] = []): Block[] {
  const mentions = mentionRegex(mentionNames)
  const lines = src.replace(/\r\n?/g, "\n").split("\n")
  const blocks: Block[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const fence = /^\s*```\s*([\w+-]*)\s*$/.exec(line)
    if (fence) {
      const body: string[] = []
      i++
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) body.push(lines[i++])
      i++
      blocks.push({ t: "code", lang: fence[1], code: body.join("\n") })
      continue
    }
    const bullet = /^\s*[-*+]\s+(.*)$/
    const numbered = /^\s*(\d+)[.)]\s+(.*)$/
    if (bullet.test(line)) {
      const items: Inline[][] = []
      while (i < lines.length && bullet.test(lines[i])) items.push(parseInline(bullet.exec(lines[i++])![1], mentions))
      blocks.push({ t: "ul", items, start: 1 })
      continue
    }
    if (numbered.test(line)) {
      const items: Inline[][] = []
      const start = Number(numbered.exec(line)![1])
      while (i < lines.length && numbered.test(lines[i])) items.push(parseInline(numbered.exec(lines[i++])![2], mentions))
      blocks.push({ t: "ol", items, start })
      continue
    }
    if (!line.trim()) {
      i++
      continue
    }
    const para: Inline[][] = []
    while (i < lines.length && lines[i].trim() && !bullet.test(lines[i]) && !numbered.test(lines[i]) && !/^\s*```/.test(lines[i])) {
      para.push(parseInline(lines[i++], mentions))
    }
    blocks.push({ t: "p", lines: para })
  }
  return blocks
}

/** Counts matches of `query` in the rendered text of a message (the same text the highlighter marks). */
export function countMatches(src: string, query: string, mentionNames: string[] = []) {
  const q = query.trim().toLowerCase()
  if (!q) return 0
  let count = 0
  const visit = (nodes: Inline[]) => {
    for (const n of nodes) {
      if (n.t === "text" || n.t === "code") count += occurrences(n.v.toLowerCase(), q)
      else if (n.t === "mention") count += occurrences(`@${n.name}`.toLowerCase(), q)
      else visit(n.c)
    }
  }
  for (const b of parseMarkdown(src, mentionNames)) {
    if (b.t === "p") b.lines.forEach(visit)
    else if (b.t === "code") count += occurrences(b.code.toLowerCase(), q)
    else b.items.forEach(visit)
  }
  return count
}

function occurrences(haystack: string, needle: string) {
  if (!needle) return 0
  let n = 0
  for (let i = haystack.indexOf(needle); i !== -1; i = haystack.indexOf(needle, i + needle.length)) n++
  return n
}

interface HighlightState {
  query: string
  /** Index (within this message) of the current match, or -1. */
  current: number
  seen: number
}

function highlight(text: string, h: HighlightState | null): React.ReactNode {
  if (!h || !h.query) return text
  const lower = text.toLowerCase()
  const q = h.query.toLowerCase()
  const parts: React.ReactNode[] = []
  let from = 0
  for (let i = lower.indexOf(q); i !== -1; i = lower.indexOf(q, i + q.length)) {
    if (i > from) parts.push(text.slice(from, i))
    const isCurrent = h.seen === h.current
    parts.push(
      <mark
        key={`${i}-${h.seen}`}
        data-current-match={isCurrent || undefined}
        className={cn(
          "rounded-[3px] bg-current/15 px-px text-inherit",
          isCurrent && "bg-current/30 ring-2 ring-current/40"
        )}
      >
        {text.slice(i, i + q.length)}
      </mark>
    )
    h.seen++
    from = i + q.length
  }
  if (!parts.length) return text
  if (from < text.length) parts.push(text.slice(from))
  return parts
}

function renderInline(nodes: Inline[], h: HighlightState | null, key = ""): React.ReactNode[] {
  return nodes.map((n, i) => {
    const k = `${key}${i}`
    switch (n.t) {
      case "text":
        return <React.Fragment key={k}>{highlight(n.v, h)}</React.Fragment>
      case "code":
        return (
          <code key={k} className="rounded-[5px] bg-current/10 px-1 py-px font-mono text-[0.86em]">
            {highlight(n.v, h)}
          </code>
        )
      case "strong":
        return (
          <strong key={k} className="font-semibold">
            {renderInline(n.c, h, k)}
          </strong>
        )
      case "em":
        return (
          <em key={k} className="italic">
            {renderInline(n.c, h, k)}
          </em>
        )
      case "del":
        return (
          <del key={k} className="opacity-80">
            {renderInline(n.c, h, k)}
          </del>
        )
      case "link":
        return SAFE_HREF.test(n.href) ? (
          <a
            key={k}
            href={n.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="font-medium underline decoration-current/40 underline-offset-[3px] transition-colors hover:decoration-current"
          >
            {renderInline(n.c, h, k)}
          </a>
        ) : (
          <React.Fragment key={k}>{renderInline(n.c, h, k)}</React.Fragment>
        )
      case "mention":
        return (
          <span key={k} className="rounded-[5px] bg-current/10 px-1 font-medium">
            {highlight(`@${n.name}`, h)}
          </span>
        )
    }
  })
}

export function CodeBlock({ code, lang, highlightNode }: { code: string; lang: string; highlightNode?: React.ReactNode }) {
  const [copied, setCopied] = React.useState(false)
  React.useEffect(() => {
    if (!copied) return
    const id = window.setTimeout(() => setCopied(false), 1600)
    return () => window.clearTimeout(id)
  }, [copied])
  return (
    <div className="group/code relative my-1 overflow-hidden rounded-lg bg-current/[0.07] ring-1 ring-current/10">
      <div className="flex h-7 items-center justify-between pl-3 pr-1 text-[11px] opacity-70">
        <span className="font-mono">{lang || "code"}</span>
        <button
          type="button"
          aria-label={copied ? "Copied" : "Copy code"}
          onClick={(e) => {
            e.stopPropagation()
            void navigator.clipboard?.writeText(code).then(() => setCopied(true), () => setCopied(true))
          }}
          className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 font-sans transition-colors hover:bg-current/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {copied ? <CheckIcon className="size-3.5" /> : <CopyIcon className="size-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto px-3 pb-2.5 font-mono text-[12.5px] leading-5">
        <code>{highlightNode ?? code}</code>
      </pre>
    </div>
  )
}

export interface MarkdownProps {
  text: string
  mentionNames?: string[]
  /** Search highlighting: the query, and which match inside this message is the current one (-1: none). */
  search?: { query: string; current: number } | null
  /** Rendered at the end of the last paragraph (the bubble's floating time). */
  tail?: React.ReactNode
  className?: string
}

export function Markdown({ text, mentionNames, search, tail, className }: MarkdownProps) {
  const blocks = React.useMemo(() => parseMarkdown(text, mentionNames), [text, mentionNames])
  const h: HighlightState | null = search?.query ? { query: search.query, current: search.current, seen: 0 } : null
  const last = blocks.length - 1
  return (
    <div className={cn("space-y-1.5 break-words [overflow-wrap:anywhere]", className)}>
      {blocks.map((b, i) => {
        if (b.t === "p") {
          return (
            <p key={i}>
              {b.lines.map((line, j) => (
                <React.Fragment key={j}>
                  {j > 0 && <br />}
                  {renderInline(line, h, `${i}-${j}-`)}
                </React.Fragment>
              ))}
              {i === last && tail}
            </p>
          )
        }
        if (b.t === "code") {
          return <CodeBlock key={i} code={b.code} lang={b.lang} highlightNode={h ? highlight(b.code, h) : undefined} />
        }
        const List = b.t === "ul" ? "ul" : "ol"
        return (
          <List
            key={i}
            start={b.t === "ol" && b.start !== 1 ? b.start : undefined}
            className={cn("space-y-0.5 pl-5", b.t === "ul" ? "list-disc" : "list-decimal", "marker:opacity-60")}
          >
            {b.items.map((item, j) => (
              <li key={j} className="pl-0.5">
                {renderInline(item, h, `${i}-${j}-`)}
              </li>
            ))}
          </List>
        )
      })}
      {(blocks.length === 0 || blocks[last].t !== "p") && tail ? <p className="text-right">{tail}</p> : null}
    </div>
  )
}

/** One line of inline Markdown (list previews keep bold and italic but stay on one line). */
export function InlineMarkdown({ text, className }: { text: string; className?: string }) {
  const nodes = React.useMemo(() => flattenLinks(parseInline(text.replace(/\s*\n\s*/g, " "), null)), [text])
  return <span className={className}>{renderInline(nodes, null)}</span>
}

/** Previews sit inside buttons: links become their plain text there. */
function flattenLinks(nodes: Inline[]): Inline[] {
  return nodes.flatMap((n): Inline[] => {
    if (n.t === "link") return flattenLinks(n.c)
    if (n.t === "strong" || n.t === "em" || n.t === "del") return [{ ...n, c: flattenLinks(n.c) }]
    return [n]
  })
}
