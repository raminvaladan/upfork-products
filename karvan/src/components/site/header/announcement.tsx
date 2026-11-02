"use client"

import { X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"

import { ArrowNext } from "@/components/icons/directional"
import { IntentLink } from "@/components/site/intent-link"
import { diffDays } from "@/lib/clock"
import { useToday } from "@/lib/clock-react"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { ShellData } from "@/lib/site/shell-data"
import { useAnnounceStore } from "@/stores/shell"

const ROTATE_EVERY = 6500
/** "Ends in 28 days" only where it means something: a message that runs for a year has no countdown worth reading. */
const COUNTDOWN_WITHIN = 60

/**
 * The optional bar above the header (§7.1): messages from the book, one at a time, each the same height, so rotating can't move the
 * page. It stops for a pointer or keyboard focus, and doesn't rotate at all under reduced motion. Dismissing it is remembered, and
 * the boot script plus a line of CSS in the layout hide it before the first paint on the next visit.
 */
export function Announcement({ messages }: { messages: ShellData["announcements"] }) {
  const t = useTranslations("shell.announcement")
  const locale = useLocale() as Locale
  const today = useToday()
  const dismiss = useAnnounceStore((state) => state.dismiss)
  const [index, setIndex] = useState(0)
  const [gone, setGone] = useState(false)
  const paused = useRef(false)

  useEffect(() => {
    if (messages.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const timer = window.setInterval(() => {
      if (!paused.current && document.visibilityState === "visible") setIndex((current) => (current + 1) % messages.length)
    }, ROTATE_EVERY)
    return () => window.clearInterval(timer)
  }, [messages.length])

  const first = messages[0]
  if (gone || !first) return null
  const days = diffDays(today, first.endsAt)

  return (
    <div
      role="region"
      aria-label={t("label")}
      className="announcement band-night grain flex items-center"
      onPointerEnter={() => (paused.current = true)}
      onPointerLeave={() => (paused.current = false)}
      onFocus={() => (paused.current = true)}
      onBlur={() => (paused.current = false)}
    >
      <div className="container-marketing relative z-2 flex h-full items-center gap-3">
        <div className="relative h-full min-w-0 flex-1">
          {messages.map((message, position) => (
            <IntentLink
              key={message.id}
              href={message.href}
              aria-hidden={position !== index || undefined}
              tabIndex={position === index ? undefined : -1}
              data-state={position === index ? "active" : position < index ? "after" : "before"}
              className="announcement-message group absolute inset-0 flex items-center justify-center gap-2 text-center text-[0.8125rem] leading-snug font-medium data-[state=active]:z-1 data-[state=after]:pointer-events-none data-[state=before]:pointer-events-none"
            >
              <span className="line-clamp-2">{message.text}</span>
              {position === 0 && days >= 0 && days <= COUNTDOWN_WITHIN ? <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[0.6875rem] font-semibold text-accent-foreground tabular-nums max-sm:hidden">{t("endsIn", { days: formatNumber(locale, days), count: days })}</span> : null}
              <ArrowNext aria-hidden="true" className="size-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-[calc(var(--dir)*0.2rem)] max-sm:hidden" />
            </IntentLink>
          ))}
        </div>
        <button
          type="button"
          aria-label={t("dismiss")}
          className="-me-2 grid size-9 shrink-0 place-items-center rounded-control transition-colors duration-150 hover:bg-[color-mix(in_oklab,currentColor_12%,transparent)]"
          onClick={() => {
            dismiss(first.id)
            setGone(true)
          }}
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  )
}
