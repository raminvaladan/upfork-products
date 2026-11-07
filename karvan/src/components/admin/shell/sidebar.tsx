"use client"

import { ChevronDown, ChevronsLeft, ExternalLink, LifeBuoy, Search, Sparkles, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react"

import { Badge } from "@/components/site/header/header-utilities"
import { IntentLink } from "@/components/site/intent-link"
import { KarvanImage } from "@/components/media/karvan-image"
import { hrefFor } from "@/config/routes"
import { ADMIN_SIDEBAR, STORE_KEYS } from "@/config/theme"
import { useConsoleBadges } from "@/lib/api/console-hooks"
import type { Locale } from "@/lib/i18n/locales"
import { usePathname } from "@/lib/i18n/navigation"
import { createRail, createSidebarWidth } from "@/lib/shell/rail"
import { foldText } from "@/lib/site/text-search"
import { cn } from "@/lib/utils"

import { CONSOLE_NAV, labelKeyOf, routeMatches, type ConsoleNavItem } from "./nav"
import { UserCard, WorkspaceSwitcher } from "./sidebar-parts"

export const consoleRail = createRail({ attribute: "data-admin-rail", key: STORE_KEYS.adminRail, event: "karvan:admin-rail" })
export const consoleWidth = createSidebarWidth({ variable: "--admin-side-w", key: STORE_KEYS.adminWidth, event: "karvan:admin-width", ...ADMIN_SIDEBAR })

const isRtl = () => document.documentElement.dir === "rtl"

/** Rows a keyboard can reach in reading order: links and toggles that are drawn (a closed group's children aren't). */
function rowsIn(nav: HTMLElement) {
  return [...nav.querySelectorAll<HTMLElement>("[data-nav-row]")].filter((row) => row.offsetParent !== null && !row.closest("[data-nav-children][data-open='false']"))
}

function NavRow({ entry, path, open, onToggle, label, childLabel, badge, badgeLabel, folded }: { entry: ConsoleNavItem; path: string; open: boolean; onToggle: () => void; label: string; childLabel: (key: string) => string; badge: number; badgeLabel: string; folded: boolean }) {
  const t = useTranslations("admin.shell")
  const childrenId = useId()
  const current = routeMatches(entry.route, path) && !(entry.children ?? []).some((child) => routeMatches(child, path))
  const inside = (entry.children ?? []).some((child) => routeMatches(child, path))
  return (
    <li className="console-nav-item" data-nav-item={entry.id}>
      <div className="console-nav-line">
        <IntentLink href={hrefFor(entry.route) as never} aria-current={current ? "page" : undefined} className={cn("console-nav-link", inside && "is-inside")} data-nav-row="" data-nav-link={entry.route.id}>
          <entry.Icon aria-hidden="true" className="console-nav-icon" />
          <span className="console-nav-label">{label}</span>
          {badge > 0 ? (
            <span className="console-nav-badge" data-nav-badge={entry.badge}>
              <Badge count={badge} label={badgeLabel} />
            </span>
          ) : null}
          <span className="console-tip" aria-hidden="true">
            {label}
          </span>
        </IntentLink>
        {entry.children && !folded ? (
          <button type="button" className="console-nav-toggle" aria-expanded={open} aria-controls={childrenId} aria-label={t(open ? "closeGroup" : "openGroup", { name: label })} onClick={onToggle} data-nav-row="" data-nav-toggle={entry.id}>
            <ChevronDown aria-hidden="true" className="size-4" />
          </button>
        ) : null}
      </div>
      {entry.children && !folded ? (
        <div id={childrenId} className="console-nav-children" data-nav-children="" data-open={open ? "true" : "false"}>
          <ul className="min-h-0 overflow-hidden">
            {entry.children.map((child) => (
              <li key={child.id}>
                <IntentLink href={hrefFor(child) as never} tabIndex={open ? undefined : -1} aria-current={routeMatches(child, path) ? "page" : undefined} className="console-nav-sublink" data-nav-row="" data-nav-link={child.id}>
                  {childLabel(labelKeyOf(child))}
                </IntentLink>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </li>
  )
}

/** The resize handle on the sidebar's inner edge: a pointer drags it, arrows move it 16 px (the reading direction's way), Home and End go to the ends, a double press resets. */
function ResizeHandle() {
  const t = useTranslations("admin.shell")
  const width = consoleWidth.useWidth()
  const start = useRef<{ x: number; width: number } | null>(null)
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    start.current = { x: event.clientX, width }
    document.documentElement.setAttribute("data-admin-resizing", "")
  }
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!start.current) return
    const moved = (event.clientX - start.current.x) * (isRtl() ? -1 : 1)
    consoleWidth.setWidth(start.current.width + moved, false)
  }
  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!start.current) return
    const moved = (event.clientX - start.current.x) * (isRtl() ? -1 : 1)
    consoleWidth.setWidth(start.current.width + moved, true)
    start.current = null
    document.documentElement.removeAttribute("data-admin-resizing")
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 48 : 16
    const grow = isRtl() ? "ArrowLeft" : "ArrowRight"
    const shrink = isRtl() ? "ArrowRight" : "ArrowLeft"
    const next = event.key === grow ? width + step : event.key === shrink ? width - step : event.key === "Home" ? consoleWidth.min : event.key === "End" ? consoleWidth.max : null
    if (next === null) return
    event.preventDefault()
    consoleWidth.setWidth(next)
  }
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={t("resize")}
      aria-valuemin={consoleWidth.min}
      aria-valuemax={consoleWidth.max}
      aria-valuenow={width}
      aria-valuetext={t("resizeValue", { px: width })}
      tabIndex={0}
      className="console-resize"
      data-console-resize=""
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={() => consoleWidth.setWidth(consoleWidth.initial)}
      onKeyDown={onKeyDown}
    />
  )
}

