"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { Fragment, useEffect, useState } from "react"
import {
  ArrowLeftRight,
  Building,
  Check,
  ChevronRight,
  ClipboardList,
  Copy,
  FileInput,
  Moon,
  Package,
  PanelLeft,
  Palette,
  Plus,
  Route,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sun,
  Tags,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useShell } from "@/lib/shell-store"
import { useUi, useIsDark } from "@/lib/ui-store"
import { cn } from "@/lib/utils"
import { LiveIndicator } from "./live-indicator"
import { NotificationsBell } from "./notifications"
import { UserMenuContent, UserAvatar, useCurrentUser } from "./user-menu"
import { useCan } from "@/lib/settings"
import { SITE } from "@/lib/site"

export function Header() {
  const rail = useUi((s) => s.rail)
  const setRail = useUi((s) => s.setRail)
  const setMobileNav = useShell((s) => s.setMobileNav)
  const setPalette = useShell((s) => s.setPalette)
  const setCustomizer = useShell((s) => s.setCustomizer)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const el = document.getElementById("main")
    const on = () => setScrolled((el?.scrollTop ?? window.scrollY) > 4)
    window.addEventListener("scroll", on, { passive: true })
    el?.addEventListener("scroll", on, { passive: true })
    return () => {
      window.removeEventListener("scroll", on)
      el?.removeEventListener("scroll", on)
    }
  }, [])
  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b px-3 transition-[background-color,border-color] duration-200 sm:px-4",
        scrolled ? "glass border-border" : "border-transparent bg-background",
      )}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Toggle sidebar"
            onClick={() => (window.matchMedia("(min-width: 1024px)").matches ? setRail(!rail) : setMobileNav(true))}
          >
            <PanelLeft className="rtl:-scale-x-100" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          Toggle sidebar <Kbd>⌘B</Kbd>
        </TooltipContent>
      </Tooltip>
      <Breadcrumbs />
      <div className="ms-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setPalette(true)}
          className="group hidden h-9 w-[min(34vw,340px)] items-center gap-2 rounded-[10px] border bg-surface px-3 text-[13px] text-muted-foreground shadow-card transition-colors hover:border-border-strong hover:text-foreground md:flex"
        >
          <Search className="size-4" />
          <span className="truncate">Search orders, vehicles, SKUs…</span>
          <Kbd className="ms-auto">⌘K</Kbd>
        </button>
        <Button variant="ghost" size="icon-sm" className="md:hidden" aria-label="Search" onClick={() => setPalette(true)}>
          <Search />
        </Button>
        {SITE.buyUrl && (
          <Button asChild variant="outline" size="sm" className="hidden xl:inline-flex">
            <a href={SITE.buyUrl} target="_blank" rel="noopener">
              <ShoppingBag /> Get {SITE.name}
            </a>
          </Button>
        )}
        <LiveIndicator />
        <QuickCreate />
        <NotificationsBell />
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Theme customizer" onClick={() => setCustomizer(true)} className="hidden sm:inline-flex">
              <Palette />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Customize theme</TooltipContent>
        </Tooltip>
        <ModeToggle />
        <HeaderUser />
      </div>
    </header>
  )
}

function Breadcrumbs() {
  const crumbs = useShell((s) => s.crumbs)
  const [copied, setCopied] = useState(false)
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center text-[13px]">
      <ol className="flex min-w-0 items-center gap-1">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1
          return (
            <Fragment key={i}>
              {i > 0 && <ChevronRight aria-hidden className="size-3.5 shrink-0 text-faint-foreground rtl:-scale-x-100" />}
              <li className={cn("flex min-w-0 items-center gap-1", !last && "hidden sm:flex")}>
                {c.href && !last ? (
                  <Link href={c.href} className="truncate rounded px-1 text-muted-foreground hover:text-foreground">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current={last ? "page" : undefined} className={cn("truncate px-1 font-medium", c.copy && "num")}>
                    {c.label}
                  </span>
                )}
                {last && c.copy && (
                  <button
                    type="button"
                    aria-label={`Copy ${c.copy}`}
                    onClick={() => {
                      navigator.clipboard?.writeText(c.copy!)
                      setCopied(true)
                      setTimeout(() => setCopied(false), 1200)
                    }}
                    className="rounded p-1 text-faint-foreground hover:bg-accent hover:text-foreground"
                  >
                    {copied ? <Check className="size-3.5 text-success-fg" /> : <Copy className="size-3.5" />}
                  </button>
                )}
              </li>
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}

function QuickCreate() {
  const router = useRouter()
  const canOrder = useCan("Orders", "create")
  const canRoute = useCan("Routes", "create")
  const canPo = useCan("Purchase orders", "create")
  const canInv = useCan("Transfers", "create")
  const canProd = useCan("Products", "create")
  const canClient = useCan("Clients & suppliers", "create")
  const items = [
    { label: "Order", href: "/orders/new", icon: ClipboardList, key: "O", ok: canOrder },
    { label: "Shipment from order", href: "/shipments?create=1", icon: Package, key: "S", ok: canOrder },
    { label: "Route", href: "/routes/new", icon: Route, key: "R", ok: canRoute },
    { label: "Purchase order", href: "/purchase-orders/new", icon: FileInput, key: "P", ok: canPo },
    { label: "Transfer", href: "/stock-transfers/new", icon: ArrowLeftRight, key: "T", ok: canInv },
    { label: "Adjustment", href: "/stock-adjustments/new", icon: SlidersHorizontal, key: "A", ok: canInv },
    { label: "Product", href: "/products/new", icon: Tags, key: "K", ok: canProd },
    { label: "Client", href: "/clients/new", icon: Building, key: "C", ok: canClient },
  ]
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button size="icon-sm" aria-label="Quick create" className="rounded-[10px]">
              <Plus className="size-[18px]" strokeWidth={2.2} />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>Create</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="micro text-faint-foreground">Create</DropdownMenuLabel>
        {items.map((it, i) => (
          <Fragment key={it.href}>
            {i === 3 && <DropdownMenuSeparator />}
            <DropdownMenuItem disabled={!it.ok} onSelect={() => router.push(it.href)}>
              <it.icon /> {it.label}
              {!it.ok ? <span className="ms-auto text-[11px] text-faint-foreground">No access</span> : <DropdownMenuShortcut>{it.key}</DropdownMenuShortcut>}
            </DropdownMenuItem>
          </Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ModeToggle() {
  const dark = useIsDark()
  const setUi = useUi((s) => s.setUi)
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} onClick={() => setUi({ mode: dark ? "light" : "dark" })}>
          <Sun className="hidden dark:block" />
          <Moon className="dark:hidden" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {dark ? "Light mode" : "Night Ops"} <Kbd>⇧D</Kbd>
      </TooltipContent>
    </Tooltip>
  )
}

function HeaderUser() {
  const user = useCurrentUser()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label="Account menu" className="ms-1 rounded-full outline-offset-2">
          <UserAvatar name={user.name} hue={user.hue} size={30} />
        </button>
      </DropdownMenuTrigger>
      <UserMenuContent />
    </DropdownMenu>
  )
}
