"use client"

import * as React from "react"

import { CurrencyProvider } from "@/components/kit/currency-context"
import { AssistantSheet } from "@/components/shell/assistant-sheet"
import { ShellProvider } from "@/components/shell/shell-provider"
import { useWorkspace } from "@/hooks/use-workspace"
import { entities } from "@/lib/data/entities"
import { siteConfig } from "@/lib/site-config"
import { cn } from "@/lib/utils"

import { AppearanceControls } from "../../tokens/_components/appearance-controls"
import { ChartSections } from "./chart-sections"
import { FormSections } from "./form-sections"
import { KitBasics } from "./kit-basics"
import { TableSections } from "./table-sections"

/** A titled block of the showcase (not a card: the components inside bring their own). */
export function KitSection({
  id,
  title,
  description,
  children,
  className,
}: {
  id: string
  title: string
  description?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn("flex scroll-mt-6 flex-col gap-4", className)}>
      <header className="flex flex-col gap-0.5 border-b pb-3">
        <h2 id={`${id}-title`} className="text-h2">
          {title}
        </h2>
        {description && <p className="max-w-3xl text-small text-muted-foreground">{description}</p>}
      </header>
      {children}
    </section>
  )
}

const contents = [
  ["page", "Page anatomy"],
  ["kpis", "KPIs"],
  ["insights", "Insights"],
  ["lists", "Lists"],
  ["meters", "Meters"],
  ["forms", "Forms"],
  ["states", "States"],
  ["charts", "Charts"],
  ["chart-states", "Chart states"],
  ["tables", "Tables"],
] as const

function EntityPicker() {
  const { entityId, setEntity, currency } = useWorkspace()
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-caption text-muted-foreground">Entity (data book)</span>
      <div role="radiogroup" aria-label="Entity" className="inline-flex gap-0.5 rounded-[10px] bg-muted p-0.5">
        {entities.map((entity) => (
          <button
            key={entity.id}
            type="button"
            role="radio"
            aria-checked={entity.id === entityId}
            onClick={() => setEntity(entity.id)}
            className={cn(
              "h-7 rounded-lg px-2.5 text-caption whitespace-nowrap",
              entity.id === entityId ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {entity.shortName.replace(`${siteConfig.name} `, "")} · {entity.id === entityId ? currency : entity.currency}
          </button>
        ))}
      </div>
    </div>
  )
}

function WorkspaceCurrency({ children }: { children: React.ReactNode }) {
  const { currency } = useWorkspace()
  return <CurrencyProvider currency={currency}>{children}</CurrencyProvider>
}

/**
 * The kit page lives outside the app shell (like /dev/tokens), so it brings the two shell pieces its components talk
 * to: the ShellProvider (InsightCard's "Why?" opens Ask Meridian) and the entity's currency.
 */
export function KitShowcase() {
  return (
    <ShellProvider>
      <WorkspaceCurrency>
        <div className="min-h-svh p-2">
          <main className="rounded-2xl border bg-background shadow-xs dark:shadow-none">
            <div className="mx-auto flex max-w-content flex-col gap-10 px-4 py-6 md:px-6 md:py-8">
              <header className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <p className="text-caption text-muted-foreground">Development · {siteConfig.name} design system</p>
                  <h1 className="text-h1">Component kit</h1>
                  <p className="max-w-3xl text-small text-muted-foreground">
                    Every kit component, chart preset and the DataTable in their states, on the workspace&apos;s own data
                    (the same selectors the pages use). This page exists in development only; a production build answers
                    404.
                  </p>
                </div>
                <div className="flex flex-wrap items-end gap-x-6 gap-y-4 rounded-xl border bg-card p-card shadow-xs inset-shadow-highlight">
                  <AppearanceControls />
                  <EntityPicker />
                </div>
                <nav aria-label="On this page" className="flex flex-wrap gap-1.5">
                  {contents.map(([id, label]) => (
                    <a key={id} href={`#${id}`} className="rounded-full border bg-card px-3 py-1 text-caption text-foreground transition-colors hover:bg-accent">
                      {label}
                    </a>
                  ))}
                </nav>
              </header>

              <KitBasics />
              <FormSections />
              <ChartSections />
              <TableSections />
            </div>
          </main>
        </div>
        <AssistantSheet />
      </WorkspaceCurrency>
    </ShellProvider>
  )
}