/**
 * The console's sidebar (§10.1): the workspace, a search over the menu, the groups with their labels and counts, nested pages that open in
 * place, the live site and help at the foot, and who is signed in. Folds to icons from 1280 px (a rail is all a tablet has room for) and
 * remembers it; widens and narrows by its edge and remembers that. Both are drawn from <html> attributes the boot script sets.
 */
export function ConsoleSidebar({ inSheet = false, onNavigate }: { inSheet?: boolean; onNavigate?: () => void }) {
  const t = useTranslations("admin.shell")
  const tr = useTranslations("routes")
  const locale = useLocale() as Locale
  const path = usePathname()
  const railFolded = consoleRail.useRail()
  const folded = inSheet ? false : railFolded
  const { data: badges } = useConsoleBadges()
  const nav = useRef<HTMLElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState("")
  // A group with the current page inside starts open; a press toggles it.
  const [toggled, setToggled] = useState<Record<string, boolean>>({})
  const isOpen = (entry: ConsoleNavItem) => toggled[entry.id] ?? (entry.children ?? []).some((child) => routeMatches(child, path))

  const label = (key: string) => tr(key as never)
  const found = useMemo(() => {
    const words = foldText(query).split(" ").filter(Boolean)
    if (words.length === 0) return null
    const hit = (text: string) => words.every((word) => foldText(text).includes(word))
    return CONSOLE_NAV.map((group) => ({
      group,
      items: group.items.flatMap((entry) => {
        const own = hit(label(labelKeyOf(entry.route)))
        const children = (entry.children ?? []).filter((child) => hit(label(labelKeyOf(child))))
        return own || children.length > 0 ? [{ entry, children }] : []
      }),
    })).filter((row) => row.items.length > 0)
    // `label` reads the same strings every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, locale])

  const onNavKey = (event: KeyboardEvent<HTMLElement>) => {
    const box = nav.current
    if (!box) return
    const rows = rowsIn(box)
    const at = rows.indexOf(document.activeElement as HTMLElement)
    const move = (index: number) => {
      event.preventDefault()
      rows[Math.max(0, Math.min(rows.length - 1, index))]?.focus()
    }
    if (event.key === "ArrowDown") return move(at + 1)
    if (event.key === "ArrowUp") {
      if (at <= 0 && !folded) {
        event.preventDefault()
        search.current?.focus()
        return
      }
      return move(at - 1)
    }
    if (event.key === "Home") return move(0)
    if (event.key === "End") return move(rows.length - 1)
    // Into and out of a nested group: the arrow that points inward in the reading direction opens it (P3.19's rule for a bar).
    const inward = isRtl() ? "ArrowLeft" : "ArrowRight"
    const outward = isRtl() ? "ArrowRight" : "ArrowLeft"
    if (event.key !== inward && event.key !== outward) return
    const item = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>("[data-nav-item]")
    const id = item?.dataset.navItem
    const entry = CONSOLE_NAV.flatMap((group) => group.items).find((candidate) => candidate.id === id)
    if (!entry?.children) return
    event.preventDefault()
    const inChildren = Boolean((document.activeElement as HTMLElement).closest("[data-nav-children]"))
    if (event.key === inward && !inChildren) {
      if (!isOpen(entry)) setToggled((state) => ({ ...state, [entry.id]: true }))
      else item?.querySelector<HTMLElement>("[data-nav-children] [data-nav-row]")?.focus()
    } else if (event.key === outward) {
      if (inChildren) item?.querySelector<HTMLElement>("[data-nav-link]")?.focus()
      else setToggled((state) => ({ ...state, [entry.id]: false }))
    }
  }

  const groups = found ?? CONSOLE_NAV.map((group) => ({ group, items: group.items.map((entry) => ({ entry, children: entry.children ?? [] })) }))

  return (
    <aside className={cn("console-sidebar", inSheet && "is-sheet")} data-console-sidebar="" aria-label={t("sidebar")}>
      <div className="console-sidebar-head">
        <WorkspaceSwitcher folded={folded} />
      </div>
      {folded ? (
        <button
          type="button"
          className="console-nav-link console-search-rail"
          aria-label={t("searchMenu")}
          onClick={() => {
            consoleRail.setRail(false)
            requestAnimationFrame(() => search.current?.focus())
          }}
          data-console-search-rail=""
        >
          <Search aria-hidden="true" className="console-nav-icon" />
          <span className="console-tip" aria-hidden="true">
            {t("searchMenu")}
          </span>
        </button>
      ) : (
        <div className="console-menu-search">
          <Search aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <input
            ref={search}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" && nav.current) {
                event.preventDefault()
                rowsIn(nav.current)[0]?.focus()
              }
              if (event.key === "Escape" && query) {
                event.preventDefault()
                setQuery("")
              }
            }}
            placeholder={t("searchMenuPlaceholder")}
            aria-label={t("searchMenu")}
            aria-controls="console-nav"
            className="console-menu-input"
            data-console-menu-search=""
            enterKeyHint="go"
          />
          {query ? (
            <button type="button" aria-label={t("clearSearch")} onClick={() => setQuery("")} className="console-menu-clear">
              <X aria-hidden="true" className="size-3.5" />
            </button>
          ) : null}
        </div>
      )}
      <nav ref={nav} id="console-nav" aria-label={t("navLabel")} className="console-nav" onKeyDown={onNavKey} onClick={(event) => (event.target as HTMLElement).closest("a") && onNavigate?.()}>
        {found && found.length === 0 ? (
          <p className="console-nav-none" role="status" data-console-menu-none="">
            {t("searchMenuNone", { query: query.trim() })}
          </p>
        ) : null}
        {found ? (
          <p className="sr-only" role="status">
            {t("searchMenuFound", { count: found.reduce((sum, row) => sum + row.items.reduce((total, item) => total + 1 + item.children.length, 0), 0) })}
          </p>
        ) : null}
        {groups.map(({ group, items }) => (
          <section key={group.id} className="console-nav-group" aria-labelledby={`console-group-${group.id}`} data-nav-group={group.id}>
            <h2 id={`console-group-${group.id}`} className="console-nav-heading">
              {t(`groups.${group.id}`)}
            </h2>
            <ul>
              {items.map(({ entry, children }) => (
                <NavRow
                  key={entry.id}
                  entry={found ? { ...entry, children: children.length > 0 ? children : undefined } : entry}
                  path={path}
                  open={found ? true : isOpen(entry)}
                  onToggle={() => setToggled((state) => ({ ...state, [entry.id]: !isOpen(entry) }))}
                  label={label(labelKeyOf(entry.route))}
                  childLabel={label}
                  badge={entry.badge && badges ? badges[entry.badge] : 0}
                  badgeLabel={entry.badge && badges ? t(`badges.${entry.badge}`, { count: badges[entry.badge] }) : ""}
                  folded={folded}
                />
              ))}
            </ul>
          </section>
        ))}
      </nav>
      <div className="console-sidebar-foot">
        <LiveSiteCard folded={folded} />
        <div className="console-foot-links">
          <IntentLink href="/help" className="console-nav-link" data-console-help="">
            <LifeBuoy aria-hidden="true" className="console-nav-icon" />
            <span className="console-nav-label">{t("help")}</span>
            <span className="console-tip" aria-hidden="true">
              {t("help")}
            </span>
          </IntentLink>
          <WhatsNewButton />
        </div>
        <UserCard folded={folded} />
        {inSheet ? null : (
          <button type="button" className="console-nav-link console-fold" onClick={() => consoleRail.setRail(!folded)} aria-pressed={folded} aria-label={folded ? t("unfold") : t("fold")} data-console-fold="">
            <ChevronsLeft aria-hidden="true" className="console-nav-icon console-fold-icon" />
            <span className="console-nav-label">{t("fold")}</span>
            <kbd dir="ltr" className="console-kbd console-nav-label" aria-hidden="true">
              {"["}
            </kbd>
          </button>
        )}
      </div>
      {inSheet ? null : <ResizeHandle />}
    </aside>
  )
}

