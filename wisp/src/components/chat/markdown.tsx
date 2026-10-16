"use client"

import * as React from "react"
import ReactMarkdown, { type Components } from "react-markdown"
import remarkGfm from "remark-gfm"
import { useTranslations } from "next-intl"
import { GlobeIcon } from "lucide-react"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import type { Source } from "@/lib/chat/types"
import { cn } from "@/lib/utils"
import { CodeBlock } from "./code-block"

// Minimal hast shapes (the plugins only walk text and elements).
type HText = { type: "text"; value: string }
type HElement = { type: "element"; tagName: string; properties: Record<string, unknown>; children: HNode[] }
type HNode = HText | HElement | { type: string; children?: HNode[] }
type HRoot = { type: "root"; children: HNode[] }

const SKIP = new Set(["code", "pre"])
// Elements that can't hold children: the caret must never go inside one (React throws).
const VOID = new Set(["hr", "br", "img", "input", "wbr", "area", "col", "embed", "source", "track"])

/** Wraps the last words of a streaming answer in fading spans and puts the aurora caret after them. */
function rehypeStreamTail(options: { active: boolean }) {
  return (tree: HRoot) => {
    if (!options.active) return
    const texts: { node: HText; parent: HElement | HRoot; index: number }[] = []
    const walk = (node: HElement | HRoot) => {
      node.children.forEach((child, index) => {
        if (child.type === "text") texts.push({ node: child as HText, parent: node, index })
        else if (child.type === "element" && !SKIP.has((child as HElement).tagName)) walk(child as HElement)
      })
    }
    walk(tree)
    const total = texts.reduce((n, t) => n + t.node.value.length, 0)
    const fadeFrom = total - 48
    const starts: number[] = []
    texts.reduce((n, t) => (starts.push(n), n + t.node.value.length), 0)
    // From the end, so splicing a node never shifts the index of one still to come.
    for (let k = texts.length - 1; k >= 0; k--) {
      const t = texts[k]
      const start = starts[k]
      if (start + t.node.value.length <= fadeFrom) break
      const parts = t.node.value.split(/(\s+)/)
      let offset = start
      const nodes: HNode[] = parts.map((part) => {
        const at = offset
        offset += part.length
        if (!part.trim() || at < fadeFrom) return { type: "text", value: part } as HText
        return { type: "element", tagName: "span", properties: { className: ["token-fade"] }, children: [{ type: "text", value: part }] } as HElement
      })
      t.parent.children.splice(t.index, 1, ...nodes)
    }
    // The caret goes into the last block of text.
    let last: HElement | HRoot = tree
    for (;;) {
      const kids = last.children.filter((c) => c.type === "element") as HElement[]
      const tail = kids[kids.length - 1]
      if (!tail || SKIP.has(tail.tagName) || VOID.has(tail.tagName) || tail.tagName === "table") break
      last = tail
    }
    if (last !== tree || tree.children.length === 0) last.children.push({ type: "element", tagName: "span", properties: { className: ["aurora-caret"], ariaHidden: "true" }, children: [] } as HElement)
  }
}

/** [1], [2][3] → citation elements (deep research answers). */
function rehypeCitations() {
  return (tree: HRoot) => {
    const walk = (node: HElement | HRoot) => {
      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i]
        if (child.type === "element") {
          if (!SKIP.has((child as HElement).tagName)) walk(child as HElement)
          continue
        }
        if (child.type !== "text") continue
        const value = (child as HText).value
        if (!/\[\d+\]/.test(value)) continue
        const out: HNode[] = value.split(/(\[\d+\])/).map((part) => {
          const m = /^\[(\d+)\]$/.exec(part)
          return m ? ({ type: "element", tagName: "cite", properties: { dataN: m[1] }, children: [{ type: "text", value: m[1] }] } as HElement) : ({ type: "text", value: part } as HText)
        })
        node.children.splice(i, 1, ...out)
        i += out.length - 1
      }
    }
    walk(tree)
  }
}

const MarkdownContext = React.createContext<{ sources?: Source[]; streaming?: boolean; chatId?: string }>({})

function Citation({ n }: { n: number }) {
  const t = useTranslations("chat")
  const { sources } = React.useContext(MarkdownContext)
  const s = sources?.find((x) => x.id === n)
  const chip = (
    <span className="mx-0.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-md bg-accent px-1 align-[2px] font-mono text-[10px] font-semibold text-accent-foreground">{n}</span>
  )
  if (!s) return chip
  return (
    <HoverCard openDelay={120} closeDelay={80}>
      <HoverCardTrigger asChild>
        <a href={s.url} target="_blank" rel="noreferrer" aria-label={`${t("citation", { n })}: ${s.title}`} className="rounded-md no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {chip}
        </a>
      </HoverCardTrigger>
      <HoverCardContent className="w-72 p-3" side="top">
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          <GlobeIcon className="size-3.5" />
          {s.domain}
        </span>
        <span className="mt-1.5 block text-sm font-medium">{s.title}</span>
        <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{s.snippet}</span>
      </HoverCardContent>
    </HoverCard>
  )
}

function textOf(node: unknown): string {
  const n = node as { type?: string; value?: string; children?: unknown[] }
  if (n.type === "text") return n.value ?? ""
  return (n.children ?? []).map(textOf).join("")
}

