"use client"

import * as React from "react"

import { configureNetwork } from "@/lib/api/client"
import { useAccountOverview, useBooking, useCancelBooking, useCreateBooking, useDashboard, useMyTrips, useTourDepartures, useTourDetail, useTourSearch } from "@/lib/api/hooks"
import { resetDemoData } from "@/lib/api/operations"
import { useNow, useToday } from "@/lib/clock-react"
import { addDays, demoToday } from "@/lib/clock"

declare global {
  interface Window {
    __fixture?: {
      hash: (day: string) => Promise<string>
      timeBuild: (day: string) => Promise<number>
      network: typeof configureNetwork
    }
  }
}

/** A few of every kind of hook, behind test ids. */
export function DataClient() {
  const today = useToday()
  const now = useNow()
  const dashboard = useDashboard()
  const account = useAccountOverview()
  const trips = useMyTrips()
  const search = useTourSearch({ styles: ["cultural"], sort: "price_asc" })
  const detail = useTourDetail("kyoto-autumn-colours")
  const nextRef = account.data?.nextTrip?.booking.id ?? ""
  const trip = useBooking(nextRef)
  const departures = useTourDepartures(detail.data?.tour.id ?? "none", { data: [], day: "2000-01-01" })
  const create = useCreateBooking()
  const cancel = useCancelBooking()

  React.useEffect(() => {
    window.__fixture = {
      // The book in this browser, for comparing with the one Node builds.
      hash: async (day) => {
        const { buildDb } = await import("@/lib/mock/db")
        const bytes = new TextEncoder().encode(JSON.stringify(buildDb(day)))
        const digest = await crypto.subtle.digest("SHA-256", bytes)
        return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("")
      },
      timeBuild: async (day) => {
        const { buildDb } = await import("@/lib/mock/db")
        const started = performance.now()
        buildDb(day)
        return performance.now() - started
      },
      network: configureNetwork,
    }
  }, [])

  // Far enough out that cancelling it earns a refund.
  const free = departures.data?.find((row) => row.seatsLeft >= 2 && row.startDate > addDays(demoToday(), 90))
  return (
    <main>
      <p data-testid="today">{today}</p>
      <p data-testid="now">{now === null ? "pending" : "known"}</p>
      <p data-testid="kpis">{dashboard.data ? dashboard.data.kpis.map((kpi) => `${kpi.id}=${kpi.value}`).join(";") : "loading"}</p>
      <p data-testid="funnel">{dashboard.data ? dashboard.data.funnel.map((step) => step.count).join(">") : "loading"}</p>
      <p data-testid="dashboard-error">{dashboard.error?.message ?? ""}</p>
      <p data-testid="sara">{account.data ? `${account.data.customer.name.en}|${account.data.stats.trips}|${account.data.nextTrip?.booking.id}` : "loading"}</p>
      <p data-testid="trips">{trips.data ? String(trips.data.length) : "loading"}</p>
      <p data-testid="search">{search.data ? search.data.map((card) => card.slug).join(",") : "loading"}</p>
      <p data-testid="detail">{detail.data ? `${detail.data.body.itinerary.length}|${detail.data.tour.title.fa}` : "loading"}</p>
      <p data-testid="trip">{trip.data ? `${trip.data.booking.id}|${trip.data.money.paidCents}|${trip.data.travelers.length}` : "loading"}</p>
      <p data-testid="free">{free?.id ?? "none"}</p>
      <button
        type="button"
        data-testid="create"
        onClick={() =>
          free &&
          create.mutate({ customerId: "cus-sara-ahmadi", departureId: free.id, adults: 2, children: 0, infants: 0, travelerIds: ["trv-sara"], singleRooms: 0, extraIds: [], pay: "deposit", method: "card" })
        }
      >
        create
      </button>
      <p data-testid="created">{create.data?.id ?? ""}</p>
      <button type="button" data-testid="cancel" onClick={() => create.data && cancel.mutate({ ref: create.data.id, reason: { en: "Plans changed", fa: "برنامه عوض شد" } })}>
        cancel
      </button>
      <p data-testid="refund">{cancel.data?.refund?.amountCents ?? ""}</p>
      <button type="button" data-testid="reset" onClick={() => resetDemoData()}>
        reset
      </button>
    </main>
  )
}
