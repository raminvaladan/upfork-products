import { getMessages } from "next-intl/server"
import type { ReactNode } from "react"

import { LazyIntl } from "@/components/site/lazy"

type Tree = { [key: string]: Tree | string }

function pick(all: Tree, path: string, into: Tree) {
  const parts = path.split(".")
  let from: Tree | string | undefined = all
  let to = into
  parts.forEach((part, index) => {
    from = typeof from === "object" ? from[part] : undefined
    if (from === undefined) throw new Error(`No messages at ${path}`)
    if (index === parts.length - 1) to[part] = from
    else to = (to[part] ??= {}) as Tree
  })
}

/**
 * A console page's own words on top of the layout's (P7a's Handover: a page with many words gets its own namespace). The layout sends the
 * shell's `admin` namespace to every console page; each P7b page adds only the namespaces its own part reads, so no page carries the others'.
 */
export async function ConsoleMessages({ names, children }: { names: readonly string[]; children: ReactNode }) {
  const all = (await getMessages()) as unknown as Tree
  const messages: Tree = {}
  for (const name of names) pick(all, name, messages)
  return <LazyIntl messages={messages as never}>{children}</LazyIntl>
}

export const BOOKING_WORDS = ["adminBookings"] as const
export const WIZARD_WORDS = ["adminBookings", "adminWizard"] as const
export const DEPARTURE_WORDS = ["adminDepartures", "adminBookings.problems", "adminBookings.payment", "adminBookings.actions"] as const
/** P7c's catalog: the list, the builder, a tour's overview, destinations, extras and stays, each with the site's words it draws with. */
export const TOURS_WORDS = ["adminCatalog", "tours.filters", "cards"] as const
export const BUILDER_WORDS = ["adminCatalog", "adminBuilder", "tours.filters", "tours.map", "tour.itinerary", "tour.breadcrumb", "adminDepartures.band", "adminDepartures.create"] as const
export const OVERVIEW_WORDS = ["adminCatalog"] as const
export const DESTINATION_WORDS = ["adminCatalog", "adminBuilder.errors", "adminBuilder.lang", "adminBuilder.seo", "adminBuilder.less", "adminBuilder.more", "adminBuilder.pickDay", "tours.filters", "tour.know"] as const
export const EXTRAS_WORDS = ["adminCatalog", "adminBuilder.errors", "adminBuilder.lang", "adminBuilder.seo", "adminBuilder.pickDay", "checkout.extras.groups", "account.trip.addons.units", "tour.stays"] as const
