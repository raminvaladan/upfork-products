"use client"

import * as maplibregl from "maplibre-gl"
import Supercluster from "supercluster"
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { useReducedMotion } from "motion/react"
import { useShallow } from "zustand/react/shallow"
import { toast } from "sonner"
import type { Bounds, LngLat, Property, PropertyType } from "../types"
import { fitPadding, MapApiRegisterContext, panelsPadding, useResults, type MapApi } from "../context"
import { useExplorer, useExplorerStore } from "../store"
import { basemaps } from "./basemaps"
import { cssColor, MapView, useDocumentTheme, useMap } from "./map"
import { ClusterMarker, PointMarker, SpiderMarker, UserLocation, type Offset, type TypeCounts } from "./markers"
import { MapFailure, MapOverlays } from "./map-controls"

type PointProps = { id: string; type: PropertyType }
type ClusterProps = TypeCounts & { minPrice: number }

/** Below this zoom points are 32px circles; from it they are price pills. */
export const PILL_ZOOM = 11
const CLUSTER_MAX_ZOOM = 18
const PROPERTY_ZOOM = 15
const CITY_ZOOM = 11
const EASE = (t: number) => 1 - Math.pow(1 - t, 3)

export function ExplorerMap({ stadiaApiKey }: { stadiaApiKey?: string }) {
  const store = useExplorerStore()
  const theme = useDocumentTheme()
  const styleId = useExplorer((s) => s.mapStyle)
  const failed = useExplorer((s) => s.mapFailed)
  const [attempt, setAttempt] = useState(0)
  const maps = useMemo(() => basemaps(stadiaApiKey), [stadiaApiKey])
  const results = useResults()
  // The first frame is already framed: a shared camera, the open property, or every result clear of the panels.
  const [initial] = useState((): Partial<maplibregl.MapOptions> => {
    const s = store.getState()
    if (s.camera) return { center: s.camera.center, zoom: s.camera.zoom }
    const open = s.detailId ? s.byId.get(s.detailId) : undefined
    const list = open ? [open] : results.length ? results : s.properties
    if (list.length === 1) return { center: list[0].coordinates, zoom: PROPERTY_ZOOM - 1 }
    return {
      bounds: boundsOf(list),
      fitBoundsOptions: { padding: fitPadding(panelsPadding(s), window.innerWidth, window.innerHeight), maxZoom: 13.5 },
    }
  })

  if (failed)
    return (
      <MapFailure
        onRetry={() => {
          store.getState().set({ mapFailed: false, mapStyle: "default" })
          setAttempt((n) => n + 1)
        }}
      />
    )

  return (
    <MapView
      key={attempt}
      className="absolute inset-0"
      mapStyle={maps[styleId].url[theme]}
      options={{
        ...initial,
        minZoom: 0,
        maxZoom: 19,
        maxPitch: 65,
        renderWorldCopies: true,
        dragRotate: true,
        touchPitch: false,
      }}
      onFail={() => store.getState().set({ mapFailed: true })}
    >
      <ExplorerLayers maps={maps} theme={theme} />
    </MapView>
  )
}

type Drawn = { key: string; lngLat: LngLat; leaves: string[] }

function ownerOf(items: Drawn[]) {
  const owner = new Map<string, LngLat>()
  for (const item of items) for (const id of item.leaves) owner.set(id, item.lngLat)
  return owner
}

function originsFor(items: Drawn[], owner: Map<string, LngLat>, map: maplibregl.Map) {
  const out = new Map<string, Offset>()
  for (const item of items) {
    const from = owner.get(item.leaves[0])
    if (!from || (from[0] === item.lngLat[0] && from[1] === item.lngLat[1])) continue
    const a = map.project(from)
    const b = map.project(item.lngLat)
    if (Math.hypot(a.x - b.x, a.y - b.y) < 300) out.set(item.key, { x: a.x - b.x, y: a.y - b.y })
  }
  return out
}

function boundsOf(list: { coordinates: LngLat }[]): maplibregl.LngLatBounds {
  const b = new maplibregl.LngLatBounds(list[0].coordinates, list[0].coordinates)
  for (const p of list) b.extend(p.coordinates)
  return b
}

