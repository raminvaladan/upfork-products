"use client"

import type { LucideIcon } from "lucide-react"

import { IntentLink } from "@/components/site/intent-link"
import { cn } from "@/lib/utils"

export type BottomTab = { id: string; label: string; Icon: LucideIcon; current: boolean } & ({ href: string; onSelect?: never; expanded?: never } | { href?: never; onSelect: () => void; expanded: boolean })

/**
 * The phone's tab bar: five places, glass on the page, the home indicator's inset below it. The site's dock shows it to members (§7.1);
 * My Karvan's shell shows its own five, the last of which opens a sheet (DECISIONS P6a.4). A tab is a link, or a button that opens something.
 */
export function BottomTabs({ label, tabs, className }: { label: string; tabs: readonly BottomTab[]; className?: string }) {
  const item = (current: boolean) => cn("bottom-tab flex h-16 flex-col items-center justify-center gap-1 px-0.5 text-[0.6875rem] leading-tight font-medium transition-colors duration-150", current ? "text-primary-text" : "text-muted-foreground")
  return (
    <nav aria-label={label} className={cn("glass border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)] shadow-none! md:hidden!", className)} data-bottom-tabs="">
      <ul className="grid grid-cols-5">
        {tabs.map(({ id, href, onSelect, expanded, Icon, label: name, current }) => (
          <li key={id} className="min-w-0">
            {href ? (
              <IntentLink href={href as never} aria-current={current ? "page" : undefined} className={item(current)} data-tab={id}>
                <Icon aria-hidden="true" className="size-5 shrink-0" />
                <span className="bottom-tab-label">{name}</span>
              </IntentLink>
            ) : (
              <button type="button" onClick={onSelect} aria-expanded={expanded} aria-haspopup="dialog" className={cn(item(current), "w-full")} data-tab={id}>
                <Icon aria-hidden="true" className="size-5 shrink-0" />
                <span className="bottom-tab-label">{name}</span>
              </button>
            )}
          </li>
        ))}
      </ul>
    </nav>
  )
}
