"use client"

import { Check, Link2, Share2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { copyText } from "@/lib/copy-text"

type State = "idle" | "copied" | "failed"

/**
 * The phone's own share sheet where there is one, the address copied where there isn't, and the address shown for selecting when even that's refused. No third-party script, and nothing to load. A share sheet someone dismisses isn't a failure,
 * and says nothing. Whether a sheet exists is known only in a browser, so the first paint says "Copy link" and may change to "Share" straight after: same width, in the same box, and nothing moves.
 */
export function ShareButton({ title, url }: { title: string; url: string }) {
  const t = useTranslations("editorial.share")
  const [state, setState] = useState<State>("idle")
  const [sheet, setSheet] = useState(false)
  const timer = useRef<number>(undefined)
  useEffect(() => {
    queueMicrotask(() => setSheet(typeof navigator.share === "function"))
    return () => window.clearTimeout(timer.current)
  }, [])
  const absolute = () => new URL(url, window.location.origin).toString()
  const act = async () => {
    window.clearTimeout(timer.current)
    if (sheet) {
      try {
        await navigator.share({ title, url: absolute() })
        return
      } catch (error) {
        if ((error as DOMException).name === "AbortError") return
        // A refused sheet falls through to copying.
      }
    }
    setState((await copyText(absolute())) ? "copied" : "failed")
    timer.current = window.setTimeout(() => setState("idle"), 3200)
  }
  return (
    <div className="flex flex-wrap items-center gap-2" data-share="">
      <Button type="button" variant="outline" className="h-11 gap-2" onClick={() => void act()} data-share-button="">
        {state === "copied" ? <Check aria-hidden="true" className="size-4 text-success-text" /> : sheet ? <Share2 aria-hidden="true" className="size-4" /> : <Link2 aria-hidden="true" className="size-4" />}
        {sheet ? t("share") : t("copy")}
      </Button>
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
        {state === "copied" ? t("copied") : state === "failed" ? t("failed") : null}
      </p>
      {state === "failed" ? (
        <input readOnly dir="ltr" aria-label={t("address")} value={url} onFocus={(event) => event.currentTarget.select()} className="ltr-field h-11 w-full rounded-control border border-input bg-card px-3 text-sm" />
      ) : null}
    </div>
  )
}
