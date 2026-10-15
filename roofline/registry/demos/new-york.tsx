// @upfork layout=full-page
import "./roofline-theme.css"
import { useLayoutEffect } from "react"
import { PropertyExplorer } from "@/components/explorer/explorer"

/** A page that opens on one city with a property already open, as a /rent/new-york/chelsea-studio route would. */
export default function Demo() {
  useLayoutEffect(() => {
    document.documentElement.classList.add("roofline-demo")
    return () => document.documentElement.classList.remove("roofline-demo")
  }, [])
  return (
    <div className="h-dvh w-full">
      <PropertyExplorer syncUrl={false} initialFilters={{ city: "New York" }} initialPropertyId="chelsea-studio" />
    </div>
  )
}
