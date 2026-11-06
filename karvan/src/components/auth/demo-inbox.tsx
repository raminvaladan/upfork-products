"use client"

import { Copy, Inbox } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import type { ReactNode } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { useSecondNow } from "@/lib/clock-react"
import { copyText } from "@/lib/copy-text"
import { formatNumber } from "@/lib/format"
import type { InboxItem } from "@/lib/auth/tokens"
import type { Locale } from "@/lib/i18n/locales"

/** "14:52" in the page's digits, from a whole-second end. Dashes until the clock is known, so there's no hydration difference. */
export function useMinutesLeft(until: number | null | undefined) {
  const locale = useLocale() as Locale
  const now = useSecondNow()
  if (!until || now === null) return { text: "––:––", over: false }
  const seconds = Math.max(0, Math.round((until - now) / 1000))
  const two = (value: number) => formatNumber(locale, value, { minimumIntegerDigits: 2, useGrouping: false })
  return { text: `${two(Math.floor(seconds / 60))}:${two(seconds % 60)}`, over: seconds === 0, seconds }
}

/**
 * Where the demo shows what a real site would e-mail (§8.16): a sign-in link, a reset link, a code. It's marked as the demo's on its
 * face, says in one sentence what would really happen, and never pretends to be a mail client. The link opens in this tab, as a click
 * in an e-mail would; the code can be copied. For an address no account uses, it says that a real site would send nothing, and why
 * the page still reads the same.
 */
export function DemoInbox({ item, extra, onOpen }: { item: InboxItem; extra?: ReactNode; onOpen?: () => void }) {
  const t = useTranslations("auth.inbox")
  const left = useMinutesLeft(item.until)
  const isLink = item.kind === "magic" || item.kind === "reset"
  return (
    <section className="auth-inbox" aria-labelledby={`inbox-${item.kind}`} data-demo-inbox={item.kind} data-inbox-known={item.known ? "" : undefined}>
      <div className="flex items-center gap-2">
        <Inbox aria-hidden="true" className="size-4 text-accent-text" />
        <h2 id={`inbox-${item.kind}`} className="text-[0.8125rem] font-semibold tracking-wide uppercase">
          {t("title")}
        </h2>
      </div>
      <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted-foreground">{t(`why.${item.kind}`)}</p>
      {item.known ? (
        <div className="mt-3 flex flex-col gap-3">
          {isLink ? (
            <a href={item.value} onClick={onOpen} className="auth-inbox-link" data-inbox-link="">
              {t(`open.${item.kind as "reset"}`)}
            </a>
          ) : (
            <div className="flex items-center gap-2">
              <code dir="ltr" className="auth-inbox-code" data-inbox-code="">
                {item.value.replace(/^(\d{3})(\d{3})$/, "$1 $2")}
              </code>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t("copy")}
                onClick={async () => {
                  const ok = await copyText(item.value)
                  if (ok) toast.success(t("copied"))
                  else toast.error(t("copyFailed"))
                }}
              >
                <Copy aria-hidden="true" />
              </Button>
            </div>
          )}
          {extra}
          <p className="text-xs text-muted-foreground" data-inbox-expiry="">
            {left.over ? t("expired") : t("expires", { time: left.text })}
          </p>
        </div>
      ) : (
        <p className="mt-3 text-[0.8125rem] leading-relaxed" data-inbox-nothing="">
          {t("nothing")}
        </p>
      )}
    </section>
  )
}
