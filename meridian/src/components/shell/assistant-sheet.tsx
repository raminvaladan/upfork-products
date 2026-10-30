"use client"

import { ArrowRight, ArrowUp, Sparkles } from "lucide-react"
import Link from "@/components/kit/intent-link"
import * as React from "react"

import { Money } from "@/components/kit/money"
import { useShell } from "@/components/shell/shell-provider"
import { Button } from "@/components/ui/button"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { useMediaQuery } from "@/hooks/use-mobile"
import { useModKey } from "@/hooks/use-platform"
import { useWorkspace, useWorkspaceHref } from "@/hooks/use-workspace"
import {
  assistantFallback,
  buildAssistantAnswers,
  type AssistantAnswer,
  type AssistantBlock,
  type AssistantCell,
  type AssistantSpan,
} from "@/lib/data/assistant"
import { useDataVersion } from "@/lib/data/store"
import { siteConfig } from "@/lib/site-config"
import { cn } from "@/lib/utils"

const CHAR_MS = 15
const THINK_MS = 450

type Turn = { id: number; question: string; blocks: AssistantBlock[] }

function answerFor(answers: AssistantAnswer[], question: string): AssistantBlock[] {
  const normalized = question.trim().toLowerCase().replace(/[?.!]+$/, "")
  const match = answers.find((answer) => answer.prompt.toLowerCase().replace(/[?.!]+$/, "") === normalized)
  return match?.blocks ?? assistantFallback
}

/**
 * The selected entity's prepared answers, computed from its book (amounts in its own currency, which <Money> takes
 * from the shell's CurrencyProvider), recomputed when the data changes.
 */
function useAssistantAnswers() {
  const { entityId } = useWorkspace()
  const version = useDataVersion()
  return React.useMemo(() => {
    void version
    return buildAssistantAnswers(entityId).answers
  }, [entityId, version])
}

/** How many typewriter steps a block takes: one per character, one per amount, one for a table or link row. */
function stepsOf(block: AssistantBlock) {
  if (block.type !== "paragraph") return 1
  return block.spans.reduce((total, span) => total + spanSteps(span), 0)
}

const spanSteps = (span: AssistantSpan) => ("text" in span ? span.text.length : 1)

/** The steps left when each part starts: parts at or below zero are not shown yet. */
function stepsLeftAt<T>(parts: T[], size: (part: T) => number, steps: number) {
  const left: number[] = []
  let remaining = steps
  for (const part of parts) {
    left.push(remaining)
    remaining -= size(part)
  }
  return left
}

function Spans({ spans, budget }: { spans: AssistantSpan[]; budget: number }) {
  const left = stepsLeftAt(spans, spanSteps, budget)
  return (
    <>
      {spans.map((span, index) => {
        if (left[index] <= 0) return null
        const strong = span.strong ? "font-semibold text-foreground" : undefined
        if ("money" in span) {
          return <Money key={index} value={span.money} className={strong} />
        }
        const text = span.text.slice(0, left[index])
        return strong ? (
          <strong key={index} className={strong}>
            {text}
          </strong>
        ) : (
          <React.Fragment key={index}>{text}</React.Fragment>
        )
      })}
    </>
  )
}

function Cell({ cell }: { cell: AssistantCell }) {
  if (typeof cell === "string") return <>{cell}</>
  if ("money" in cell) return <Money value={cell.money} />
  return (
    <span className="flex flex-col">
      {cell.text}
      <span className="font-mono text-caption font-normal text-muted-foreground">{cell.sub}</span>
    </span>
  )
}