const components: Components = {
  pre({ node }) {
    const code = (node?.children?.[0] ?? {}) as unknown as { properties?: { className?: string[] }; data?: { meta?: string } }
    const lang = (code.properties?.className ?? []).find((c) => c.startsWith("language-"))?.slice(9) ?? ""
    const filename = /title="([^"]+)"/.exec(code.data?.meta ?? "")?.[1]
    return <CodeFromContext code={textOf(code)} lang={lang} filename={filename} />
  },
  code({ className, children }) {
    return <code className={cn("rounded-md border bg-muted px-1.5 py-0.5 font-mono text-[0.85em]", className)}>{children}</code>
  },
  a({ href, children }) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className="font-medium text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary">
        {children}
      </a>
    )
  },
  table({ children }) {
    return (
      <div className="my-4 overflow-x-auto rounded-xl border [scrollbar-width:thin]">
        <table className="w-full border-collapse text-[13.5px] [overflow-wrap:normal] [&_tbody_tr:nth-child(even)]:bg-muted/50">{children}</table>
      </div>
    )
  },
  th({ children, style }) {
    return (
      <th style={style} className="border-b bg-muted/60 px-3 py-2 text-start text-xs font-semibold text-foreground">
        {children}
      </th>
    )
  },
  td({ children, style }) {
    return (
      <td style={style} className="border-b border-border/60 px-3 py-2 align-top">
        {children}
      </td>
    )
  },
  blockquote({ children }) {
    return <blockquote className="my-4 border-s-2 border-primary/50 bg-accent/40 py-1 ps-4 pe-3 text-foreground/85 [&>p]:my-2">{children}</blockquote>
  },
  input({ checked, type }) {
    if (type !== "checkbox") return null
    return (
      <span aria-hidden className={cn("me-2 inline-flex size-4 translate-y-[3px] items-center justify-center rounded-[4px] border border-control-border", checked && "border-primary bg-primary text-primary-foreground")}>
        {checked && (
          <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="m2.5 6.5 2.2 2.2 4.8-5" />
          </svg>
        )}
      </span>
    )
  },
  cite(props) {
    const n = Number((props as { "data-n"?: string })["data-n"])
    return <Citation n={n} />
  },
}

function CodeFromContext(p: { code: string; lang: string; filename?: string }) {
  const { streaming, chatId } = React.useContext(MarkdownContext)
  return <CodeBlock {...p} streaming={streaming} chatId={chatId} />
}

/** If one message can't render, show its plain text instead of taking the whole page down. */
class PlainTextFallback extends React.Component<{ text: string; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidUpdate(prev: { text: string }) {
    if (this.state.failed && prev.text !== this.props.text) this.setState({ failed: false })
  }
  render() {
    return this.state.failed ? <p className="whitespace-pre-wrap">{this.props.text}</p> : this.props.children
  }
}

// A finished answer always renders the same tree, and long chats are virtualised (rows mount again whenever they
// scroll back into view), so finished answers are parsed once and their element trees kept. The components inside
// (code blocks, citations) still read the context at render time, so a kept tree is safe to reuse.
const PLAIN = [] as never
const CITED = [rehypeCitations] as never
const settled = new Map<string, React.ReactElement>()
const SETTLED_MAX = 400

function settledTree(content: string, cited: boolean) {
  const key = (cited ? "c:" : "p:") + content
  let tree = settled.get(key)
  if (!tree) {
    tree = ReactMarkdown({ children: content, remarkPlugins: [remarkGfm], rehypePlugins: cited ? CITED : PLAIN, components })
    settled.set(key, tree)
    if (settled.size > SETTLED_MAX) settled.delete(settled.keys().next().value!)
  }
  return tree
}

function SettledMarkdown({ content, cited }: { content: string; cited: boolean }) {
  return settledTree(content, cited)
}

/**
 * Parses a chat's finished answers in idle time, a few at a time, so scrolling up a long chat mounts kept trees
 * instead of parsing Markdown mid-frame. Returns a cancel function.
 */
export function preparseMarkdown(items: { content: string; cited: boolean }[]) {
  const queue = items.filter((i) => i.content && !settled.has((i.cited ? "c:" : "p:") + i.content))
  if (!queue.length || typeof window === "undefined" || !("requestIdleCallback" in window)) return () => {}
  let handle = 0
  const work = (deadline: IdleDeadline) => {
    while (queue.length && deadline.timeRemaining() > 6) {
      const next = queue.pop()!
      try {
        settledTree(next.content, next.cited)
      } catch {}
    }
    if (queue.length) handle = requestIdleCallback(work)
  }
  handle = requestIdleCallback(work)
  return () => cancelIdleCallback(handle)
}

/** An assistant's Markdown: headings, lists, zebra tables, quotes, task lists, links, code and citations. */
export const Markdown = React.memo(function Markdown({ content, streaming, sources, chatId, className }: { content: string; streaming?: boolean; sources?: Source[]; chatId?: string; className?: string }) {
  const cited = !!sources?.length
  const rehype = React.useMemo(() => [...(cited ? [rehypeCitations] : []), [rehypeStreamTail, { active: true }]] as never, [cited])
  return (
    <MarkdownContext.Provider value={{ sources, streaming, chatId }}>
      <div className={cn("prose-wisp", className)}>
        <PlainTextFallback text={content}>
          {streaming ? (
            <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={rehype} components={components}>
              {content}
            </ReactMarkdown>
          ) : (
            <SettledMarkdown content={content} cited={cited} />
          )}
        </PlainTextFallback>
      </div>
    </MarkdownContext.Provider>
  )
})
