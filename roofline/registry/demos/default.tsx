// @upfork layout=full-page
import "./roofline-theme.css"
import { useLayoutEffect } from "react"
import { PropertyExplorer } from "@/components/explorer/explorer"

/** The explorer with the demo's 60 listings across 19 cities. */
export default function Demo() {
  useLayoutEffect(() => {
    document.documentElement.classList.add("roofline-demo")
    return () => document.documentElement.classList.remove("roofline-demo")
  }, [])
  return (
    <div className="h-dvh w-full">
      <PropertyExplorer syncUrl={false} />
    </div>
  )
}
