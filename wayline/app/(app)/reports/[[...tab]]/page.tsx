import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { ReportsView } from "@/features/reports/reports-view"
import { tabLabel } from "@/features/reports/config"

export async function generateMetadata({ params }: { params: Promise<{ tab?: string[] }> }): Promise<Metadata> {
  const { tab } = await params
  return { title: tab?.[0] ? `${tabLabel(tab[0].toLowerCase())} · Reports` : "Reports" }
}

export default async function Page({ params }: { params: Promise<{ tab?: string[] }> }) {
  const { tab } = await params
  return (
    <DataGate fallback={<PageSkeleton variant="dashboard" />}>
      <ReportsView tab={tab?.[0] ? decodeURIComponent(tab[0]) : undefined} />
    </DataGate>
  )
}
