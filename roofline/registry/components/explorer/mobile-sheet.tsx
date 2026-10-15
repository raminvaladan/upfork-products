"use client"

import { useEffect, useRef, type RefObject } from "react"
import { Drawer } from "vaul"
import useEmblaCarousel from "embla-carousel-react"
import { AnimatePresence, motion } from "motion/react"
import { Button } from "@/components/ui/button"
import { PEEK_H, useMapApi, useResults } from "./context"
import { formatPriceCompact } from "./lib/format"
import { typeMeta } from "./lib/meta"
import { useExplorer, useExplorerStore } from "./store"
import { HeartButton, Photo, Rating, StatusBadge } from "./parts"
import {
  ActiveFilters,
  AnimatedCount,
  FavouritesToggle,
  FiltersButton,
  LogoMark,
  QuickFilterChips,
  ResultsList,
  ThemeMenu,
  useContextTitle,
} from "./panel/listings-panel"
import { SearchCombobox } from "./panel/search-combobox"

/** The sheet is the window's height less TOP_GAP, so its last snap point (1) leaves the map's top edge in view. */
const TOP_GAP = 44
export const SNAPS: (number | string)[] = [`${PEEK_H + TOP_GAP}px`, 0.55, 1]

/** Phones: the map full screen with a bottom sheet (peek, half, full) and, after a marker tap, a swipeable card row. */
export function MobileSheet({
  container,
  dashboardHref,
  buyHref,
}: {
  container: RefObject<HTMLDivElement | null>
  dashboardHref: string
  buyHref: string
}) {
  const store = useExplorerStore()
  const snap = useExplorer((s) => s.sheetSnap ?? SNAPS[0])
  const selectedId = useExplorer((s) => s.selectedId)
  const brand = useExplorer((s) => s.brand)
  const results = useResults()
  const title = useContextTitle()
  const setSnap = (v: number | string | null) => store.getState().set({ sheetSnap: v ?? SNAPS[0] })

  useEffect(() => {
    if (selectedId) store.getState().set({ sheetSnap: SNAPS[0] })
  }, [selectedId, store])

  return (
    <>
      <Drawer.Root
        open
        modal={false}
        dismissible={false}
        snapPoints={SNAPS}
        activeSnapPoint={snap}
        setActiveSnapPoint={setSnap}
        container={container.current}
        noBodyStyles
      >
        <Drawer.Portal container={container.current}>
          <Drawer.Content
            aria-describedby={undefined}
            style={{ height: `calc(100dvh - ${TOP_GAP}px)` }}
            className="fixed inset-x-0 bottom-0 z-30 flex flex-col rounded-t-3xl border-t border-border/60 bg-card text-card-foreground shadow-[0_-12px_40px_-12px_rgb(0_0_0/0.25)] outline-none"
          >
            <Drawer.Handle className="!mx-auto !mt-2.5 !mb-1.5 !h-1.5 !w-10 !rounded-full !bg-muted-foreground/30" />
            <Drawer.Title className="sr-only">{brand} listings</Drawer.Title>
            <div className="flex shrink-0 items-center gap-2 px-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{title}</p>
                <p className="text-sm text-muted-foreground">
                  <AnimatedCount value={results.length} className="text-foreground" /> {results.length === 1 ? "property" : "properties"}
                </p>
              </div>
              <FavouritesToggle />
              <FiltersButton />
            </div>
            <div className="shrink-0 px-4 pt-3 pb-3" onFocusCapture={() => setSnap(SNAPS[2])}>
              <SearchCombobox onPick={() => setSnap(SNAPS[1])} />
            </div>
            <QuickFilterChips />
            <ActiveFilters />
            <ResultsList className="pb-[env(safe-area-inset-bottom)]" />
            <footer className="flex h-14 shrink-0 items-center gap-2 border-t border-border/60 px-4 pb-[env(safe-area-inset-bottom)]">
              <LogoMark className="size-6" />
              <a href="https://mapcn.dev" target="_blank" rel="noreferrer" className="truncate text-xs text-muted-foreground">
                Map powered by <span className="font-medium text-foreground">mapcn</span>
              </a>
              <div className="ml-auto flex items-center gap-1">
                <ThemeMenu />
                <Button asChild variant="outline" size="sm" className="h-8 rounded-full px-2.5 text-xs">
                  <a href={dashboardHref}>Agent Dashboard</a>
                </Button>
                <Button asChild size="sm" className="h-8 rounded-full px-2.5 text-xs">
                  <a href={buyHref}>Buy Now</a>
                </Button>
              </div>
            </footer>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
      <AnimatePresence>{selectedId && <CardCarousel key="cards" />}</AnimatePresence>
    </>
  )
}

/** The card row after a marker tap: swiping moves the selection (and the map); tapping a marker scrolls to its card. */
function CardCarousel() {
  const store = useExplorerStore()
  const api = useMapApi()
  const results = useResults()
  const selectedId = useExplorer((s) => s.selectedId)
  const [ref, embla] = useEmblaCarousel({ align: "center", containScroll: false })
  const fromSwipe = useRef(false)

  useEffect(() => {
    if (!embla) return
    const onSelect = () => {
      const p = results[embla.selectedScrollSnap()]
      if (!p || p.id === store.getState().selectedId) return
      fromSwipe.current = true
      store.getState().select(p.id)
      api.panTo(p.coordinates)
    }
    embla.on("select", onSelect)
    return () => {
      embla.off("select", onSelect)
    }
  }, [embla, results, store, api])

  useEffect(() => {
    if (!embla || !selectedId) return
    if (fromSwipe.current) {
      fromSwipe.current = false
      return
    }
    const i = results.findIndex((r) => r.id === selectedId)
    if (i >= 0 && i !== embla.selectedScrollSnap()) embla.scrollTo(i, true)
  }, [embla, selectedId, results])

  return (
    <motion.div
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 40, opacity: 0 }}
      transition={{ type: "spring", stiffness: 380, damping: 34 }}
      className="absolute inset-x-0 z-[35]"
      style={{ bottom: PEEK_H + 12 }}
    >
      <div ref={ref} className="overflow-hidden" aria-roledescription="carousel" aria-label="Selected properties">
        <div className="flex touch-pan-y">
          {results.map((p) => (
            <div key={p.id} className="min-w-0 flex-[0_0_86%] px-1.5" aria-roledescription="slide">
              <button
                type="button"
                onClick={() => store.getState().openDetail(p.id)}
                className="flex h-28 w-full overflow-hidden rounded-2xl border border-border/60 bg-card text-left shadow-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={`${p.name}, ${typeMeta[p.type].label}, ${formatPriceCompact(p.price)} a month. Open details`}
              >
                <span className="relative w-28 shrink-0" aria-hidden>
                  <Photo photo={p.photos[0]} alt="" sizes="112px" className="size-full" />
                  <StatusBadge property={p} className="absolute bottom-1.5 left-1.5 h-5 px-1.5 text-[10px]" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col justify-between p-3" aria-hidden>
                  <span className="line-clamp-2 text-sm leading-snug font-semibold">{p.name}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {p.neighbourhood}, {p.city}
                  </span>
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold tabular-nums">
                      {formatPriceCompact(p.price)}
                      <span className="font-sans text-xs font-normal text-muted-foreground">/mo</span>
                    </span>
                    <Rating rating={p.rating} className="text-xs" />
                  </span>
                </span>
              </button>
              <div className="pointer-events-none relative">
                <div className="pointer-events-auto absolute -top-[6.5rem] right-2">
                  <HeartButton property={p} className="size-8" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}
