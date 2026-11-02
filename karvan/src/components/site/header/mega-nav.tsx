"use client"

import { ChevronDown } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useCallback, useEffect, useRef, useState, type ComponentType, type KeyboardEvent } from "react"

import { IntentLink } from "@/components/site/intent-link"
import { createLoader, LazyIntl, shellSignal } from "@/components/site/lazy"
import { directionOf, type Locale } from "@/lib/i18n/locales"
import { useShellUi } from "@/stores/shell-ui"

export type MenuId = "destinations" | "tours" | "styles"
const MENUS: MenuId[] = ["destinations", "tours", "styles"]
const LINKS = [
  { id: "deals", href: "/deals" },
  { id: "plan", href: "/plan-a-trip" },
  { id: "journal", href: "/journal" },
] as const

/** The brief's 120 ms, so a pointer crossing the nav on its way somewhere doesn't throw a menu open. */
const OPEN_DELAY = 120
/** Long enough to cross the gap under the bar. */
const CLOSE_DELAY = 220
/** A click this soon after hover opened the menu means "yes, this one", not "close it" (docs/LESSONS.md, P3). */
const CLICK_GRACE = 500

const loader = createLoader("menus", () => import("./mega-panels").then((module) => module.MegaPanels as ComponentType<{ menu: MenuId; from: number; onNavigate: () => void }>))

const focusableIn = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLElement>("[data-mega-item]")).filter((node) => node.offsetParent !== null)

/** The next item in a direction, by where things actually are on screen. So columns, grids and RTL all work with one rule. */
function nearestIn(root: HTMLElement, from: HTMLElement, key: string) {
  const start = from.getBoundingClientRect()
  const [x, y] = [start.left + start.width / 2, start.top + start.height / 2]
  let best: HTMLElement | null = null
  let bestScore = Infinity
  for (const node of focusableIn(root)) {
    if (node === from) continue
    const box = node.getBoundingClientRect()
    const [nx, ny] = [box.left + box.width / 2, box.top + box.height / 2]
    const [dx, dy] = [nx - x, ny - y]
    const along = key === "ArrowRight" ? dx : key === "ArrowLeft" ? -dx : key === "ArrowDown" ? dy : -dy
    if (along <= 4) continue
    const across = key === "ArrowRight" || key === "ArrowLeft" ? Math.abs(dy) : Math.abs(dx)
    const score = along + across * 2.5
    if (score < bestScore) {
      bestScore = score
      best = node
    }
  }
  return best
}

/**
 * The primary nav and the one viewport its menus share (§7.1). A disclosure pattern, not `role="menu"`: this is site navigation,
 * so Tab still works, and the arrow keys are an addition. The panels and their strings arrive on first intent; the bar itself is
 * a few KB of first load.
 */
