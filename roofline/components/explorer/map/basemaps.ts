import type { MapStyleId } from "../types"

type Credit = { label: string; href: string }

export type Basemap = {
  id: MapStyleId
  label: string
  description: string
  url: { light: string; dark: string }
  credits: Credit[]
  /** Preview pictures for the style switcher (scripts/style-thumbs.mjs). */
  thumb: { light: string; dark: string }
}

const osm = { label: "© OpenStreetMap contributors", href: "https://www.openstreetmap.org/copyright" }
const omt = { label: "© OpenMapTiles", href: "https://openmaptiles.org/" }

/**
 * The three basemaps. Default follows the theme (CARTO Positron / Dark Matter); Streets is OpenFreeMap's
 * Liberty; Outdoors is Stadia Maps, which needs an API key or a registered domain outside localhost —
 * pass `stadiaApiKey` to <PropertyExplorer>. A style that fails to load falls back to Default.
 */
export function basemaps(stadiaApiKey?: string): Record<MapStyleId, Basemap> {
  const stadia = `https://tiles.stadiamaps.com/styles/outdoors.json${stadiaApiKey ? `?api_key=${stadiaApiKey}` : ""}`
  return {
    default: {
      id: "default",
      label: "Default",
      description: "Theme-aware Carto base map",
      url: {
        light: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
        dark: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
      },
      credits: [{ label: "© CARTO", href: "https://carto.com/attributions" }, osm],
      thumb: { light: "/images/styles/default-light.webp", dark: "/images/styles/default-dark.webp" },
    },
    streets: {
      id: "streets",
      label: "Streets",
      description: "Detailed streets and labels",
      url: {
        light: "https://tiles.openfreemap.org/styles/liberty",
        dark: "https://tiles.openfreemap.org/styles/liberty",
      },
      credits: [{ label: "OpenFreeMap", href: "https://openfreemap.org" }, omt, osm],
      thumb: { light: "/images/styles/streets.webp", dark: "/images/styles/streets.webp" },
    },
    outdoors: {
      id: "outdoors",
      label: "Outdoors",
      description: "Terrain-focused Stadia style",
      url: { light: stadia, dark: stadia },
      credits: [{ label: "© Stadia Maps", href: "https://stadiamaps.com/" }, omt, osm],
      thumb: { light: "/images/styles/outdoors.webp", dark: "/images/styles/outdoors.webp" },
    },
  }
}
