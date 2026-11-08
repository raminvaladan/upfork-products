"use client"

import { CalendarOff, CalendarPlus, Grid3x3, List, Percent } from "lucide-react"
import { useTranslations } from "next-intl"
import { useState } from "react"

import type { Tone } from "@/components/data-table/types"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { hrefFor, routeById } from "@/config/routes"

import { BlackoutsDialog, BulkCreateDialog, SeasonDialog } from "./dialogs"

// Apart from the list page, so the heatmap and the manifest don't load the DataTable (TanStack Table and Virtual) for two links and a colour map.

export const DEPARTURE_TONES: Record<string, Tone> = { available: "neutral", guaranteed: "success", few_seats: "warning", sold_out: "destructive", waitlist: "accent", departed: "neutral", cancelled: "destructive" }

export function DeparturesViews({ current }: { current: "list" | "calendar" }) {
  const t = useTranslations("adminDepartures.views")
  return (
    <nav className="ops-switch" aria-label={t("label")}>
      {(
        [
          { id: "list", route: "admin.departures", Icon: List },
          { id: "calendar", route: "admin.departures.calendar", Icon: Grid3x3 },
        ] as const
      ).map((item) => (
        <IntentLink key={item.id} href={hrefFor(routeById(item.route)) as never} className="ops-switch-item" aria-current={item.id === current ? "page" : undefined} data-departures-view={item.id}>
          <item.Icon aria-hidden="true" className="size-4" />
          <span>{t(item.id)}</span>
        </IntentLink>
      ))}
    </nav>
  )
}

/** The departures' own actions (§10.5): bulk-create by a rule, seasonal pricing and blackout dates, each a dialog with its preview. */
export function DepartureTools({ tours }: { tours: { id: string; title: { en: string; fa: string } }[] }) {
  const t = useTranslations("adminDepartures.list")
  const [open, setOpen] = useState<"create" | "season" | "blackouts" | null>(null)
  return (
    <>
      <Button onClick={() => setOpen("create")} data-departure-tool="create">
        <CalendarPlus aria-hidden="true" className="size-4" />
        {t("bulkCreate")}
      </Button>
      <Button variant="outline" onClick={() => setOpen("season")} data-departure-tool="season">
        <Percent aria-hidden="true" className="size-4" />
        {t("season")}
      </Button>
      <Button variant="outline" onClick={() => setOpen("blackouts")} data-departure-tool="blackouts">
        <CalendarOff aria-hidden="true" className="size-4" />
        {t("blackouts")}
      </Button>
      {open === "create" ? <BulkCreateDialog tours={tours} onClose={() => setOpen(null)} /> : null}
      {open === "season" ? <SeasonDialog tours={tours} onClose={() => setOpen(null)} /> : null}
      {open === "blackouts" ? <BlackoutsDialog tours={tours} onClose={() => setOpen(null)} /> : null}
    </>
  )
}
