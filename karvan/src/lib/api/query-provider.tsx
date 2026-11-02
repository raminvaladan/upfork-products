"use client"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import * as React from "react"

import { subscribeOverlay } from "./overlay-store"

const QUERY_ROOT = "karvan"

function makeClient() {
  return new QueryClient({
    defaultOptions: {
      // The book changes only through a mutation or another tab, and both refresh everything below. Nothing goes stale on its own.
      queries: { staleTime: Infinity, refetchOnWindowFocus: false, retry: 1 },
    },
  })
}

let browserClient: QueryClient | undefined

/** One client for the browser's whole life; a new one per server render, so requests never share a cache. */
function getClient() {
  if (typeof window === "undefined") return makeClient()
  browserClient ??= makeClient()
  return browserClient
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const client = getClient()
  // A change from any tab, or "Reset demo data", refreshes every read.
  React.useEffect(() => subscribeOverlay(() => void client.invalidateQueries({ queryKey: [QUERY_ROOT] })), [client])
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
