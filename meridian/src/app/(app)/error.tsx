"use client"

import { ErrorPage } from "@/components/system/error-page"

/** A page that fails keeps the shell around it (§12.23): the sidebar and header stay, the card offers Try again. */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorPage error={error} reset={reset} />
}
