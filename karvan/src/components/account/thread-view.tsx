"use client"

import { FileText, LoaderCircle, Paperclip, Send, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { useNow } from "@/lib/clock-react"
import { formatInstant, formatNumber, formatTimeAgo } from "@/lib/format"
import { separator, type Locale } from "@/lib/i18n/locales"
import type { Thread } from "@/lib/schemas/content"
import { cn } from "@/lib/utils"

/** A file may be this big, and a message may carry this many. They stay in the browser: nothing is uploaded (DECISIONS P6a.11). */
export const ATTACHMENT_LIMIT_BYTES = 5 * 1024 * 1024
export const ATTACHMENT_COUNT = 3
const TYPING_MS = 2600

type Attachment = { id: string; name: string; size: number; type: string; url: string }
export type ThreadPerson = { name: string; title: string; seed: string } | null

const mb = (bytes: number) => Math.round((bytes / 1024 / 1024) * 10) / 10

/**
 * A conversation with the operator: P6a's trip Messages tab and P6b's thread page are this one component over the same `threads` rows,
 * the ones P7d's support inbox reads. Attached files are read in the browser and shown with the message on this page; they're never
 * sent anywhere, and the composer says so. The "typing" line is the coordinator's acknowledgement while the message is delivered, then
 * it says when a reply usually comes (P2a.11's one working day), and never invents a reply. `quickReplies` fill the box, they don't send.
 */
export function ThreadView({ thread, person, locale, send, title, quickReplies, footer, inputId = "trip-message" }: { thread: Thread | null; person: ThreadPerson; locale: Locale; send: (body: string) => Promise<Thread>; title: ReactNode; quickReplies?: readonly string[]; footer?: ReactNode; inputId?: string }) {
  const t = useTranslations("account.trip.messages")
  const now = useNow()
  const [text, setText] = useState("")
  const [files, setFiles] = useState<Attachment[]>([])
  const [sentFiles, setSentFiles] = useState<Record<string, Attachment[]>>({})
  const [refused, setRefused] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [typing, setTyping] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLTextAreaElement>(null)
  const end = useRef<HTMLDivElement>(null)
  const messages = thread?.messages ?? []

  useEffect(() => {
    if (!typing) return
    const timer = window.setTimeout(() => setTyping(false), TYPING_MS)
    return () => window.clearTimeout(timer)
  }, [typing])

  const pick = (list: FileList | null) => {
    if (!list) return
    setRefused(null)
    const next = [...files]
    for (const file of Array.from(list)) {
      if (file.size > ATTACHMENT_LIMIT_BYTES) {
        setRefused(t("tooBig", { name: file.name, size: formatNumber(locale, mb(file.size)), limit: formatNumber(locale, mb(ATTACHMENT_LIMIT_BYTES)) }))
        continue
      }
      if (next.length >= ATTACHMENT_COUNT) {
        setRefused(t("tooMany", { count: ATTACHMENT_COUNT }))
        break
      }
      next.push({ id: `${file.name}-${file.size}-${next.length}`, name: file.name, size: file.size, type: file.type, url: URL.createObjectURL(file) })
    }
    setFiles(next)
    if (picker.current) picker.current.value = ""
  }

  const submit = async () => {
    const body = text.trim()
    if (!body && files.length === 0) return
    setSending(true)
    try {
      const result = await send(body || t("filesOnly", { count: files.length }))
      const last = result.messages.at(-1)
      if (last && files.length) setSentFiles((current) => ({ ...current, [last.id]: files }))
      setText("")
      setFiles([])
      setTyping(true)
      requestAnimationFrame(() => end.current?.scrollIntoView({ block: "nearest" }))
    } catch {
      toast.error(t("failed"))
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="account-card account-thread" aria-labelledby="thread-title">
      <h3 id="thread-title" className="type-h4">
        {title}
      </h3>
      {/* A list that scrolls takes focus, so a keyboard can scroll it when no message holds a link or a file (LESSONS P6b.13). */}
      <ol className="account-bubbles" tabIndex={0} aria-label={t("listLabel")} aria-live="polite">
        {messages.length === 0 ? <li className="text-[0.875rem] text-muted-foreground">{t("empty", { name: person?.name ?? "" })}</li> : null}
        {messages.map((message) => (
          <li key={message.id} className={cn("account-bubble", message.from === "customer" ? "account-bubble-mine" : "account-bubble-theirs")} data-message={message.from}>
            <p className="text-[0.875rem] leading-relaxed whitespace-pre-line" dir="auto">
              {message.body}
            </p>
            {sentFiles[message.id]?.length ? (
              <ul className="mt-2 flex flex-wrap gap-2" data-message-files="">
                {sentFiles[message.id]?.map((file) => (
                  <li key={file.id}>
                    <a href={file.url} target="_blank" rel="noreferrer" className="account-file">
                      <FileText aria-hidden="true" className="size-4" />
                      <bdi className="truncate">{file.name}</bdi>
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
            {/* Full strength on your own teal bubble: at 80% the time was 3.9:1 (axe, P6b); the other side's grey bubble keeps it softer. */}
            <p className={cn("mt-1 text-[0.6875rem]", message.from === "staff" && "opacity-80")}>
              {message.from === "staff" ? `${person?.name ?? t("team")}${separator(locale)}` : ""}
              {now === null ? formatInstant(locale, message.createdAt, { dateStyle: "medium", timeStyle: "short" }) : formatTimeAgo(locale, message.createdAt, now)}
            </p>
          </li>
        ))}
        {typing ? (
          <li className="account-bubble account-bubble-theirs account-typing" data-typing="" aria-label={t("typing", { name: person?.name ?? t("team") })}>
            <span aria-hidden="true" className="account-typing-dots">
              <span />
              <span />
              <span />
            </span>
          </li>
        ) : messages.at(-1)?.from === "customer" ? (
          <li className="text-xs text-muted-foreground" data-delivered="">
            {t("delivered", { name: person?.name ?? t("team") })}
          </li>
        ) : null}
      </ol>
      <div ref={end} />
      {footer}
      <form
        className="account-composer"
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        {quickReplies?.length ? (
          <div className="flex flex-wrap gap-2" data-quick-replies="">
            {quickReplies.map((reply) => (
              <button
                key={reply}
                type="button"
                className="filter-chip"
                onClick={() => {
                  setText((current) => (current.trim() ? `${current.trim()} ${reply}` : reply))
                  requestAnimationFrame(() => box.current?.focus())
                }}
                data-quick-reply=""
              >
                {reply}
              </button>
            ))}
          </div>
        ) : null}
        <label htmlFor={inputId} className="sr-only">
          {t("label")}
        </label>
        <textarea ref={box} id={inputId} value={text} onChange={(event) => setText(event.target.value)} rows={3} dir="auto" placeholder={t("placeholder")} className="account-composer-input" data-message-input="" />
        {files.length ? (
          <ul className="flex flex-wrap gap-2" data-attachments={files.length}>
            {files.map((file) => (
              <li key={file.id} className="account-file">
                <Paperclip aria-hidden="true" className="size-4" />
                <bdi className="max-w-40 truncate">{file.name}</bdi>
                <span className="text-xs text-muted-foreground">{t("size", { size: formatNumber(locale, mb(file.size)) })}</span>
                <button type="button" aria-label={t("remove", { name: file.name })} className="grid grid-cols-1 size-6 place-items-center rounded-full hover:bg-muted" onClick={() => setFiles(files.filter((item) => item.id !== file.id))}>
                  <X aria-hidden="true" className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {refused ? (
          <p role="alert" className="text-[0.8125rem] text-destructive-text" data-attachment-refused="">
            {refused}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {/* The button below opens it; the input itself is out of the tab order, named for anyone who meets it. */}
            <input ref={picker} id={`${inputId}-attach`} type="file" multiple accept="image/*,application/pdf" className="sr-only" tabIndex={-1} aria-label={t("attach")} onChange={(event) => pick(event.target.files)} data-attach-input="" />
            <Button type="button" variant="ghost" className="h-11" onClick={() => picker.current?.click()} data-attach="">
              <Paperclip aria-hidden="true" className="size-4" />
              {t("attach")}
            </Button>
            <span className="text-xs text-muted-foreground">{t("attachNote", { limit: formatNumber(locale, mb(ATTACHMENT_LIMIT_BYTES)) })}</span>
          </div>
          <Button type="submit" className="h-11" disabled={sending || (!text.trim() && files.length === 0)} aria-busy={sending || undefined} data-message-send="">
            {sending ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : <Send aria-hidden="true" className="size-4 rtl:-scale-x-100" />}
            {t("send")}
          </Button>
        </div>
      </form>
    </section>
  )
}
