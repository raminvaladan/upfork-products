"use client"

import { useTranslations } from "next-intl"
import { toast } from "sonner"

import { StatusChip } from "@/components/data-table/columns"
import type { Tone } from "@/components/data-table/types"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { hrefFor, routeById } from "@/config/routes"
import { ApiError } from "@/lib/api/errors"
import { nowMs } from "@/lib/clock"
import { toLatinDigits } from "@/lib/digits"
import type { TourState } from "@/lib/admin/catalog"

export { useStaffId } from "@/components/admin/shell/top-bar"

/**
 * Small pieces the catalog's pages share (P7c), apart from any page that draws a table, so importing one never brings the DataTable
 * (LESSONS P7b.11).
 */

export const STATE_TONES: Record<TourState, Tone> = { published: "success", draft: "neutral", scheduled: "lapis", archived: "warning" }

export function StateChip({ state }: { state: TourState }) {
  const t = useTranslations("adminCatalog.state")
  return (
    <span data-tour-state={state}>
      <StatusChip tone={STATE_TONES[state]}>{t(state)}</StatusChip>
    </span>
  )
}

/** "1,250", "۱٬۲۵۰٫۵۰", "$90": cents, or null when it isn't an amount. */
export function parseMoney(text: string): number | null {
  const plain = toLatinDigits(text).replace(/[٬,\s]/g, "").replace("٫", ".").replace(/^\$|^US\$/, "")
  if (!/^\d+(\.\d{1,2})?$/.test(plain)) return null
  return Math.round(Number(plain) * 100)
}
export const moneyText = (cents: number) => (cents / 100).toFixed(2).replace(/\.00$/, "")

/** "12", "۱۲", "12%": a whole share, or NaN. */
export function parsePct(text: string): number {
  const plain = toLatinDigits(text).trim().replace(/[٪%]/g, "").replace("−", "-")
  return /^-?\d{1,3}$/.test(plain) ? Number(plain) : Number.NaN
}

/** A write's problem in the reader's words: the book's sentence when it's one of ours, otherwise a line that says to try again. */
export function useCatalogProblem() {
  const t = useTranslations("adminCatalog.problems")
  return (error: unknown) => {
    const message = error instanceof Error ? error.message : ""
    const known: [RegExp, string][] = [
      [/address/i, "slug"],
      [/both languages/i, "languages"],
      [/base price|price runs/i, "price"],
      [/archive this one|Restore/i, "archived"],
      [/schedule/i, "schedule"],
      [/high is above/i, "climate"],
    ]
    const code = error instanceof ApiError && error.code === "network" ? "network" : (known.find(([pattern]) => pattern.test(message))?.[1] ?? "generic")
    toast.error(t(code as "generic"))
  }
}

/** A made-up id's designed answer (P7b.9's rule): a malformed one never gets here, the server 404s it. */
export function CatalogNotFound({ kind, id }: { kind: "tour" | "destination"; id: string }) {
  const t = useTranslations("adminCatalog.notFound")
  return (
    <div className="ops-not-found" role="status" data-catalog-not-found={id}>
      <p className="ops-not-found-mark" aria-hidden="true">
        {"?"}
      </p>
      <h2 className="type-h3">{t(`${kind}Title`)}</h2>
      <p className="max-w-md text-[0.875rem] text-muted-foreground">
        <bdi dir="ltr">{id}</bdi> {t(`${kind}Body`)}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button render={<IntentLink href={hrefFor(routeById(kind === "tour" ? "admin.tours" : "admin.destinations")) as never} />} nativeButton={false}>
          {t(`${kind}List`)}
        </Button>
        {kind === "tour" ? (
          <Button variant="outline" render={<IntentLink href={hrefFor(routeById("admin.tours.new")) as never} />} nativeButton={false}>
            {t("tourNew")}
          </Button>
        ) : null}
      </div>
    </div>
  )
}

/** A fresh id for the builder's first press and a duplicate, made in an event (the React Compiler lint refuses \`Math.random\` in render). */
export const newDraftId = () => `tb-${nowMs().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`
