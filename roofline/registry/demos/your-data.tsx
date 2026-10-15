// @upfork layout=full-page
import "./roofline-theme.css"
import { PropertyExplorer } from "@/components/explorer/explorer"
import { listings } from "@/components/explorer/data/listings"

// Your own listings (here a slice of the demo's), your brand, and your handler for visit requests.
const coast = listings.filter((l) => ["Dubai", "Barcelona", "Lisbon", "Cape Town"].includes(l.city))

export default function Demo() {
  return (
    <div className="h-dvh w-full">
      <PropertyExplorer
        listings={coast}
        brand="Coastline Homes"
        storagePrefix="coastline"
        syncUrl={false}
        initialFilters={{ sortBy: "price-desc" }}
        onRequestVisit={async (request) => {
          await new Promise((resolve) => setTimeout(resolve, 700))
          console.info("Visit requested", request)
        }}
      />
    </div>
  )
}
