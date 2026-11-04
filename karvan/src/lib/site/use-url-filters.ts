"use client"

import { useCallback, useEffect, useState } from "react"

type Values = Record<string, string | null>

function write(values: Values, method: "pushState" | "replaceState") {
  const url = new URL(window.location.href)
  for (const [key, value] of Object.entries(values)) {
    if (value === null || value === "") url.searchParams.delete(key)
    else url.searchParams.set(key, value)
  }
  if (url.search !== window.location.search) window.history[method](window.history.state, "", url)
}

/**
 * A list's filters in the address, so a link can be shared and Back works. The server read them for the first paint (`initial`), so a filtered link paints filtered, with no flash. Later changes are written with `pushState`,
 * or `replaceState` for each letter of a search, and Back runs through them: Next leaves the page mounted on these, so `popstate` is what brings the state back. Next doesn't keep `useSearchParams` in step with
 * `replaceState` (UpFork L-ZPDX), which is why this holds its own state.
 */
export function useUrlFilters<K extends string>(keys: readonly K[], initial: Record<K, string | null>) {
  const [values, setValues] = useState(initial)
  useEffect(() => {
    const restore = () => {
      const params = new URLSearchParams(window.location.search)
      setValues(Object.fromEntries(keys.map((key) => [key, params.get(key)])) as Record<K, string | null>)
    }
    // Back to this page from another route brings the state the address had, not the one this document was rendered with.
    queueMicrotask(restore)
    window.addEventListener("popstate", restore)
    return () => window.removeEventListener("popstate", restore)
    // The keys are a constant at each call.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const set = useCallback((change: Partial<Record<K, string | null>>, method: "push" | "replace" = "push") => {
    setValues((current) => ({ ...current, ...change }))
    write(change as Values, method === "push" ? "pushState" : "replaceState")
  }, [])
  return [values, set] as const
}
