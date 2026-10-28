import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { PagePlaceholder } from "@/app/(app)/_components/page-placeholder"
import { settingsItem, settingsTabs } from "@/lib/navigation"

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

// Placeholder until phase 7 builds the settings tabs (§12.22). Unknown tabs are a 404.
export default async function SettingsPage(props: Props) {
  const tab = await tabOf(props)
  if (!tab) notFound()
  return <PagePlaceholder title="Settings" description={`${tab.title} · ${settingsItem.description}`} />
}
