// @upfork layout=full-page
import "./roofline-theme.css"
import { PropertyExplorer } from "@/components/explorer/explorer"

/** The explorer with the demo's 60 listings across 19 cities. */
export default function Demo() {
  return (
    <div className="h-dvh w-full">
      <PropertyExplorer syncUrl={false} />
    </div>
  )
}
