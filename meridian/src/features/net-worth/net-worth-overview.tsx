"use client"

import { Plus } from "lucide-react"
import * as React from "react"

import { ExportMenu } from "@/components/kit/export-menu"
import { PageHeader } from "@/components/kit/page-header"
import { UpdatedMeta } from "@/components/kit/updated-meta"
import { Button } from "@/components/ui/button"
import { AddItemSheet } from "@/features/net-worth/add-item-sheet"
import { NetWorthBreakdown, NetWorthHero } from "@/features/net-worth/net-worth-hero"
import { AssetAllocation, DebtPayoff, GrowthRate, Liabilities, TopHoldings } from "@/features/net-worth/net-worth-sections"
import { NetWorthRegister, type RegisterView } from "@/features/net-worth/register"
import { useNetWorth, useNetWorthRegister } from "@/lib/queries/obligations"
import type { ManualItem } from "@/types/finance"

/** Net worth (§12.3): assets minus liabilities from every account, book, loan and card of the selected entity. */
export function NetWorthOverview() {
  const [adding, setAdding] = React.useState<ManualItem["kind"] | null>(null)
  const [view, setView] = React.useState<RegisterView>("all")
  const worth = useNetWorth()
  const register = useNetWorthRegister()

  function showRegister(next: RegisterView) {
    setView(next)
    document.getElementById("register")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" })
  }

  const csv = () => {
    if (!worth.data || !register.data) return null
    return {
      title: "Net worth",
      header: ["Section", "Name", "Institution", "Category", "Amount"],
      rows: [
        ["Total", "Net worth", "", "", worth.data.value],
        ["Total", "Assets", "", "", worth.data.totalAssets],
        ["Total", "Liabilities", "", "", -worth.data.totalLiabilities],
        ...worth.data.assets.map((slice) => ["Allocation", slice.name, "", "", slice.value]),
        ...register.data.map((row) => ["Register", row.name, row.institution, row.category, row.type === "asset" ? row.amount : -row.amount]),
      ],
    }
  }

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      <PageHeader
        title="Net worth"
        description="Assets minus liabilities across every entity."
        meta={<UpdatedMeta />}
        actions={
          <>
            <ExportMenu csv={csv} more={[{ label: "Add asset", icon: Plus, onSelect: () => setAdding("asset") }]} />
            <Button variant="secondary" className="max-sm:hidden" onClick={() => setAdding("asset")}>
              <Plus strokeWidth={1.75} />
              Add asset
            </Button>
            <Button onClick={() => setAdding("liability")}>
              <Plus strokeWidth={1.75} />
              Add liability
            </Button>
          </>
        }
        className="mb-1"
      />
      <div className="grid gap-4 xl:grid-cols-12 xl:gap-5">
        <NetWorthHero className="xl:col-span-8" />
        <NetWorthBreakdown onShowRegister={showRegister} className="grid gap-4 md:grid-cols-3 xl:col-span-4 xl:flex xl:flex-col xl:gap-5" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-5">
        <AssetAllocation />
        <TopHoldings />
        <Liabilities className="md:col-span-2 xl:col-span-1" />
      </div>
      <div className="grid gap-4 xl:grid-cols-12 xl:gap-5">
        <GrowthRate className="xl:col-span-8" />
        <DebtPayoff className="xl:col-span-4" />
      </div>
      <NetWorthRegister view={view} onViewChange={setView} />
      <AddItemSheet kind={adding} onOpenChange={(open) => !open && setAdding(null)} />
    </div>
  )
}
