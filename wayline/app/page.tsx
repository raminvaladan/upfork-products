import { redirect } from "next/navigation"

/** The app opens on the live map (next.config.ts redirects "/" too; this covers static exports). */
export default function Home() {
  redirect("/live-map")
}