export function MegaNav() {
  const t = useTranslations("shell.nav")
  const locale = useLocale() as Locale
  const rtl = directionOf(locale) === "rtl"
  const rootRef = useRef<HTMLDivElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const openTimer = useRef(0)
  const closeTimer = useRef(0)
  const hoverOpenedAt = useRef(0)
  const focusOnOpen = useRef<"first" | "last" | null>(null)
  const [active, setActive] = useState<MenuId | null>(null)
  const [previous, setPrevious] = useState<MenuId | null>(null)
  const [loaded, setLoaded] = useState(() => loader.peek(locale))
  const consoleAway = useShellUi((state) => state.consoleAway)

  const ensureLoaded = useCallback(() => {
    if (loader.peek(locale)) {
      setLoaded(loader.peek(locale))
      return
    }
    shellSignal.start()
    loader
      .load(locale)
      .then((value) => setLoaded(value))
      .catch(() => shellSignal.failed())
      .finally(() => shellSignal.done())
  }, [locale])

  const clearTimers = () => {
    window.clearTimeout(openTimer.current)
    window.clearTimeout(closeTimer.current)
  }

  const open = useCallback(
    (menu: MenuId) => {
      ensureLoaded()
      setActive((current) => {
        if (current && current !== menu) setPrevious(current)
        return menu
      })
    },
    [ensureLoaded],
  )

  const close = useCallback((returnFocus = false) => {
    clearTimers()
    setActive((current) => {
      if (current && returnFocus) rootRef.current?.querySelector<HTMLElement>(`[data-menu-trigger="${current}"]`)?.focus()
      return null
    })
  }, [])

  // The header stays in view and turns solid while a menu is open; the panel closes when the page moves away from it.
  useEffect(() => {
    const header = rootRef.current?.closest("[data-site-header]")
    header?.toggleAttribute("data-menu-open", active !== null)
    if (!active) return
    const openedAt = window.scrollY
    const onScroll = () => {
      if (Math.abs(window.scrollY - openedAt) > 40) close()
    }
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return
      const wasInside = viewportRef.current?.contains(document.activeElement)
      close(Boolean(wasInside))
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation()
        close(true)
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    document.addEventListener("pointerdown", onPointerDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      window.removeEventListener("scroll", onScroll)
      document.removeEventListener("pointerdown", onPointerDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [active, close])

  // One height to animate from, one to animate to, whichever panel is inside.
  useEffect(() => {
    const viewport = viewportRef.current
    const panel = viewport?.querySelector<HTMLElement>("[data-mega-measure]")
    if (!viewport || !panel) return
    const observer = new ResizeObserver(() => viewport.style.setProperty("--mega-h", `${panel.offsetHeight}px`))
    observer.observe(panel)
    return () => observer.disconnect()
  }, [active, loaded])

  // Keyboard opening moves focus in, once the panel exists. The first open may still be waiting for its chunk.
  useEffect(() => {
    if (!active || !loaded || !focusOnOpen.current) return
    const where = focusOnOpen.current
    const raf = requestAnimationFrame(() => {
      const items = viewportRef.current ? focusableIn(viewportRef.current) : []
      const target = where === "first" ? items[0] : items[items.length - 1]
      if (target) {
        target.focus()
        focusOnOpen.current = null
      }
    })
    return () => cancelAnimationFrame(raf)
  }, [active, loaded])

  const triggers = () => Array.from(rootRef.current?.querySelectorAll<HTMLElement>("[data-nav-item]") ?? [])

  const onTriggerKey = (event: KeyboardEvent<HTMLElement>, menu?: MenuId) => {
    const next = rtl ? "ArrowLeft" : "ArrowRight"
    const prev = rtl ? "ArrowRight" : "ArrowLeft"
    const items = triggers()
    const index = items.indexOf(event.currentTarget)
    const move = (to: number) => {
      event.preventDefault()
      const target = items[(to + items.length) % items.length]
      target?.focus()
      const nextMenu = target?.getAttribute("data-menu-trigger") as MenuId | null
      if (active) {
        if (nextMenu) open(nextMenu)
        else close()
      }
    }
    if (event.key === next) move(index + 1)
    else if (event.key === prev) move(index - 1)
    else if (event.key === "Home") move(0)
    else if (event.key === "End") move(items.length - 1)
    else if (menu && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault()
      focusOnOpen.current = event.key === "ArrowDown" ? "first" : "last"
      open(menu)
      if (active === menu && viewportRef.current) {
        const list = focusableIn(viewportRef.current)
        ;(event.key === "ArrowDown" ? list[0] : list[list.length - 1])?.focus()
      }
    } else if (menu && event.key === "Tab" && !event.shiftKey && active === menu && viewportRef.current) {
      // Disclosure order: the panel comes right after its button, though it sits later in the DOM.
      const first = focusableIn(viewportRef.current)[0]
      if (first) {
        event.preventDefault()
        first.focus()
      }
    }
  }

  const onPanelKey = (event: KeyboardEvent<HTMLElement>) => {
    const viewport = viewportRef.current
    const current = document.activeElement as HTMLElement | null
    if (!viewport || !current || !viewport.contains(current)) return
    const items = focusableIn(viewport)
    const trigger = rootRef.current?.querySelector<HTMLElement>(`[data-menu-trigger="${active}"]`)
    if (event.key.startsWith("Arrow")) {
      event.preventDefault()
      nearestIn(viewport, current, event.key)?.focus()
    } else if (event.key === "Home") {
      event.preventDefault()
      items[0]?.focus()
    } else if (event.key === "End") {
      event.preventDefault()
      items[items.length - 1]?.focus()
    } else if (event.key === "Tab") {
      const index = items.indexOf(current)
      if (event.shiftKey && index === 0) {
        event.preventDefault()
        trigger?.focus()
      } else if (!event.shiftKey && index === items.length - 1) {
        // On to whatever follows this button in the bar, and the panel closes behind you.
        event.preventDefault()
        const bar = triggers()
        bar[bar.indexOf(trigger as HTMLElement) + 1]?.focus()
        close()
      }
    }
  }

  const direction = active && previous ? (MENUS.indexOf(active) > MENUS.indexOf(previous) ? 1 : -1) * (rtl ? -1 : 1) : 0

  return (
    <div
      ref={rootRef}
      onPointerLeave={(event) => {
        if (event.pointerType === "touch") return
        window.clearTimeout(openTimer.current)
        closeTimer.current = window.setTimeout(() => close(), CLOSE_DELAY)
      }}
      onPointerEnter={() => window.clearTimeout(closeTimer.current)}
      className="flex min-w-0 flex-1 items-center justify-center max-xl:hidden"
    >
      <nav aria-label={t("label")} data-away={consoleAway || undefined} className="flex items-center gap-0.5 transition-opacity duration-200 data-away:pointer-events-none data-away:opacity-0">
        {MENUS.map((menu) => (
          <button
            key={menu}
            type="button"
            data-nav-item
            data-menu-trigger={menu}
            aria-expanded={active === menu}
            aria-controls="mega-viewport"
            className="header-control ps-3 pe-2"
            onPointerEnter={(event) => {
              if (event.pointerType === "touch") return
              ensureLoaded()
              clearTimers()
              if (active) {
                if (active !== menu) hoverOpenedAt.current = performance.now()
                open(menu)
              } else {
                openTimer.current = window.setTimeout(() => {
                  hoverOpenedAt.current = performance.now()
                  open(menu)
                }, OPEN_DELAY)
              }
            }}
            onClick={() => {
              clearTimers()
              if (active === menu) {
                if (performance.now() - hoverOpenedAt.current > CLICK_GRACE) close()
              } else open(menu)
            }}
            onFocus={ensureLoaded}
            onKeyDown={(event) => onTriggerKey(event, menu)}
          >
            {t(menu)}
            <ChevronDown aria-hidden="true" className="header-caret" />
          </button>
        ))}
        {LINKS.map((link) => (
          <IntentLink
            key={link.id}
            href={link.href}
            data-nav-item
            className="header-control px-3"
            onPointerEnter={(event) => {
              if (event.pointerType === "touch") return
              clearTimers()
              if (active) closeTimer.current = window.setTimeout(() => close(), CLOSE_DELAY)
            }}
            onKeyDown={(event) => onTriggerKey(event)}
          >
            {t(link.id)}
          </IntentLink>
        ))}
      </nav>
      {active ? <div aria-hidden="true" className="mega-backdrop" onPointerDown={() => close()} /> : null}
      <div id="mega-viewport" ref={viewportRef} data-open={active ? "" : undefined} className="mega-viewport container-marketing" onKeyDown={onPanelKey} data-lenis-prevent="">
        <div className="mega-surface">
          {active ? (
            loaded ? (
              <LazyIntl messages={loaded.messages}>
                <div data-mega-measure="">
                  <loaded.Component menu={active} from={direction} onNavigate={() => close()} />
                </div>
              </LazyIntl>
            ) : (
              <div data-mega-measure="" className="grid min-h-80 grid-cols-4 gap-4 p-6">
                {Array.from({ length: 8 }, (_, index) => (
                  <div key={index} className="shine h-32 rounded-base" />
                ))}
              </div>
            )
          ) : null}
        </div>
      </div>
    </div>
  )
}
