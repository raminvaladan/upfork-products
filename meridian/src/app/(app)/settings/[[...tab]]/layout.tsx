import { notFound } from "next/navigation"

import { settingsTabs } from "@/lib/navigation"

type Props = { children: React.ReactNode; params: Promise<{ tab?: string[] }> }

/**
 * Unknown tabs are a 404. Checked here, not in the page: the page streams inside this route's loading.tsx boundary, and
 * a notFound() thrown there comes after the 200 has been sent (lesson 7.1).
 */
export default async function SettingsLayout({ children, params }: Props) {
  const { tab } = await params
  if ((tab && tab.length > 1) || !settingsTabs.some((candidate) => candidate.slug === (tab?.[0] ?? "general"))) notFound()
  return children
}
