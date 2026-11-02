"use client"

import * as React from "react"

import { useTourCards } from "@/lib/api/hooks"
import { useToday } from "@/lib/clock-react"

/** Imports a hook, and with it every service. Only the click makes it fetch. */
export function LightClient() {
  const [wanted, setWanted] = React.useState(false)
  const today = useToday()
  const { data } = useTourCards({ enabled: wanted })
  return (
    <main>
      <p data-testid="today">{today}</p>
      <button type="button" data-testid="load" onClick={() => setWanted(true)}>
        load
      </button>
      <p data-testid="count">{data ? data.length : "none"}</p>
    </main>
  )
}