function Answer({ blocks, steps, onNavigate }: { blocks: AssistantBlock[]; steps: number; onNavigate: () => void }) {
  const href = useWorkspaceHref()
  const left = stepsLeftAt(blocks, stepsOf, steps)
  return (
    <div className="flex flex-col gap-3 text-body text-foreground">
      {blocks.map((block, index) => {
        const budget = left[index]
        if (budget <= 0) return null
        if (block.type === "paragraph") {
          return (
            <p key={index} className="text-pretty">
              <Spans spans={block.spans} budget={budget} />
            </p>
          )
        }
        if (block.type === "table") {
          return (
            <div key={index} className="animate-in overflow-hidden rounded-lg border bg-card fade-in-0">
              <table className="w-full text-small">
                <caption className="sr-only">{block.caption}</caption>
                <thead className="bg-muted/60 text-caption text-muted-foreground">
                  <tr>
                    {block.columns.map((column, col) => (
                      <th
                        key={column}
                        scope="col"
                        className={cn("px-3 py-2 font-medium", block.numeric.includes(col) ? "text-right" : "text-left")}
                      >
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, rowIndex) => (
                    <tr key={rowIndex} className="border-t">
                      {row.map((cell, col) => (
                        <td
                          key={col}
                          className={cn(
                            "px-3 py-2 align-top",
                            block.numeric.includes(col) ? "text-right whitespace-nowrap tabular-nums" : "text-left",
                            col === row.length - 1 && "whitespace-nowrap",
                            col === 0 && "font-medium",
                          )}
                        >
                          <Cell cell={cell} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
        return (
          <div key={index} className="flex animate-in flex-wrap gap-2 fade-in-0">
            {block.links.map((link) => (
              <Button key={link.href} variant="outline" size="sm" asChild className="bg-card dark:bg-card dark:hover:bg-accent">
                <Link href={href(link.href)} onClick={onNavigate}>
                  {link.label}
                  <ArrowRight strokeWidth={1.75} aria-hidden />
                </Link>
              </Button>
            ))}
          </div>
        )
      })}
    </div>
  )
}

function Conversation({ initialPrompt, onNavigate }: { initialPrompt: string | null; onNavigate: () => void }) {
  const answers = useAssistantAnswers()
  const [turns, setTurns] = React.useState<Turn[]>(() =>
    initialPrompt ? [{ id: 1, question: initialPrompt, blocks: answerFor(answers, initialPrompt) }] : [],
  )
  const [phase, setPhase] = React.useState<"thinking" | "streaming" | "done">(initialPrompt ? "thinking" : "done")
  const [steps, setSteps] = React.useState(0)
  const [draft, setDraft] = React.useState("")
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)")
  const endRef = React.useRef<HTMLDivElement>(null)
  const mod = useModKey()

  const current = turns.at(-1)
  const total = current ? current.blocks.reduce((sum, block) => sum + stepsOf(block), 0) : 0

  // Thinking, then the typewriter (15ms a character); with reduced motion the answer appears whole.
  React.useEffect(() => {
    if (phase === "thinking") {
      const timer = window.setTimeout(() => setPhase("streaming"), reducedMotion ? 0 : THINK_MS)
      return () => window.clearTimeout(timer)
    }
    if (phase !== "streaming") return
    if (reducedMotion) {
      const timer = window.setTimeout(() => {
        setSteps(total)
        setPhase("done")
      }, 0)
      return () => window.clearTimeout(timer)
    }
    let count = 0
    const timer = window.setInterval(() => {
      count += 1
      setSteps(count)
      if (count >= total) {
        window.clearInterval(timer)
        setPhase("done")
      }
    }, CHAR_MS)
    return () => window.clearInterval(timer)
  }, [phase, total, reducedMotion])

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: reducedMotion ? "auto" : "smooth" })
  }, [steps, turns.length, reducedMotion])

  function ask(question: string) {
    const text = question.trim()
    if (!text || phase !== "done") return
    setTurns((previous) => [...previous, { id: previous.length + 1, question: text, blocks: answerFor(answers, text) }])
    setSteps(0)
    setPhase("thinking")
    setDraft("")
  }

  return (
    <>
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5" aria-live="polite" aria-busy={phase !== "done"}>
        {turns.length === 0 && (
          <div className="flex flex-col gap-3">
            <p className="text-body text-muted-foreground">
              Ask about cash, spending, loans or invoices. Answers come from this workspace&apos;s data.
            </p>
          </div>
        )}
        {turns.map((turn, index) => {
          const isCurrent = index === turns.length - 1
          return (
            <div key={turn.id} className="flex flex-col gap-3">
              <p className="ml-auto max-w-[85%] rounded-xl rounded-br-sm bg-muted px-3 py-2 text-body">{turn.question}</p>
              <div className="flex gap-2.5">
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-foreground">
                  <Sparkles aria-hidden strokeWidth={1.75} className="size-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  {isCurrent && phase === "thinking" ? (
                    <p className="text-body text-muted-foreground">
                      <span className="animate-pulse">Looking at your workspace…</span>
                    </p>
                  ) : (
                    <Answer blocks={turn.blocks} steps={isCurrent && phase !== "done" ? steps : Infinity} onNavigate={onNavigate} />
                  )}
                </div>
              </div>
            </div>
          )
        })}
        <div ref={endRef} />
      </div>

      <div className="flex flex-col gap-3 border-t px-5 pt-4 pb-5">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Suggested questions">
          {answers
            .filter((answer) => answer.suggested)
            .map((answer) => (
            <button
              key={answer.id}
              type="button"
              disabled={phase !== "done"}
              onClick={() => ask(answer.prompt)}
              className="rounded-full border bg-card px-3 py-1 text-caption text-foreground transition-colors duration-(--dur-fast) hover:bg-accent disabled:opacity-50"
            >
              {answer.prompt}
            </button>
          ))}
        </div>
        <form
          className="relative"
          onSubmit={(event) => {
            event.preventDefault()
            ask(draft)
          }}
        >
          <Textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault()
                ask(draft)
              }
            }}
            rows={2}
            placeholder="Ask a question about your finances"
            aria-label="Your question"
            className="min-h-16 resize-none bg-card pr-12 text-body"
          />
          <Button
            type="submit"
            size="icon-sm"
            aria-label="Send"
            disabled={!draft.trim() || phase !== "done"}
            className="absolute right-2 bottom-2"
          >
            <ArrowUp strokeWidth={2} />
          </Button>
        </form>
        <div className="flex items-center justify-between gap-3 text-caption text-muted-foreground">
          <span>Insights are generated from your workspace data.</span>
          <KbdGroup aria-label={`${mod} Enter to send`}>
            <Kbd>{mod}</Kbd>
            <Kbd>↵</Kbd>
          </KbdGroup>
        </div>
      </div>
    </>
  )
}

