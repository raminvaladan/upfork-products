"use client";

import { OrbitGallery, type LayoutName, type OrbitItem } from "@/components/orbit-gallery";
import { useMemo, useState } from "react";

// The three layouts: arc, grid and stack, switched from the top-right corner. Every card morphs from where it is. The covers
// are painted on a canvas right here, so the demo needs no image host; use your own pictures (2048 px WebP) in a real
// project. The studio, its clients and its work are fictional.

const PROJECTS: [title: string, subtitle: string, description: string, palette: [string, string, string], featured?: boolean][] = [
  ["Low Orbit", "Immersive exhibition · 2026", "A planetarium dome that becomes the window of a station at dawn.", ["#050b2a", "#1d4ed8", "#ff9a5a"], true],
  ["Atrium", "Spatial identity · 2025", "Wayfinding and a light-led identity for a library under a single dome.", ["#2a1d12", "#c79a5f", "#fff1d6"], true],
  ["Undertow", "Editorial site · 2025", "A long-read magazine about the sea, set like an engraving.", ["#0b0b0c", "#6b7280", "#f5f5f4"]],
  ["Borealis", "Data visualisation · 2026", "Twenty years of solar wind, as curtains of light you can scrub through.", ["#04131a", "#14f195", "#8b5cf6"], true],
  ["Dune Sessions", "Campaign · 2025", "An outdoor campaign shot as the dunes split into light and shadow.", ["#3b1d10", "#e07a3a", "#ffd6a5"], true],
  ["Monolith", "Brand system · 2024", "A black-glass mark for an architecture practice.", ["#0d0f1a", "#3a3f63", "#f59e6b"]],
  ["Halo", "Product launch · 2026", "A launch film for a ring light that dims with the room.", ["#120a02", "#b7791f", "#fde68a"], true],
  ["Drift", "Aquarium app · 2024", "A companion app for a deep-sea exhibit.", ["#021624", "#0ea5e9", "#f472b6"]],
  ["Slot Canyon", "Hospitality website · 2025", "Booking for a desert lodge whose rooms are named after their light.", ["#2b0a0a", "#dc5a2a", "#ffc58f"]],
  ["Lattice", "Pavilion · 2024", "A pavilion of triangulated glass and its digital twin.", ["#0c1a2e", "#60a5fa", "#e0f2fe"]],
  ["Nightfall", "Motion identity · 2025", "Idents for a late-night radio station.", ["#07071a", "#4338ca", "#fb7185"]],
  ["Chroma", "Brand film · 2026", "Thin-film colour as the brand language of a paint maker.", ["#14061c", "#d946ef", "#22d3ee"], true],
];

/** A cover: a gradient field with soft light, a fine grain and the project's initial, as a JPEG data URI. */
function paintCover(seed: number, [deep, mid, light]: [string, string, string], title: string) {
  let s = seed * 9301 + 49297;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 800;
  const g = canvas.getContext("2d")!;
  const base = g.createLinearGradient(0, 0, 1280, 800);
  base.addColorStop(0, deep);
  base.addColorStop(1, mid);
  g.fillStyle = base;
  g.fillRect(0, 0, 1280, 800);
  g.filter = "blur(70px)";
  for (let i = 0; i < 6; i++) {
    g.globalAlpha = 0.35 + rand() * 0.45;
    g.fillStyle = [light, mid, deep][i % 3]!;
    g.beginPath();
    g.ellipse(rand() * 1280, rand() * 800, 120 + rand() * 320, 90 + rand() * 220, rand() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  g.filter = "none";
  g.globalAlpha = 1;
  const shade = g.createLinearGradient(0, 0, 0, 800);
  shade.addColorStop(0, "rgba(0,0,0,0)");
  shade.addColorStop(1, "rgba(0,0,0,0.35)");
  g.fillStyle = shade;
  g.fillRect(0, 0, 1280, 800);
  g.font = 'italic 420px "Instrument Serif", Georgia, serif';
  g.fillStyle = "rgba(255,255,255,0.86)";
  g.textBaseline = "alphabetic";
  g.fillText(title[0]!, 90 + rand() * 120, 690);
  const grain = g.getImageData(0, 0, 1280, 800);
  for (let i = 0; i < grain.data.length; i += 4) {
    const n = (rand() - 0.5) * 14;
    grain.data[i] += n;
    grain.data[i + 1] += n;
    grain.data[i + 2] += n;
  }
  g.putImageData(grain, 0, 0);
  return canvas.toDataURL("image/jpeg", 0.88);
}

export default function OrbitGalleryLayouts() {
  const [layout, setLayout] = useState<LayoutName>("grid");
  const items = useMemo<OrbitItem[]>(
    () =>
      PROJECTS.map(([title, subtitle, description, palette, featured], i) => ({
        id: title.toLowerCase().replace(/\s+/g, "-"),
        title,
        subtitle,
        description,
        featured,
        accent: palette[2],
        image: paintCover(i + 1, palette, title),
        tags: subtitle.split(" · ").slice(0, 1),
      })),
    [],
  );

  return (
    <div className="fixed inset-0 bg-black">
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap"
      />
      <OrbitGallery
        items={items}
        layout={layout}
        theme={{
          mode: "dark",
          fontDisplay: '"Instrument Serif", Georgia, serif',
          fontMono: '"Geist Mono", ui-monospace, monospace',
        }}
        brand={<a href="#">Orbit Studio</a>}
        nav={
          <nav style={{ display: "flex", gap: 18 }}>
            {(["arc", "grid", "stack"] as const).map((name) => (
              <button key={name} type="button" aria-pressed={layout === name} onClick={() => setLayout(name)}>
                {name}
              </button>
            ))}
          </nav>
        }
        cta={<a href="#">Start a project ↗</a>}
      />
    </div>
  );
}
