"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"

import { RecentlyViewedRail } from "@/components/site/recently-viewed-rail"
import { CompareTourButton, SaveTourButton } from "@/components/site/save-tour"
import { useCompareStore, useRecentStore, useWishlistStore } from "@/stores/shell"

const TOUR_IDS = ["tr-persian-heartland", "tr-tokyo-with-children", "tr-kyoto-in-autumn", "tr-iceland-ring-road"]

/** What P4a's tour cards will call, so the wishlist, the compare tray and the rail can be driven before those cards exist. */
export function FixtureStoreButtons() {
  const toggleSave = useWishlistStore((state) => state.toggle)
  const toggleCompare = useCompareStore((state) => state.toggle)
  const view = useRecentStore((state) => state.view)
  const [ids, setIds] = useState(TOUR_IDS)
  useEffect(() => {
    void fetch(`/api/shell/en/index`)
      .then((response) => response.json())
      .then((index: { tours: { id: string }[] }) => setIds(index.tours.slice(0, 4).map((tour) => tour.id)))
  }, [])
  return (
    <div className="container-marketing py-6" data-fixture-store="">
      <div className="flex flex-wrap gap-2">
        {ids.map((id, index) => (
          // By position: the real ids arrive after a fetch, and a new key would remount the row, which the CLS test then counts.
          <span key={index} className="flex gap-1">
            <button type="button" className="rounded-control border px-3 py-2 text-sm" data-save={index} onClick={() => toggleSave(id)}>
              Save {index}
            </button>
            <button type="button" className="rounded-control border px-3 py-2 text-sm" data-compare={index} onClick={() => toggleCompare(id)}>
              Compare {index}
            </button>
            <button type="button" className="rounded-control border px-3 py-2 text-sm" data-view={index} onClick={() => view(id)}>
              View {index}
            </button>
          </span>
        ))}
        <SaveTourButton tourId={ids[0] as string} name="the first tour" />
        <CompareTourButton tourId={ids[0] as string} name="the first tour" />
        <button type="button" className="rounded-control border px-3 py-2 text-sm" data-toast="" onClick={() => toast.success("Saved to your wishlist")}>
          Toast
        </button>
      </div>
      <div className="pt-6">
        <RecentlyViewedRail />
      </div>
    </div>
  )
}
