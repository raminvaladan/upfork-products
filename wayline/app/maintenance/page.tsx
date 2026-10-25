import type { Metadata } from "next"
import Link from "next/link"
import { CircleCheck, CirclePause, Clock, Mail, Phone, TimerReset } from "lucide-react"
import { Wordmark } from "@/components/brand/logo"
import { Badge } from "@/components/system/status-badge"
import type { StatusDef } from "@/lib/domain/status"
import { COMPANY } from "@/lib/data/seed/catalog"
import { PausedRouteArt } from "@/features/auth/route-motif"

export const metadata: Metadata = { title: "Scheduled maintenance" }

const STATE: Record<"up" | "paused" | "readonly" | "queued", StatusDef> = {
  up: { label: "Operational", family: "success", icon: CircleCheck, hint: "Working normally" },
  paused: { label: "Paused", family: "planned", icon: CirclePause, hint: "Unavailable during the window" },
  readonly: { label: "Read-only", family: "warning", icon: Clock, hint: "Viewable; changes resume after the window" },
  queued: { label: "Queued", family: "info", icon: TimerReset, hint: "Requests are held and replayed after the window" },
}

const SERVICES: Array<[string, string, keyof typeof STATE]> = [
  ["Customer tracking pages", "Recipients can still follow their deliveries.", "up"],
  ["Driver app", "Routes in progress keep running; proof of delivery syncs afterwards.", "readonly"],
  ["Orders, dispatch and planning", "Back with the new release.", "paused"],
  ["Reports and exports", "Back with the new release.", "paused"],
  ["API and webhooks", "Calls are accepted and processed when we're back.", "queued"],
]

/** Branded maintenance window page (no app shell). */
export default function MaintenancePage() {
  return (
    <div className="dot-grid flex min-h-dvh flex-col bg-background px-4 sm:px-10">
      <header className="flex h-[72px] shrink-0 items-center">
        <Wordmark />
      </header>
      <main id="main" className="mx-auto flex w-full max-w-[640px] flex-1 flex-col justify-center py-10">
        <PausedRouteArt className="h-auto w-full" />
        <p className="micro mt-8 text-faint-foreground">Scheduled maintenance</p>
        <h1 className="mt-2 text-[28px] leading-[34px] font-semibold tracking-[-0.02em] sm:text-[32px] sm:leading-[38px]">We&apos;re upgrading the network</h1>
        <p className="mt-2 max-w-[54ch] text-[14px] text-muted-foreground">
          Wayline is offline for a planned upgrade. Nothing you saved is affected, and vehicles already on the road keep their routes.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[var(--radius)] border bg-surface px-4 py-3 text-[13px] shadow-card">
          <span className="flex items-center gap-2">
            <Clock className="size-4 text-muted-foreground" /> Expected back by <span className="num font-semibold">04:00 ET</span>
          </span>
          <span aria-hidden className="text-faint-foreground">·</span>
          <span className="text-muted-foreground">
            Window <span className="num text-foreground">02:00–04:00 ET</span>, Sunday
          </span>
        </div>

        <section aria-labelledby="services" className="mt-6 rounded-[var(--radius)] border bg-surface shadow-card">
          <h2 id="services" className="border-b px-4 py-3 text-[15px] font-semibold">
            Service status
          </h2>
          <ul className="divide-y">
            {SERVICES.map(([name, note, state]) => (
              <li key={name} className="flex flex-col gap-1.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="min-w-0">
                  <p className="text-[13.5px] font-medium">{name}</p>
                  <p className="text-[12.5px] text-muted-foreground">{note}</p>
                </div>
                <Badge def={STATE[state]} live={false} />
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-6 flex flex-col gap-2 text-[13px] text-muted-foreground sm:flex-row sm:items-center sm:gap-5">
          <span>Urgent delivery issue?</span>
          <a href={`tel:${COMPANY.phone.replace(/[^\d+]/g, "")}`} className="flex min-h-11 items-center gap-1.5 font-medium text-signal-ink hover:underline sm:min-h-0">
            <Phone className="size-4" /> <span className="num">{COMPANY.phone}</span>
          </a>
          <a href={`mailto:${COMPANY.email}`} className="flex min-h-11 items-center gap-1.5 font-medium text-signal-ink hover:underline sm:min-h-0">
            <Mail className="size-4" /> {COMPANY.email}
          </a>
        </div>
        <p className="mt-8 text-[12.5px] text-faint-foreground">
          Already back? <Link href="/login" className="font-medium text-signal-ink hover:underline">Sign in</Link>
        </p>
      </main>
    </div>
  )
}
