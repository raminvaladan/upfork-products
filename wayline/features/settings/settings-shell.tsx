"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { ChevronDown, Lock } from "lucide-react"
import { cn } from "@/lib/utils"
import { Page, PageHeader } from "@/components/system/page"
import { InlineAlert } from "@/components/system/states"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { SETTINGS_SECTIONS, sectionFor } from "./sections"
import { useMounted, useSettingsAccess } from "./shared"

/** Settings frame: the section's title, a sticky sub-navigation (a collapsible list on phones) and the page. */
export function SettingsShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const section = sectionFor(pathname)
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [pathname])
  return (
    <Page>
      <PageHeader title={section.label} description={section.description} />
      <AccessNotice />
      <div className="grid gap-[var(--gutter)] lg:grid-cols-[208px_minmax(0,1fr)]">
        <Collapsible open={open} onOpenChange={setOpen} className="lg:hidden">
          <CollapsibleTrigger className="flex h-11 w-full items-center justify-between gap-3 rounded-[var(--radius)] border bg-surface px-4 text-[14px] font-medium shadow-card">
            <span className="flex items-center gap-2.5">
              <section.icon className="size-4 text-muted-foreground" />
              <span className="text-muted-foreground">Settings ·</span> {section.label}
            </span>
            <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-180")} />
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-2 overflow-hidden rounded-[var(--radius)] border bg-surface shadow-card">
            <SectionList pathname={pathname} />
          </CollapsibleContent>
        </Collapsible>
        <nav aria-label="Settings" className="hidden lg:block">
          <div className="sticky top-4">
            <SectionList pathname={pathname} />
          </div>
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </Page>
  )
}

function SectionList({ pathname }: { pathname: string }) {
  const current = sectionFor(pathname)
  return (
    <ul className="space-y-0.5 p-1.5 lg:p-0">
      {SETTINGS_SECTIONS.map((s) => {
        const active = s.id === current.id
        return (
          <li key={s.id}>
            <Link
              href={s.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-11 items-center gap-2.5 rounded-[10px] px-3 text-[13.5px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:h-9",
                active && "bg-accent font-medium text-foreground",
              )}
            >
              <s.icon className={cn("size-4", active && "text-signal-ink")} />
              {s.label}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** Read-only explanation for roles without the Settings write permission (client-only: the role lives in this browser). */
function AccessNotice() {
  const mounted = useMounted()
  const { canWrite, canRead, roleLabel } = useSettingsAccess()
  if (!mounted || canWrite) return null
  return (
    <InlineAlert
      tone="info"
      title={
        <span className="inline-flex items-center gap-1.5">
          <Lock className="size-3.5" /> Read-only — {roleLabel}s can&apos;t change settings
        </span>
      }
    >
      {canRead
        ? "You can review every setting, but controls stay disabled. Use “Sign in as…” in the user menu to switch to an admin."
        : `The ${roleLabel} role has no settings access in a real workspace; the demo shows them read-only. Use “Sign in as…” in the user menu to switch to an admin.`}
    </InlineAlert>
  )
}