/** "Ask Meridian" (§10.6, named after `siteConfig.name`): a right sheet with suggested questions and mocked, streamed answers. */
export function AssistantSheet() {
  const { isOpen, setOpen, close, assistantPrompt } = useShell()

  return (
    <Sheet open={isOpen("assistant")} onOpenChange={(open) => setOpen("assistant", open)}>
      <SheetContent side="right" className="w-full gap-0 bg-popover p-0 sm:max-w-105" data-testid="assistant-sheet">
        <SheetHeader className="flex-row items-center gap-3 border-b px-5 py-4 pr-12">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-foreground">
            <Sparkles aria-hidden strokeWidth={1.75} className="size-4" />
          </span>
          <div className="flex flex-col gap-0.5">
            <SheetTitle className="flex items-center gap-2 text-h2">
              Ask {siteConfig.name}
              <span className="inline-flex h-5 items-center rounded-full bg-primary-soft px-2 text-caption text-primary-soft-foreground">
                Beta
              </span>
            </SheetTitle>
            <SheetDescription className="text-small">Your finance co-pilot for this workspace.</SheetDescription>
          </div>
        </SheetHeader>
        <Conversation key={assistantPrompt ?? "chat"} initialPrompt={assistantPrompt} onNavigate={close} />
      </SheetContent>
    </Sheet>
  )
}
