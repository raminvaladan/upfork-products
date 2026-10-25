import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { MapLoading } from "@/components/map/fleet-map"
import { LiveMapView } from "@/features/live-map/live-map-view"

export const metadata: Metadata = { title: "Live map" }

export default function Page() {
  return (
    <DataGate fallback={<div className="relative h-full"><MapLoading /></div>}>
      <LiveMapView />
    </DataGate>
  )
}
