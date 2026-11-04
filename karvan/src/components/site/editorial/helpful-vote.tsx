"use client"

import { Check, ThumbsDown, ThumbsUp } from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"

import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { safeStorage } from "@/lib/safe-storage"

const KEY = "karvan-help-votes"
type Vote = "yes" | "no"

function readVotes(): Record<string, Vote> {
  try {
    return JSON.parse(safeStorage.getItem(KEY) ?? "{}") as Record<string, Vote>
  } catch {
    return {}
  }
}

/**
 * "Was this helpful?": it remembers on this device through `safeStorage`, so a blocked browser keeps it for the visit, and it sends nothing anywhere, which is why it doesn't thank anyone for "helping us improve". A "no" offers the next step instead. The first paint is the question
 * in every case, since the server can't know, and the answer replaces it in the same box.
 */
export function HelpfulVote({ articleId }: { articleId: string }) {
  const t = useTranslations("help.ui")
  const [vote, setVote] = useState<Vote | null>(null)
  useEffect(() => {
    queueMicrotask(() => setVote(readVotes()[articleId] ?? null))
  }, [articleId])
  const cast = (value: Vote) => {
    setVote(value)
    safeStorage.setItem(KEY, JSON.stringify({ ...readVotes(), [articleId]: value }))
  }
  return (
    <section aria-label={t("helpful")} className="help-vote" data-helpful={vote ?? ""}>
      {vote === null ? (
        <>
          <p className="font-medium">{t("helpful")}</p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" className="h-11 gap-2" onClick={() => cast("yes")} data-vote="yes">
              <ThumbsUp aria-hidden="true" className="size-4" />
              {t("yes")}
            </Button>
            <Button type="button" variant="outline" className="h-11 gap-2" onClick={() => cast("no")} data-vote="no">
              <ThumbsDown aria-hidden="true" className="size-4" />
              {t("no")}
            </Button>
          </div>
        </>
      ) : (
        <p role="status" className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Check aria-hidden="true" className="size-4 shrink-0 text-success-text" />
          <span>{vote === "yes" ? t("thanksYes") : t("thanksNo")}</span>
          {vote === "no" ? (
            <IntentLink href="/contact" className="inline-flex min-h-11 items-center font-medium text-primary-text underline underline-offset-2">
              {t("thanksNoLink")}
            </IntentLink>
          ) : null}
          <button type="button" className="inline-flex min-h-11 items-center text-sm text-muted-foreground underline underline-offset-2" onClick={() => setVote(null)}>
            {t("change")}
          </button>
        </p>
      )}
    </section>
  )
}
