"use client"

import { useEffect, useState } from "react"

import { nowMs } from "@/lib/clock"

/** An id support can find in the logs: the server's digest when there is one, otherwise a fresh one made here and written to the console. */
export function errorId(digest?: string) {
  if (digest) return digest
  const random = Array.from(crypto.getRandomValues(new Uint8Array(3)), (byte) => byte.toString(36).padStart(2, "0")).join("")
  return `KRV-${nowMs().toString(36).toUpperCase()}-${random.toUpperCase()}`
}

/** The id, made once after mounting, so the server's HTML and the first client render agree; dashes until then. */
export function useErrorId(digest?: string) {
  const [id, setId] = useState<string | null>(digest ?? null)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a random id can only be made on the client
    if (!id) setId(errorId())
  }, [id])
  return id ?? "–––"
}
