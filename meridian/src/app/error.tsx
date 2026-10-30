"use client"

import { ErrorPage } from "@/components/system/error-page"

/** Errors outside the shell (or in the shell itself) get the same card, centred on the page. */
export default function RootError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorPage error={error} reset={reset} standalone />
}