function ExplorerLayers({ maps, theme }: { maps: ReturnType<typeof basemaps>; theme: "light" | "dark" }) {
  const map = useMap()
  const store = useExplorerStore()
  const results = useResults()
  const register = useContext(MapApiRegisterContext)
  const reduce = useReducedMotion() ?? false
  const styleId = useExplorer((s) => s.mapStyle)
  const userLocation = useExplorer((s) => s.userLocation)
  const layout = useExplorer((s) => s.layout)
  // `loaded`: the style is in, so the camera can move. `ready`: the first tiles are in too (the spinner stops).
  const [loaded, setLoaded] = useState(() => map.loaded())
  const [ready, setReady] = useState(false)
  const [view, setView] = useState(() => ({ zoom: map.getZoom(), bounds: map.getBounds() }))
  const [loading, setLoading] = useState(false)
  const [supports3d, setSupports3d] = useState(false)
  const [buildings, setBuildings] = useState(false)
  const [hoverCluster, setHoverCluster] = useState<string | null>(null)
  const [spiderState, setSpider] = useState<{ key: string; lngLat: LngLat; ids: string[]; at: string } | null>(null)
  const skipFit = useRef(false)
  const reduceRef = useRef(reduce)
  const currentResults = useRef(results)
  useEffect(() => {
    reduceRef.current = reduce
    currentResults.current = results
  })
  const padding = useCallback(() => panelsPadding(store.getState()), [store])
  const duration = (ms: number) => (reduceRef.current ? 0 : ms)

  /* ── the API the panels call ── */
  const api: MapApi = useMemo(() => {
    const flyTo = (center: LngLat, zoom: number) => {
      const opts = { center, zoom, padding: padding(), bearing: map.getBearing() }
      if (reduceRef.current) map.jumpTo(opts)
      else map.flyTo({ ...opts, duration: 1300, curve: 1.5, essential: true })
    }
    return {
      flyTo,
      panTo: (center) => {
        const opts = { center, padding: padding() }
        if (reduceRef.current) map.jumpTo(opts)
        else map.easeTo({ ...opts, duration: 600, easing: EASE })
      },
      fitResults: (list, opts) => {
        const items = list ?? currentResults.current
        if (!items?.length) return
        if (items.length === 1) return flyTo(items[0].coordinates, PROPERTY_ZOOM - 1)
        const el = map.getContainer()
        map.fitBounds(boundsOf(items), {
          padding: fitPadding(padding(), el.clientWidth, el.clientHeight),
          maxZoom: 13.5,
          duration: opts?.instant || reduceRef.current ? 0 : 900,
          easing: EASE,
        })
      },
      flyToProperty: (id, opts) => {
        const p = store.getState().byId.get(id)
        if (!p) return
        setSpider((s) => (s && !s.ids.includes(id) ? null : s))
        flyTo(p.coordinates, Math.max(opts?.zoom ?? PROPERTY_ZOOM, Math.min(map.getZoom(), 17)))
      },
      flyToCity: (city, neighbourhood) => {
        const list = store.getState().properties.filter((p) => p.city === city && (!neighbourhood || p.neighbourhood === neighbourhood))
        if (!list.length) return
        skipFit.current = true
        if (neighbourhood) return flyTo(boundsOf(list).getCenter().toArray() as LngLat, 13.5)
        flyTo(boundsOf(list).getCenter().toArray() as LngLat, CITY_ZOOM)
      },
      zoomIn: () => map.zoomIn({ duration: duration(250) }),
      zoomOut: () => map.zoomOut({ duration: duration(250) }),
      resetNorth: () => map.easeTo({ bearing: 0, pitch: 0, duration: duration(500) }),
      locate: () => {
        if (!("geolocation" in navigator)) return void toast.error("Location isn't available in this browser")
        const id = toast.loading("Finding your location…")
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const here: LngLat = [pos.coords.longitude, pos.coords.latitude]
            store.getState().set({ userLocation: here })
            flyTo(here, 12)
            toast.success("Showing where you are", {
              id,
              description: "Sort the results by how far they are from you?",
              action: { label: "Sort by distance", onClick: () => store.getState().setFilters({ sortBy: "distance" }) },
            })
          },
          (err) =>
            toast.error("We couldn't get your location", {
              id,
              description:
                err.code === err.PERMISSION_DENIED ? "Location access is blocked for this page." : "Please try again in a moment.",
            }),
          { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
        )
      },
      visibleBounds: () => {
        const pad = padding()
        const el = map.getContainer()
        const nw = map.unproject([pad.left, pad.top])
        const se = map.unproject([el.clientWidth - pad.right, el.clientHeight - pad.bottom])
        return [nw.lng, se.lat, se.lng, nw.lat] as Bounds
      },
    }
  }, [map, store, padding])

  useEffect(() => {
    register?.(api)
    return () => register?.(null)
  }, [api, register])

  /* ── map events ── */
  useEffect(() => {
    let frame = 0
    let lastZoomStep = Math.floor(map.getZoom())
    const sync = () => setView({ zoom: map.getZoom(), bounds: map.getBounds() })
    const onZoom = () => {
      const step = Math.floor(map.getZoom())
      if (step === lastZoomStep) return
      lastZoomStep = step
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(sync)
    }
    const onMoveEnd = (e: maplibregl.MapLibreEvent<MouseEvent | TouchEvent | WheelEvent | undefined>) => {
      sync()
      const c = map.getCenter()
      const s = store.getState()
      s.set({ camera: { center: [c.lng, c.lat], zoom: map.getZoom() } })
      if (!e.originalEvent) return
      if (s.searchAsMove) s.setFilters({ area: api.visibleBounds(), city: null, neighbourhood: null })
      else s.set({ mapMoved: true })
    }
    const onClick = (e: maplibregl.MapMouseEvent) => {
      if ((e.originalEvent.target as Element | null)?.closest?.(".maplibregl-marker")) return
      setSpider(null)
      if (store.getState().layout === "mobile") store.getState().select(null)
    }
    let loadingTimer = 0
    const onDataLoading = () => {
      window.clearTimeout(loadingTimer)
      loadingTimer = window.setTimeout(() => setLoading(!map.areTilesLoaded()), 350)
    }
    const onIdle = () => {
      window.clearTimeout(loadingTimer)
      setLoading(false)
    }
    map.on("zoom", onZoom)
    map.on("moveend", onMoveEnd)
    map.on("click", onClick)
    map.on("dataloading", onDataLoading)
    map.on("idle", onIdle)
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(loadingTimer)
      map.off("zoom", onZoom)
      map.off("moveend", onMoveEnd)
      map.off("click", onClick)
      map.off("dataloading", onDataLoading)
      map.off("idle", onIdle)
    }
  }, [map, store, api])

  /* ── style: watchdog, fallback, 3D support ── */
  const styleUrl = maps[styleId].url[theme]
  useEffect(() => {
    let settled = false
    let errors = 0
    const fail = () => {
      if (settled) return
      settled = true
      if (styleId === "default") {
        store.getState().set({ mapFailed: true })
        return
      }
      store.getState().set({ mapStyle: "default" })
      toast.warning(`${maps[styleId].label} didn't load, so the map is back on Default`, {
        description: "Its tiles failed or took too long. You can try it again from Map style.",
      })
    }
    const hasStyle = () => {
      try {
        return (map.getStyle()?.layers?.length ?? 0) > 0
      } catch {
        return false
      }
    }
    // Default only fails when its style never arrives; another style also when, after about 6 s, not one of its
    // tiles has arrived (a slow style that is filling in keeps going, with the loading bar showing).
    let tiles = 0
    const onData = (e: { dataType: string; tile?: unknown }) => {
      if (e.dataType === "source" && e.tile) tiles += 1
    }
    map.on("data", onData)
    const timer = window.setTimeout(
      () => {
        if (!hasStyle() || (styleId !== "default" && tiles === 0)) fail()
      },
      styleId === "default" ? 20000 : 6000,
    )
    const onError = (e: maplibregl.ErrorEvent & { sourceId?: string }) => {
      const error = e.error as (Error & { status?: number }) | undefined
      // Requests cancelled by a style or theme switch are not failures.
      if (!error || error.name === "AbortError" || /abort/i.test(error.message ?? "")) return
      errors += 1
      if (styleId !== "default" && (!e.sourceId || errors >= 6)) fail()
    }
    const onIdle = () => {
      if (!settled && map.isStyleLoaded()) {
        settled = true
        window.clearTimeout(timer)
        setReady(true)
      }
    }
    map.on("error", onError)
    map.on("idle", onIdle)
    return () => {
      window.clearTimeout(timer)
      map.off("data", onData)
      map.off("error", onError)
      map.off("idle", onIdle)
    }
  }, [map, store, styleUrl, styleId, maps])

  useEffect(() => {
    const onStyle = () => {
      const layers = map.getStyle().layers ?? []
      const building = layers.find((l) => "source-layer" in l && l["source-layer"] === "building")
      setSupports3d(Boolean(building))
      if (!building) setBuildings(false)
    }
    map.on("style.load", onStyle)
    if (map.isStyleLoaded()) onStyle()
    return () => {
      map.off("style.load", onStyle)
    }
  }, [map])

  useEffect(() => {
    const id = "rl-3d-buildings"
    const apply = () => {
      if (!map.isStyleLoaded()) return
      if (map.getLayer(id)) map.removeLayer(id)
      if (!buildings) return
      const layers = map.getStyle().layers ?? []
      const building = layers.find((l) => "source-layer" in l && l["source-layer"] === "building") as
        maplibregl.FillLayerSpecification | undefined
      if (!building) return
      const firstLabel = layers.find((l) => l.type === "symbol")?.id
      const dark = theme === "dark"
      map.addLayer(
        {
          id,
          type: "fill-extrusion",
          source: building.source,
          "source-layer": "building",
          minzoom: 14.5,
          paint: {
            "fill-extrusion-color": cssColor(dark ? "--secondary" : "--muted-foreground"),
            "fill-extrusion-opacity": dark ? 0.9 : 0.35,
            "fill-extrusion-height": [
              "interpolate",
              ["linear"],
              ["zoom"],
              14.5,
              0,
              15.5,
              ["coalesce", ["get", "render_height"], ["get", "height"], 14],
            ],
            "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], ["get", "min_height"], 0],
          },
        },
        firstLabel,
      )
    }
    apply()
    map.on("style.load", apply)
    return () => {
      map.off("style.load", apply)
    }
  }, [map, buildings, theme])

  // Right after a style switch, labels still being laid out for the old style can ask the new style's glyph server for
  // the old style's fonts (404s in the console). Those requests go back to the server that has the fonts.
  useEffect(() => {
    let servers: { url: string; fonts: Set<string> }[] = []
    const remember = () => {
      const style = map.getStyle()
      if (!style?.glyphs) return
      const fonts = new Set<string>()
      for (const layer of style.layers ?? []) {
        const font = (layer as { layout?: { "text-font"?: unknown } }).layout?.["text-font"]
        if (Array.isArray(font) && font.every((f) => typeof f === "string")) fonts.add(font.join(","))
      }
      servers = [{ url: style.glyphs, fonts }, ...servers.filter((g) => g.url !== style.glyphs)].slice(0, 3)
    }
    map.on("style.load", remember)
    if (map.isStyleLoaded()) remember()
    map.setTransformRequest((url, type) => {
      if (type !== "Glyphs" || servers.length < 2) return { url }
      const m = /\/([^/]+)\/(\d+-\d+)\.pbf/.exec(url)
      const stack = m && decodeURIComponent(m[1])
      if (!m || !stack || servers[0].fonts.has(stack)) return { url }
      const owner = servers.find((g) => g.fonts.has(stack))
      return { url: owner ? owner.url.replace("{fontstack}", m[1]).replace("{range}", m[2]) : url }
    })
    return () => {
      map.off("style.load", remember)
    }
  }, [map])

  const toggle3d = () => {
    const next = !buildings
    setBuildings(next)
    map.easeTo({
      pitch: next ? 55 : 0,
      zoom: next ? Math.max(map.getZoom(), 15.5) : map.getZoom(),
      padding: padding(),
      duration: duration(900),
    })
  }

  useEffect(() => {
    if (loaded) return
    const onLoad = () => setLoaded(true)
    map.once("load", onLoad)
    return () => {
      map.off("load", onLoad)
    }
  }, [map, loaded])

  /* ── keep the view centred in the visible area when panels open, close or resize ── */
  const pad = useExplorer(useShallow((s) => panelsPadding(s)))
  const lastPad = useRef<typeof pad | null>(null)
  useEffect(() => {
    if (!loaded) return
    const first = lastPad.current === null
    lastPad.current = pad
    // The first fit sets the padding itself; an animation here would fight it.
    if (first || map.isMoving()) return
    map.easeTo({ padding: pad, duration: reduceRef.current ? 0 : 450, easing: EASE })
  }, [map, loaded, pad])

  /* ── until someone moves the map, a resized container (a page settling, a window drag) is framed again ── */
  const [sharedCamera] = useState(() => Boolean(store.getState().camera))
  useEffect(() => {
    if (sharedCamera) return
    let touched = false
    let timer = 0
    const onMoveStart = (e: { originalEvent?: unknown }) => {
      if (e.originalEvent) touched = true
    }
    const onResize = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        const s = store.getState()
        if (!touched && !s.detailId && !s.selectedId && !s.filters.area) api.fitResults(undefined, { instant: true })
      }, 200)
    }
    map.on("movestart", onMoveStart)
    map.on("resize", onResize)
    return () => {
      window.clearTimeout(timer)
      map.off("movestart", onMoveStart)
      map.off("resize", onResize)
    }
  }, [map, store, api, sharedCamera])

  /* ── fit to results on load and whenever the result set changes ── */
  const resultKey = useMemo(
    () =>
      results
        .map((r) => r.id)
        .sort()
        .join(","),
    [results],
  )
  const areaRef = useRef(store.getState().filters.area)
  const firstFit = useRef(true)
  useEffect(() => {
    if (!loaded) return
    const area = store.getState().filters.area
    if (firstFit.current) {
      // The map opened framed on the results (see ExplorerMap); an open property also gets its padding.
      firstFit.current = false
      areaRef.current = area
      const open = store.getState().detailId
      if (open) api.flyToProperty(open)
      return
    }
    if (area !== areaRef.current) {
      areaRef.current = area
      return
    }
    if (skipFit.current) {
      skipFit.current = false
      return
    }
    const t = window.setTimeout(() => api.fitResults(), 280)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, resultKey])

  /* ── clustering ── */
  const index = useMemo(() => {
    const sc = new Supercluster<PointProps, ClusterProps>({
      radius: 68,
      maxZoom: CLUSTER_MAX_ZOOM,
      map: (p) => {
        const price = store.getState().byId.get(p.id)?.price ?? 0
        return {
          apartment: +(p.type === "apartment"),
          villa: +(p.type === "villa"),
          studio: +(p.type === "studio"),
          commercial: +(p.type === "commercial"),
          minPrice: price,
        }
      },
      reduce: (acc, p) => {
        acc.apartment += p.apartment
        acc.villa += p.villa
        acc.studio += p.studio
        acc.commercial += p.commercial
        acc.minPrice = Math.min(acc.minPrice, p.minPrice)
      },
    })
    sc.load(
      results.map((p) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: p.coordinates },
        properties: { id: p.id, type: p.type },
      })),
    )
    return sc
  }, [results, store])

  const zoomStep = Math.min(Math.floor(view.zoom), CLUSTER_MAX_ZOOM)
  const pill = view.zoom >= PILL_ZOOM
  const items = useMemo(() => {
    const b = view.bounds
    const w = b.getEast() - b.getWest()
    const h = b.getNorth() - b.getSouth()
    const bbox: [number, number, number, number] =
      w >= 300
        ? [-180, -85, 180, 85]
        : [b.getWest() - w * 0.4, Math.max(-85, b.getSouth() - h * 0.4), b.getEast() + w * 0.4, Math.min(85, b.getNorth() + h * 0.4)]
    const features = index.getClusters(bbox, zoomStep)
    return features.map((f) => {
      const lngLat = f.geometry.coordinates as LngLat
      if ("cluster" in f.properties && f.properties.cluster) {
        const cid = f.properties.cluster_id
        const leaves = index.getLeaves(cid, Infinity).map((l) => (l.properties as PointProps).id)
        const coords = index.getLeaves(cid, Infinity).map((l) => l.geometry.coordinates.join())
        const stacked = new Set(coords).size === 1
        return {
          kind: "cluster" as const,
          key: `c-${cid}`,
          lngLat,
          leaves,
          stacked,
          props: f.properties as unknown as ClusterProps & { point_count: number },
          cid,
        }
      }
      const id = (f.properties as PointProps).id
      return { kind: "point" as const, key: `p-${id}`, lngLat, leaves: [id], id }
    })
  }, [index, zoomStep, view.bounds])

  // Where each listing was drawn last time, so new clusters and points grow out of their old cluster.
  const [drawn, setDrawn] = useState(() => ({ items, owner: ownerOf(items), origins: new Map<string, Offset>() }))
  let origins = drawn.origins
  if (drawn.items !== items) {
    const next = { items, owner: ownerOf(items), origins: originsFor(items, drawn.owner, map) }
    setDrawn(next)
    origins = next.origins
  }

  const spiderAt = `${zoomStep}|${resultKey}`
  const spider = spiderState?.at === spiderAt ? spiderState : null

  const hover = useCallback((id: string | null) => store.getState().hover(id, "map"), [store])
  const activate = useCallback(
    (id: string) => {
      const s = store.getState()
      if (s.layout === "mobile") {
        s.select(id)
        api.flyToProperty(id, { zoom: Math.max(map.getZoom(), 13) })
        return
      }
      s.openDetail(id)
      api.flyToProperty(id)
    },
    [store, api, map],
  )

  const expandCluster = (item: Extract<(typeof items)[number], { kind: "cluster" }>) => {
    const zoom = index.getClusterExpansionZoom(item.cid)
    if (item.stacked || zoom > CLUSTER_MAX_ZOOM) {
      if (map.getZoom() < PILL_ZOOM) return api.flyTo(item.lngLat, PILL_ZOOM + 2)
      setSpider({ key: item.key, lngLat: item.lngLat, ids: item.leaves, at: spiderAt })
      return
    }
    const opts = { center: item.lngLat, zoom: Math.min(zoom + 0.2, 17), padding: padding() }
    if (reduceRef.current) map.jumpTo(opts)
    else map.easeTo({ ...opts, duration: 650, easing: EASE })
  }

  const byId = useExplorer((s) => s.byId)
  return (
    <>
      {items.map((item) =>
        item.kind === "cluster" ? (
          spider?.key === item.key || (spider && item.stacked && spider.ids.includes(item.leaves[0])) ? null : (
            <ClusterMarker
              key={item.key}
              lngLat={item.lngLat}
              count={item.props.point_count}
              counts={item.props}
              minPrice={item.props.minPrice}
              stacked={item.stacked}
              pill={pill}
              from={origins.get(item.key)}
              leaves={item.leaves}
              hovered={hoverCluster === item.key}
              onHover={(on) => setHoverCluster(on ? item.key : null)}
              onActivate={() => expandCluster(item)}
            />
          )
        ) : (
          <PointMarker
            key={item.key}
            property={byId.get(item.id)!}
            pill={pill}
            from={origins.get(item.key)}
            onActivate={activate}
            onHover={hover}
          />
        ),
      )}
      {spider && (
        <SpiderMarker
          lngLat={spider.lngLat}
          properties={spider.ids.map((id) => byId.get(id)).filter((p): p is Property => Boolean(p))}
          pill={pill}
          onActivate={activate}
          onHover={hover}
        />
      )}
      {userLocation && <UserLocation lngLat={userLocation} />}
      <MapOverlays
        api={api}
        basemaps={maps}
        theme={theme}
        loading={loading || !ready}
        supports3d={supports3d}
        buildings={buildings}
        onToggle3d={toggle3d}
        compact={layout === "mobile"}
      />
    </>
  )
}
