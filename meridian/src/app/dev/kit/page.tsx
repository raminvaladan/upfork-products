import type { Metadata } from "next"

import { KitShowcase } from "./_components/kit-showcase"

export const metadata: Metadata = { title: "Component kit" }

/**
 * /dev/kit (§15 phase 3): every kit component, chart preset and the DataTable, in their states, on the real fixtures.
 * Dev-only like /dev/tokens (404 in production unless MERIDIAN_DEV_PAGES=1, see ../layout.tsx).
 */
export default function KitPage() {
  return <KitShowcase />
}
