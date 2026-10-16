"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
import { ArrowRightIcon, CheckIcon, CopyIcon, FileCode2Icon, FolderIcon, GitBranchIcon, Loader2Icon, TerminalIcon } from "lucide-react"
import { toast } from "sonner"
import { LogoMark } from "@/components/brand/logo"
import { PageFrame } from "@/components/shell/page-frame"
import { BRAND } from "@/config/brand"
import { cn } from "@/lib/utils"

const cli = BRAND.name.toLowerCase()
const INSTALL = `npm install -g @${cli}/cli && ${cli} login`

/** A terminal that types a short session in a loop (a static transcript under reduced motion). */
function TerminalDemo() {
  const t = useTranslations("codePage")
  const script = React.useMemo(
    () => [
      { kind: "in" as const, text: t("demoLine1") },
      { kind: "out" as const, text: t("demoOut1") },
      { kind: "out" as const, text: t("demoOut2") },
      { kind: "in" as const, text: t("demoLine2") },
      { kind: "ok" as const, text: t("demoOut3") },
    ],
    [t]
  )
  const [step, setStep] = React.useState(0)
  const [chars, setChars] = React.useState(0)
  const reduce = React.useSyncExternalStore(
    () => () => {},
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false
  )
  React.useEffect(() => {
    if (reduce) return
    const line = script[step]
    if (!line) {
      const id = setTimeout(() => {
        setStep(0)
        setChars(0)
      }, 3200)
      return () => clearTimeout(id)
    }
    if (line.kind !== "in") {
      const id = setTimeout(() => {
        setStep((s) => s + 1)
        setChars(0)
      }, 700)
      return () => clearTimeout(id)
    }
    if (chars < line.text.length) {
      const id = setTimeout(() => setChars((c) => c + 1), 26 + Math.random() * 40)
      return () => clearTimeout(id)
    }
    const id = setTimeout(() => {
      setStep((s) => s + 1)
      setChars(0)
    }, 500)
    return () => clearTimeout(id)
  }, [step, chars, script, reduce])

  const shown = reduce ? script : script.slice(0, step + 1)
  return (
    <div dir="ltr" className="overflow-hidden rounded-2xl border bg-code text-start shadow-glow-iris" role="img" aria-label={script.map((l) => l.text).join(". ")}>
      <div className="flex h-10 items-center gap-2 border-b bg-muted/40 px-4">
        <span className="size-3 rounded-full bg-destructive/60" />
        <span className="size-3 rounded-full bg-warning-fill/70" />
        <span className="size-3 rounded-full bg-success-fill/70" />
        <span className="ms-3 font-mono text-xs text-muted-foreground">~/acme/web-app — {BRAND.name.toLowerCase()}</span>
      </div>
      <div aria-hidden className="min-h-56 space-y-2 p-5 font-mono text-[13px] leading-6">
        {shown.map((l, i) => {
          const typing = !reduce && i === step && l.kind === "in"
          const text = typing ? l.text.slice(0, chars) : l.text
          return (
            <p key={i} className={cn(l.kind === "in" ? "text-foreground" : l.kind === "ok" ? "text-success" : "text-muted-foreground")}>
              {l.kind === "in" && <span className="me-2 text-primary">❯</span>}
              {l.kind === "ok" && <CheckIcon className="me-2 inline size-3.5" />}
              {text}
              {typing && <span className="aurora-caret" />}
            </p>
          )
        })}
      </div>
    </div>
  )
}

function InstallSnippet() {
  const t = useTranslations("codePage")
  const [copied, setCopied] = React.useState(false)
  return (
    <div dir="ltr" className="flex items-center gap-2 rounded-xl border bg-code p-1.5 ps-3 font-mono text-xs">
      <span className="text-primary">$</span>
      <span className="min-w-0 flex-1 truncate">{INSTALL}</span>
      <button
        type="button"
        aria-label={t("install")}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(INSTALL)
          } catch {}
          setCopied(true)
          toast.success(t("copied"))
          setTimeout(() => setCopied(false), 1500)
        }}
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        {copied ? <CheckIcon className="size-4 text-success" /> : <CopyIcon className="size-4" />}
      </button>
    </div>
  )
}