/** "View live site": the home page's own photograph as its thumbnail, opening the site in a new tab so the console stays where it was. */
function LiveSiteCard({ folded }: { folded: boolean }) {
  const t = useTranslations("admin.shell")
  if (folded)
    return (
      <a href="/" target="_blank" rel="noopener" className="console-nav-link" data-console-live="">
        <ExternalLink aria-hidden="true" className="console-nav-icon" />
        <span className="console-tip" aria-hidden="true">
          {t("liveSite")}
        </span>
        <span className="sr-only">{t("liveSiteNewTab")}</span>
      </a>
    )
  return (
    <a href="/" target="_blank" rel="noopener" className="console-live" data-console-live="">
      <KarvanImage id="hero-1" alt="" sizes="96px" ratio="16 / 10" className="console-live-thumb" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.8125rem] font-semibold">{t("liveSite")}</span>
        <span className="block truncate text-xs text-muted-foreground">{t("liveSiteBody")}</span>
      </span>
      <ExternalLink aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      <span className="sr-only">{t("newTab")}</span>
    </a>
  )
}

function WhatsNewButton() {
  const t = useTranslations("admin.shell")
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="console-nav-link" onClick={() => setOpen(true)} aria-haspopup="dialog" data-console-whats-new="">
        <Sparkles aria-hidden="true" className="console-nav-icon" />
        <span className="console-nav-label">{t("whatsNew")}</span>
        <span className="console-tip" aria-hidden="true">
          {t("whatsNew")}
        </span>
      </button>
      {open ? <WhatsNewDialogLazy open={open} onOpenChange={setOpen} /> : null}
    </>
  )
}

const WhatsNewDialogLazy = dynamic(() => import("./whats-new").then((module) => module.WhatsNewDialog), { ssr: false })
