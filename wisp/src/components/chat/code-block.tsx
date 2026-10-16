"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
import { CheckIcon, CopyIcon, DownloadIcon, PanelRightOpenIcon, WrapTextIcon } from "lucide-react"
import { toast } from "sonner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { clock, newId, ws } from "@/lib/chat/store"
import { cachedHighlight, highlight, normalizeLang } from "@/lib/highlight"
import { cn } from "@/lib/utils"

const COLLAPSE_AT = 24
const EXT: Record<string, string> = { ts: "ts", tsx: "tsx", js: "js", jsx: "jsx", json: "json", bash: "sh", css: "css", html: "html", python: "py", diff: "diff", sql: "sql", md: "md" }

export function downloadText(name: string, text: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }))
  const a = document.createElement("a")
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Opens (or re-opens) a Canvas document for this code. */
export function openInCanvas(o: { chatId: string; title: string; language: string; code: string }) {
  const existing = Object.values(ws.get().canvas).find((d) => d.chatId === o.chatId && d.title === o.title && d.versions[0]?.code === o.code)
  if (existing) return ws.set({ canvasId: existing.id })
  const id = newId("cv")
  ws.set((s) => ({ canvas: { ...s.canvas, [id]: { id, chatId: o.chatId, title: o.title, language: o.language, versions: [{ id: newId("v"), code: o.code, at: clock(), note: "" }] } }, canvasId: id }))
}

function Tool({ label, onClick, children, pressed }: { label: string; onClick: () => void; children: React.ReactNode; pressed?: boolean }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          aria-pressed={pressed}
          onClick={onClick}
          className={cn(
            "inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-9 [&_svg]:size-3.5",
            pressed && "bg-accent text-accent-foreground"
          )}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

/**
 * A fenced block: language and filename, Copy (ticks to a check), Wrap, Download, Open in Canvas, line numbers,
 * "Show 24 more lines" for long blocks, diff colours. Highlighting waits while the answer is still streaming.
 */
export function CodeBlock({ code, lang, filename, streaming, chatId }: { code: string; lang: string; filename?: string; streaming?: boolean; chatId?: string }) {
  const t = useTranslations("chat")
  const language = normalizeLang(lang || "text")
  const [html, setHtml] = React.useState<{ for: string; html: string } | null>(null)
  const [copied, setCopied] = React.useState(false)
  const [wrap, setWrap] = React.useState(false)
  const [open, setOpen] = React.useState(false)
  const lines = code.replace(/\n$/, "").split("\n")
  const long = lines.length > COLLAPSE_AT + 4
  const shown = long && !open ? lines.slice(0, COLLAPSE_AT).join("\n") : code.replace(/\n$/, "")

  const cached = streaming ? null : cachedHighlight(shown, language)

  React.useEffect(() => {
    if (streaming || cachedHighlight(shown, language)) return
    let alive = true
    highlight(shown, language).then((h) => alive && h && setHtml({ for: shown, html: h }))
    return () => {
      alive = false
    }
  }, [shown, language, streaming])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      toast.success(t("codeCopied"))
      setTimeout(() => setCopied(false), 1600)
    } catch {}
  }
  const name = filename || `snippet.${EXT[language] ?? "txt"}`
  const current = html?.for === shown ? html.html : cached

  return (
    <div data-code-block className="group/code my-4 overflow-hidden rounded-xl border bg-code text-[13px] shadow-surface" dir="ltr">
      <div className="flex h-10 items-center gap-1 border-b bg-muted/40 ps-3 pe-1.5">
        <span className="font-mono text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{language === "text" ? t("code") : language}</span>
        {filename && <span className="ms-1.5 min-w-0 truncate font-mono text-xs text-foreground/80">{filename}</span>}
        <span className="ms-auto flex items-center">
          <Tool label={t("wrap")} pressed={wrap} onClick={() => setWrap(!wrap)}>
            <WrapTextIcon />
          </Tool>
          <Tool label={t("download2")} onClick={() => downloadText(name, code)}>
            <DownloadIcon />
          </Tool>
          {chatId && (
            <Tool label={t("openCanvas")} onClick={() => openInCanvas({ chatId, title: name, language, code })}>
              <PanelRightOpenIcon />
              <span className="hidden sm:inline">{t("openCanvas")}</span>
            </Tool>
          )}
          <Tool label={copied ? t("codeCopied") : t("copyCode")} onClick={copy}>
            {copied ? <CheckIcon className="text-success" /> : <CopyIcon />}
            <span className="hidden sm:inline">{copied ? t("copiedText") : t("copyText")}</span>
          </Tool>
        </span>
      </div>
      <div
        data-numbers
        className={cn(
          "code-body overflow-x-auto py-3 font-mono leading-6 [&_pre]:!bg-transparent [&_pre]:outline-none",
          wrap ? "[&_.line]:whitespace-pre-wrap [&_.line]:break-all [&_pre]:whitespace-pre-wrap" : "[&_pre]:w-max [&_pre]:min-w-full"
        )}
      >
        {current ? (
          // Shiki escapes the code; the markup is its own spans.
          <div dangerouslySetInnerHTML={{ __html: current }} />
        ) : (
          // Same shape as Shiki's output (the newline between the line boxes, not inside them), so swapping in the
          // highlighted HTML doesn't move anything.
          <pre className="shiki">
            <code>
              {shown.split("\n").map((l, i) => (
                <React.Fragment key={i}>
                  {i > 0 && "\n"}
                  <span className="line">{l}</span>
                </React.Fragment>
              ))}
            </code>
          </pre>
        )}
      </div>
      {long && (
        <button type="button" onClick={() => setOpen(!open)} className="flex h-9 w-full items-center justify-center border-t bg-muted/30 text-xs font-medium text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
          {open ? t("collapse") : t("showLines", { n: lines.length - COLLAPSE_AT })}
        </button>
      )}
    </div>
  )
}
