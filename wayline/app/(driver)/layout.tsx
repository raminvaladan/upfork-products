import type { Viewport } from "next"
import { DriverShell } from "@/features/driver-app/driver-shell"

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" }

/** The driver companion: no admin shell, just the app (framed as a phone on larger screens). */
export default function DriverLayout({ children }: { children: React.ReactNode }) {
  return <DriverShell>{children}</DriverShell>
}
