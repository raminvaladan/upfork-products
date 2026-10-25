"use client"

import { useEffect } from "react"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { ServerErrorScreen } from "@/components/system/server-error"
import "./globals.css"

/** Last-resort error page for failures in the root layout itself; it replaces the whole document. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
    document.documentElement.classList.toggle("dark", matchMedia("(prefers-color-scheme: dark)").matches)
  }, [error])
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <ServerErrorScreen digest={error.digest} onRetry={reset} />
      </body>
    </html>
  )
}
