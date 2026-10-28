import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { connection } from "next/server"

export const metadata: Metadata = { robots: { index: false, follow: false } }

/**
 * Dev-only pages (/dev/tokens, later /dev/kit). `next dev` serves them; a production build answers 404 unless the
 * server runs with MERIDIAN_DEV_PAGES=1 (the Playwright test server does, to screenshot them). The variable is
 * read per request, never baked in at build time.
 */
export default async function DevLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection()
  if (process.env.NODE_ENV === "production" && process.env.MERIDIAN_DEV_PAGES !== "1") notFound()
  return children
}
