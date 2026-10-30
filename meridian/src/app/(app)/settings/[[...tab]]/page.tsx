import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { FaultProbe } from "@/components/system/fault-probe"
import { SettingsPage } from "@/features/settings/settings-page"
import { settingsTabs } from "@/lib/navigation"

type Props = { params: Promise<{ tab?: string[] }> }

async function tabOf({ params }: Props) {
  const { tab } = await params
  if (tab && tab.length > 1) return undefined
  return settingsTabs.find((candidate) => candidate.slug === (tab?.[0] ?? "general"))
}

export function generateStaticParams() {
  return [{ tab: [] }, ...settingsTabs.map((tab) => ({ tab: [tab.slug] }))]
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const tab = await tabOf(props)
  return { title: tab ? `${tab.title} · Settings` : "Settings" }
}

/** Settings (§12.22): /settings is General; each tab is its own route; unknown tabs are a 404. */
export default async function Settings(props: Props) {
  const tab = await tabOf(props)
  if (!tab) notFound()
  return (
    <>
      <FaultProbe />
      <SettingsPage tab={tab.slug} />
    </>
  )
}
