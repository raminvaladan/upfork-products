"use client"

import * as React from "react"
import { useLocale, useTranslations } from "next-intl"
import { CheckIcon, CopyIcon, DownloadIcon, HistoryIcon, XIcon } from "lucide-react"
import { toast } from "sonner"
import { HeaderButton } from "@/components/shell/header-button"
import { useNow } from "@/components/shell/sidebar"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { clock, newId, useWorkspace, ws } from "@/lib/chat/store"
import type { CanvasDoc } from "@/lib/chat/types"
import { relativeTime } from "@/lib/chat/groups"
import { cn } from "@/lib/utils"
import { downloadText } from "./code-block"

const PREVIEWABLE = new Set(["html", "tsx", "jsx", "css"])

/** HTML for the sandboxed preview frame. React code runs through Sucrase and esm.sh, with Tailwind for styling. */
async function previewHtml(code: string, language: string) {
  const shell = (body: string, head = "") =>
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script src="https://cdn.tailwindcss.com"></script>${head}<style>body{font-family:ui-sans-serif,system-ui,sans-serif;margin:0;padding:24px}</style></head><body>${body}</body></html>`
  if (language === "html") return /<html[\s>]/i.test(code) ? code : shell(code)
  if (language === "css") return shell(`<div class="card"><h1>Heading</h1><p>Some text to preview your styles.</p><button>Button</button><div class="gallery"><div class="card">One</div><div class="card">Two</div><div class="card">Three</div></div></div>`, `<style>${code}</style>`)
  const { transform } = await import("sucrase")
  let js = transform(code, { transforms: ["jsx", "typescript"], jsxRuntime: "automatic", production: true }).code
  const named = /export\s+function\s+([A-Z]\w*)/.exec(js)?.[1]
  js = js.replace(/export\s+default\s+function\s+([A-Z]\w*)?/, (_, n) => `const __Default = function ${n ?? "App"}`).replace(/export\s+default\s+/, "const __Default = ").replace(/^export\s+/gm, "")
  const entry = /const __Default/.test(js) ? "__Default" : (named ?? "null")
  const importMap = {
    imports: {
      react: "https://esm.sh/react@19.2.0",
      "react/jsx-runtime": "https://esm.sh/react@19.2.0/jsx-runtime",
      "react-dom/client": "https://esm.sh/react-dom@19.2.0/client",
    },
  }
  return shell(
    `<div id="root"></div><script type="module">${js.replace(/<\/script/gi, "<\\/script")}
import { createRoot as __createRoot } from "react-dom/client";
import { createElement as __h } from "react";
const __C = ${entry};
__createRoot(document.getElementById("root")).render(__C ? __h(__C, { postId: "demo", initialCount: 12 }) : "Nothing to render");
</script>`,
    `<script type="importmap">${JSON.stringify(importMap)}</script>`
  )
}

function Preview({ code, language }: { code: string; language: string }) {
  const t = useTranslations("chat")
  const [html, setHtml] = React.useState<string | null>(null)
  React.useEffect(() => {
    let alive = true
    previewHtml(code, language)
      .then((h) => alive && setHtml(h))
      .catch((e) => alive && setHtml(`<pre style="color:#c00;white-space:pre-wrap">${String(e).replace(/</g, "&lt;")}</pre>`))
    return () => {
      alive = false
    }
  }, [code, language])
  if (!PREVIEWABLE.has(language)) return <p className="p-8 text-center text-sm text-muted-foreground">{t("noPreview", { language })}</p>
  // Sandboxed: scripts run, but with no access to this page, its storage or its cookies.
  return html ? <iframe title={t("preview")} sandbox="allow-scripts" srcDoc={html} className="size-full rounded-lg border bg-white" /> : null
}

function CanvasBody({ doc, onClose }: { doc: CanvasDoc; onClose: () => void }) {
  const t = useTranslations("chat")
  const locale = useLocale()
  const now = useNow()
  const [tab, setTab] = React.useState<"preview" | "code">(PREVIEWABLE.has(doc.language) ? "preview" : "code")
  const [versionId, setVersionId] = React.useState(doc.versions[doc.versions.length - 1].id)
  const version = doc.versions.find((v) => v.id === versionId) ?? doc.versions[doc.versions.length - 1]
  const [draft, setDraft] = React.useState(version.code)
  const [copied, setCopied] = React.useState(false)
  const [seen, setSeen] = React.useState(version.id)
  if (seen !== version.id) {
    setSeen(version.id)
    setDraft(version.code)
  }
  const dirty = draft !== version.code
  const save = () => {
    const v = { id: newId("v"), code: draft, at: clock(), note: "" }
    ws.set((s) => ({ canvas: { ...s.canvas, [doc.id]: { ...doc, versions: [...doc.versions, v] } } }))
    setVersionId(v.id)
    toast.success(t("savedVersion", { n: doc.versions.length + 1 }))
  }
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-14 shrink-0 items-center gap-2 border-b px-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-sm font-medium">{doc.title}</p>
          <p className="text-xs text-muted-foreground">
            {t("canvas")} · {t("version", { n: doc.versions.indexOf(version) + 1 })}
          </p>
        </div>
        <div role="tablist" aria-label={t("canvas")} className="flex rounded-lg bg-muted p-0.5">
          {(["preview", "code"] as const).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("h-7 rounded-md px-3 text-xs font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring", tab === k && "bg-card text-foreground shadow-surface")}>
              {k === "preview" ? t("preview") : t("codeTab")}
            </button>
          ))}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <HeaderButton label={t("versions")}>
              <HistoryIcon />
            </HeaderButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="text-xs text-muted-foreground">{t("versions")}</DropdownMenuLabel>
            {[...doc.versions].reverse().map((v) => (
              <DropdownMenuItem key={v.id} onSelect={() => setVersionId(v.id)}>
                <span className="flex-1">{t("version", { n: doc.versions.indexOf(v) + 1 })}</span>
                <span className="text-xs text-muted-foreground">{relativeTime(v.at, now, locale)}</span>
                {v.id === version.id && <CheckIcon className="text-primary" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <HeaderButton
          label={copied ? t("copiedText") : t("copyCode")}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(draft)
            } catch {}
            setCopied(true)
            setTimeout(() => setCopied(false), 1500)
          }}
        >
          {copied ? <CheckIcon className="text-success" /> : <CopyIcon />}
        </HeaderButton>
        <HeaderButton label={t("download2")} onClick={() => downloadText(doc.title, draft)}>
          <DownloadIcon />
        </HeaderButton>
        <HeaderButton label={t("closeCanvas")} onClick={onClose}>
          <XIcon />
        </HeaderButton>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-3">
        {tab === "preview" ? (
          <Preview code={draft} language={doc.language} />
        ) : (
          <div className="grid h-full grid-rows-[auto_1fr] gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">{dirty ? t("edited") : t("version", { n: doc.versions.indexOf(version) + 1 })}</span>
              <button type="button" disabled={!dirty} onClick={save} className="h-8 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40">
                {t("saveVersion")}
              </button>
            </div>
            <div className="relative min-h-0 overflow-hidden rounded-xl border bg-code">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                spellCheck={false}
                dir="ltr"
                aria-label={doc.title}
                className="absolute inset-0 resize-none bg-transparent p-4 font-mono text-[13px] leading-6 text-foreground outline-none"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/** Canvas: beside the chat on wide screens (drag the edge to resize), full screen on smaller ones. */
export function CanvasPanel() {
  const t = useTranslations("chat")
  const id = useWorkspace((s) => s.canvasId)
  const doc = useWorkspace((s) => (s.canvasId ? s.canvas[s.canvasId] : undefined))
  const [width, setWidth] = React.useState(520)
  const close = () => ws.set({ canvasId: null })
  React.useEffect(() => {
    if (!id) return
    const on = (e: KeyboardEvent) => e.key === "Escape" && !e.defaultPrevented && document.activeElement?.tagName !== "TEXTAREA" && close()
    window.addEventListener("keydown", on)
    return () => window.removeEventListener("keydown", on)
  }, [id])
  if (!doc) return null
  return (
    <aside aria-label={t("canvas")} className="fixed inset-0 z-40 flex bg-card lg:static lg:z-auto lg:shrink-0 lg:border-s">
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={t("resize")}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") setWidth((w) => Math.min(window.innerWidth * 0.7, w + 24))
          if (e.key === "ArrowRight") setWidth((w) => Math.max(360, w - 24))
        }}
        onPointerDown={(e) => {
          const startX = e.clientX
          const start = width
          const rtl = document.dir === "rtl"
          const move = (ev: PointerEvent) => setWidth(Math.min(window.innerWidth * 0.7, Math.max(360, start + (rtl ? ev.clientX - startX : startX - ev.clientX))))
          const up = () => {
            window.removeEventListener("pointermove", move)
            window.removeEventListener("pointerup", up)
          }
          window.addEventListener("pointermove", move)
          window.addEventListener("pointerup", up)
        }}
        className="hidden w-1.5 shrink-0 cursor-col-resize bg-transparent outline-none hover:bg-ring/40 focus-visible:bg-ring/60 lg:block"
      />
      <div className="min-w-0 flex-1 lg:w-(--canvas-w)" style={{ "--canvas-w": `${width}px` } as React.CSSProperties}>
        <CanvasBody key={doc.id} doc={doc} onClose={close} />
      </div>
    </aside>
  )
}