/** An IDE with Wisp's side panel, drawn in code. */
function IdeMock() {
  const t = useTranslations("codePage")
  return (
    <div dir="ltr" aria-hidden className="grid h-40 grid-cols-[2.25rem_1fr_9.5rem] overflow-hidden rounded-xl border bg-code text-[10px]">
      <div className="flex flex-col items-center gap-2 border-e bg-muted/40 py-2 text-muted-foreground">
        <FolderIcon className="size-3.5" />
        <FileCode2Icon className="size-3.5" />
        <GitBranchIcon className="size-3.5" />
        <LogoMark className="mt-auto size-4" />
      </div>
      <div className="space-y-1.5 p-2.5 font-mono leading-4">
        <p>
          <span className="text-(--code-keyword)">export function</span> <span className="text-(--code-function)">useSearch</span>(q) {"{"}
        </p>
        <p className="ps-3">
          <span className="text-(--code-keyword)">const</span> v = <span className="text-(--code-function)">useDebounce</span>(q, <span className="text-(--code-number)">300</span>)
        </p>
        <p className="rounded bg-accent/70 ps-3">
          <span className="text-(--code-keyword)">return</span> <span className="text-(--code-function)">useQuery</span>(v)
        </p>
        <p>{"}"}</p>
      </div>
      <div className="flex flex-col gap-1.5 border-s bg-card p-2">
        <p className="flex items-center gap-1 font-semibold">
          <LogoMark className="size-3" />
          {t("panelTitle")}
        </p>
        <p className="ms-auto rounded-md bg-accent px-1.5 py-1 text-accent-foreground">{t("panelAsk")}</p>
        <p className="rounded-md border px-1.5 py-1 leading-snug text-muted-foreground">{t("panelAnswer")}</p>
      </div>
    </div>
  )
}

function RepoMock() {
  const t = useTranslations("codePage")
  return (
    <div aria-hidden className="grid min-w-0 gap-2 overflow-hidden rounded-xl border bg-code p-3">
      <div dir="ltr" className="flex min-w-0 items-center gap-2">
        <span className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-lg border bg-background px-2.5 font-mono text-[11px] text-muted-foreground">
          <GitBranchIcon className="size-3.5 shrink-0" />
          <span className="truncate">{t("repoPlaceholder")}</span>
        </span>
        <span className="inline-flex h-8 shrink-0 items-center rounded-lg bg-primary px-3 text-[11px] font-semibold text-primary-foreground">{t("import")}</span>
      </div>
      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
        <Loader2Icon className="size-3.5 animate-spin text-primary motion-reduce:animate-none" />
        {t("indexing")}
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full w-2/3 rounded-full bg-primary" />
      </div>
    </div>
  )
}

export function CodePage() {
  const t = useTranslations("codePage")
  const cards = [
    { title: t("terminal"), body: t("terminalBody"), cta: t("tryTerminal"), icon: TerminalIcon, art: <InstallSnippet /> },
    { title: t("extensions"), body: t("extensionsBody"), cta: t("tryVscode"), icon: FileCode2Icon, art: <IdeMock /> },
    { title: t("github"), body: t("githubBody"), cta: t("tryGithub"), icon: GitBranchIcon, art: <RepoMock /> },
  ]
  return (
    <PageFrame>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[460px] bg-aurora-soft opacity-60 dark:opacity-90" />
      <div className="relative mx-auto w-full max-w-6xl px-4 pt-8 pb-20 sm:px-6">
        <section className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
          <div className="text-center lg:text-start">
            <p className="text-sm font-medium text-primary">{t("eyebrow")}</p>
            <h1 className="mt-2 font-display text-[44px] leading-[1.05] tracking-tight sm:text-[56px]">{t("title")}</h1>
            <p className="mx-auto mt-4 max-w-lg text-base text-muted-foreground lg:mx-0">{t("subline")}</p>
            <a
              href={BRAND.helpUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {t("learnMore")}
              <ArrowRightIcon className="size-4 rtl:-scale-x-100" />
            </a>
          </div>
          <TerminalDemo />
        </section>

        <ul className="mt-16 grid gap-4 md:grid-cols-3">
          {cards.map((c) => (
            <li key={c.title} className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-surface">
              <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <c.icon className="size-[18px]" />
              </span>
              <div>
                <h2 className="text-base font-semibold">{c.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{c.body}</p>
              </div>
              <div className="mt-auto">{c.art}</div>
              <button type="button" onClick={() => toast(c.cta)} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border text-sm font-medium outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring">
                {c.cta}
                <ArrowRightIcon className="size-3.5 rtl:-scale-x-100" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </PageFrame>
  )
}
