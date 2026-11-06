"use client"

import { Copy, RotateCcw } from "lucide-react"
import { useTranslations } from "next-intl"
import { useState } from "react"
import { toast } from "sonner"

import { Logo } from "@/components/brand/logo"
import { KarvanImage } from "@/components/media/karvan-image"
import { IntentLink } from "@/components/site/intent-link"
import { Button, buttonVariants } from "@/components/ui/button"
import { siteConfig } from "@/config/site"
import { copyText } from "@/lib/copy-text"
import type { Locale } from "@/lib/i18n/locales"

/**
 * The page a thrown error lands on (§8.17), and `/500` shows it on purpose (DECISIONS B8): a sentence that doesn't blame anyone, Try again,
 * help and a way to reach a person, and an id in mono to give support. The status link appears when `NEXT_PUBLIC_STATUS_URL` names a
 * status page; the demo has none, so it doesn't pretend to.
 */
export function ErrorView({ id, onRetry, locale, preview }: { id: string; onRetry: () => void; locale: Locale; preview?: boolean }) {
  const t = useTranslations("common.error")
  const [retrying, setRetrying] = useState(false)
  return (
    <main id="main-content" tabIndex={-1} className="system-error outline-none" data-system-page="500" data-error-preview={preview ? "" : undefined}>
      {/* The misty road, faded into the page through a mask, so the page's own colour takes over in either theme with no line. */}
      <div className="system-error-photo" aria-hidden="true">
        <KarvanImage id="system-500" alt="" sizes="(min-width: 1024px) 50vw, 100vw" ratio="fill" priority className="absolute! inset-0 photo-dim" />
      </div>
      <div className="system-calm-inner system-error-inner">
        <IntentLink href="/" className="self-start" aria-label={t("home")}>
          <Logo locale={locale} size={1.75} />
        </IntentLink>
        <div className="system-calm-body">
          <p className="system-overline">{t("overline")}</p>
          <h1 className="type-h1">{t("title")}</h1>
          <p className="type-body-lg max-w-prose text-muted-foreground">{t("body")}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              className="h-11"
              loading={retrying}
              data-error-retry=""
              onClick={() => {
                setRetrying(true)
                onRetry()
                setTimeout(() => setRetrying(false), 1200)
              }}
            >
              <RotateCcw aria-hidden="true" />
              {t("retry")}
            </Button>
            <IntentLink href="/" className={buttonVariants({ variant: "outline", className: "h-11" })}>
              {t("home")}
            </IntentLink>
          </div>
          <div className="system-id" data-error-id={id}>
            <p className="text-sm">{t("idLabel")}</p>
            <div className="flex items-center gap-2">
              <code dir="ltr" className="font-mono text-sm font-semibold break-all">
                {id}
              </code>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t("copy")}
                onClick={async () => {
                  const ok = await copyText(id)
                  if (ok) toast.success(t("copied"))
                  else toast.error(t("copyFailed"))
                }}
              >
                <Copy aria-hidden="true" />
              </Button>
            </div>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <li>
              <IntentLink href="/contact" className="text-primary-text underline underline-offset-4">
                {t("contact")}
              </IntentLink>
            </li>
            <li>
              <IntentLink href="/help" className="text-primary-text underline underline-offset-4">
                {t("help")}
              </IntentLink>
            </li>
            {siteConfig.links.status ? (
              <li>
                <a href={siteConfig.links.status} target="_blank" rel="noopener noreferrer" className="text-primary-text underline underline-offset-4" data-status-link="">
                  {t("status")}
                </a>
              </li>
            ) : null}
          </ul>
        </div>
      </div>
    </main>
  )
}

