"use client";

import { useMemo, useState } from "react";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import world from "world-atlas/countries-110m.json";
import { sections } from "@/lib/marketly/data/copy";
import type { CountryInflation } from "@/lib/marketly/data/types";

const WIDTH = 1360;
const HEIGHT = 650;
const DOMAIN: [number, number] = [0, 15];

type Country = { id: string; name: string; d: string };

/** Hex → [r,g,b]. */
function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** The sequential scale from the design tokens: light blue → brand blue → deep blue over the domain. */
function scale(value: number, stops: [string, string, string]): string {
  const t = Math.max(0, Math.min(1, (value - DOMAIN[0]) / (DOMAIN[1] - DOMAIN[0])));
  const [a, b, c] = stops.map(rgb);
  const [from, to, k] = t < 0.5 ? [a, b, t * 2] : [b, c, (t - 0.5) * 2];
  const mix = from.map((v, i) => Math.round(v + (to[i] - v) * k));
  return `rgb(${mix.join(",")})`;
}

/**
 * The choropleth world map (Natural Earth projection, world-atlas 110m). Countries with data are shaded by annual
 * inflation; hovering shows the figure. Loaded lazily; the page reserves its height meanwhile.
 */
export function WorldMap({ data, loading = false }: { data: CountryInflation[]; loading?: boolean }) {
  const [hover, setHover] = useState<{ id: string; x: number; y: number } | null>(null);
  const byId = useMemo(() => new Map(data.map((d) => [d.id, d])), [data]);

  const countries = useMemo<Country[]>(() => {
    const topology = world as unknown as Parameters<typeof feature>[0];
    const collection = feature(topology, topology.objects.countries as Parameters<typeof feature>[1]);
    const features = "features" in collection ? collection.features : [collection];
    const projection = geoNaturalEarth1().fitSize([WIDTH, HEIGHT], collection);
    const path = geoPath(projection);
    // A few territories in the atlas have no id; they get one from their position so React keys stay unique.
    return features.map((f, i) => ({ id: f.id === undefined ? `x${i}` : String(f.id), name: String((f.properties as { name?: string } | null)?.name ?? f.id ?? ""), d: path(f) ?? "" }));
  }, []);

  const stops: [string, string, string] = ["#e3effd", "#2962ff", "#0c3299"];
  const hovered = hover ? byId.get(hover.id) : undefined;
  const hoveredName = hover ? countries.find((c) => c.id === hover.id)?.name : undefined;

  return (
    <div className="relative" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="block h-auto w-full" role="img" aria-label={sections.inflationMap.legend}>
        {countries.map((c) => {
          const value = loading ? undefined : byId.get(c.id)?.inflationPct;
          return (
            <path
              key={c.id}
              d={c.d}
              fill={value === undefined ? "var(--skeleton)" : scale(value, stops)}
              stroke="var(--bg-page)"
              strokeWidth={1}
              className="transition-opacity duration-150 hover:opacity-80"
              onMouseMove={(e) => {
                const rect = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
                setHover({ id: c.id, x: e.clientX - rect.left, y: e.clientY - rect.top });
              }}
            >
              <title>{value === undefined ? c.name : `${c.name}: ${value.toFixed(1)}%`}</title>
            </path>
          );
        })}
      </svg>
      {!loading && (
        <div className="absolute end-0 bottom-0 flex items-center gap-2 rounded-chip bg-elevated/90 px-3 py-2 text-legal text-fg-secondary backdrop-blur-sm" aria-hidden>
          <span className="tnum">{DOMAIN[0]}%</span>
          <span className="h-2 w-24 rounded-pill" style={{ background: `linear-gradient(90deg, ${stops.join(",")})` }} />
          <span className="tnum">{DOMAIN[1]}%+</span>
          <span className="ms-2">{sections.inflationMap.legend}</span>
        </div>
      )}
      {hover && hoveredName && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-chip bg-fg-primary px-2.5 py-1.5 text-meta text-page shadow-dropdown"
          style={{ left: hover.x, top: hover.y - 10 }}
          role="tooltip"
        >
          {hoveredName}
          {hovered && <span className="ms-2 font-semibold tnum">{hovered.inflationPct.toFixed(1)}%</span>}
        </div>
      )}
    </div>
  );
}
