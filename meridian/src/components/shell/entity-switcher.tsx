"use client"

import { Check, ChevronsUpDown, Plus } from "lucide-react"
import { toast } from "sonner"

import { EntityLogo } from "@/components/kit/entity-logo"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar"
import { useWorkspace } from "@/hooks/use-workspace"
import { entities, entityById } from "@/lib/data/entities"
import { siteConfig } from "@/lib/site-config"

/**
 * Multi-entity switcher (§10.1): the org mark, the entity in view and its currency · fiscal year. Switching sets
 * `?entity=` and, with it, the currency every <Money> formats in.
 */
export function EntitySwitcher() {
  const { entityId, setEntity } = useWorkspace()
  const { isMobile, state } = useSidebar()
  const entity = entityById(entityId)

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="gap-2.5 data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <EntityLogo name={siteConfig.name} initials={siteConfig.name.charAt(0)} tone="brand" size="sm" />
              <span className="grid min-w-0 flex-1 text-left">
                <span className="truncate text-body-strong text-foreground">{entity.name}</span>
                <span className="truncate text-caption font-normal text-muted-foreground">
                  {entity.currency} · {entity.fiscalYear}
                </span>
              </span>
              {/* The visible name stays the accessible name (axe label-in-name); the action is added for screen readers. */}
              <span className="sr-only">. Switch entity</span>
              <ChevronsUpDown aria-hidden strokeWidth={1.75} className="ml-auto size-4 text-muted-foreground" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-64"
            side={isMobile || state === "expanded" ? "bottom" : "right"}
            align="start"
            sideOffset={6}
          >
            <DropdownMenuLabel className="text-caption text-muted-foreground">Entities</DropdownMenuLabel>
            {entities.map((option) => (
              <DropdownMenuItem key={option.id} onSelect={() => setEntity(option.id)} className="gap-2.5 py-2">
                <EntityLogo name={option.name} size="xs" />
                <span className="grid min-w-0 flex-1">
                  <span className="truncate text-body">{option.name}</span>
                  <span className="truncate text-caption text-muted-foreground">
                    {option.currency} · {option.country}
                  </span>
                </span>
                {option.id === entityId && (
                  <Check aria-label="Selected" strokeWidth={1.75} className="ml-auto size-4 text-primary" />
                )}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="gap-2.5 py-2 text-muted-foreground"
              onSelect={() =>
                toast("Add an entity", { description: "New entities come from your entity registry or ERP connection." })
              }
            >
              <span className="flex size-6 items-center justify-center rounded-md border border-dashed">
                <Plus aria-hidden strokeWidth={1.75} className="size-3.5" />
              </span>
              Add entity
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
