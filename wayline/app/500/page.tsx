import type { Metadata } from "next"
import { ServerErrorScreen } from "@/components/system/server-error"

export const metadata: Metadata = { title: "Something went wrong", robots: { index: false } }

/** A preview of the 500 page (app/global-error.tsx shows the same screen when the app can't render). */
export default function Page() {
  return <ServerErrorScreen />
}
