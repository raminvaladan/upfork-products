import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, ChartColumn, ClipboardList, Radar, Warehouse } from "lucide-react"
import { Wordmark } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { LostRouteArt } from "@/features/auth/route-motif"
import { BackButton } from "@/features/auth/back-button"

export const metadata: Metadata = { title: "Page not found" }

const LINKS = [
  { href: "/orders", label: "Orders", hint: "Client requests and their status", icon: ClipboardList },
  { href: "/warehouses", label: "Warehouses", hint: "Docks, floor plans and stock", icon: Warehouse },
  { href: "/reports", label: "Reports", hint: "Delivery, revenue and inventory", icon: ChartColumn },
]

/** The app-wide 404: no shell, the route-line motif, and the ways back onto the network. */
export default function NotFound() {
  return (
    <div className="dot-grid flex min-h-dvh flex-col bg-background px-4 sm:px-10">
      <header className="flex h-[72px] shrink-0 items-center">
        <Link href="/live-map" aria-label="Wayline — live map" className="rounded-md">
          <Wordmark />
        </Link>
      </header>
      <main id="main" className="mx-auto flex w-full max-w-[640px] flex-1 flex-col items-center justify-center py-10 text-center">
        <LostRouteArt className="h-auto w-full max-w-[520px]" />
        <p className="micro mt-6 text-faint-foreground">Error 404</p>
        <h1 className="mt-2 text-[28px] leading-[34px] font-semibold tracking-[-0.02em] sm:text-[32px] sm:leading-[38px]">This route doesn&apos;t exist</h1>
        <p className="mt-2 max-w-[48ch] text-[14px] text-muted-foreground">The page you asked for isn&apos;t on the network. The link may have a typo, or the record was created in another browser.</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Button asChild className="h-11 sm:h-10">
            <Link href="/live-map">
              <Radar /> Go to the live map
            </Link>
          </Button>
          <BackButton className="h-11 sm:h-10" />
        </div>
        <nav aria-label="Popular places" className="mt-10 w-full">
          <ul className="grid gap-2 sm:grid-cols-3">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="group flex h-full items-start gap-3 rounded-[var(--radius)] border bg-surface p-3.5 text-start shadow-card transition-colors hover:border-border-strong">
                  <l.icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1 text-[13.5px] font-semibold">
                      {l.label}
                      <ArrowRight className="size-3.5 text-faint-foreground transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
                    </span>
                    <span className="block text-[12.5px] text-muted-foreground">{l.hint}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </main>
    </div>
  )
}
