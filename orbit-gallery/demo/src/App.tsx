import { OrbitGallery, type EffectsPreset, type FloorMode, type LayoutName, type QualityMode, type ThemeTokens } from "orbit-gallery";
import { useState } from "react";
import { items } from "./data/items";

const params = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(window.location.search);

/** The demo's type: Instrument Serif for titles, Geist Mono for the small print (both self-hosted, OFL). */
const FONTS: Partial<ThemeTokens> = {
  fontDisplay: '"Instrument Serif", "Iowan Old Style", "Times New Roman", serif',
  fontMono: '"Geist Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace',
};

const LAYOUTS: LayoutName[] = ["arc", "grid", "stack"];

export function App() {
  const [layout, setLayout] = useState<LayoutName>((params.get("layout") as LayoutName) ?? "arc");
  const mode = (params.get("theme") as "dark" | "light") ?? "dark";
  return (
    <main className="demo">
      <h1 className="og-sr">OrbitGallery — an immersive 3D WebGL curved carousel for React</h1>
      <OrbitGallery
        items={items}
        layout={layout}
        filter={(item) => Boolean(item.featured)}
        theme={{ ...(mode === "light" ? LIGHT : DARK), ...FONTS }}
        effects={(params.get("effects") as EffectsPreset) ?? "balanced"}
        floor={(params.get("floor") as FloorMode) ?? "reflective"}
        quality={(params.get("quality") as QualityMode) ?? "auto"}
        brand={
          <a href="/" className="demo-brand" aria-label="OrbitGallery">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
              <ellipse cx="12" cy="13" rx="10" ry="3.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
              <rect x="7.6" y="5.6" width="8.8" height="6.4" rx="1.3" fill="currentColor" />
            </svg>
            OrbitGallery
          </a>
        }
        nav={
          <nav aria-label="Layout" className="demo-nav">
            {LAYOUTS.map((name) => (
              <button key={name} type="button" aria-pressed={layout === name} onClick={() => setLayout(name)}>
                {name}
              </button>
            ))}
          </nav>
        }
        cta={
          <a href="https://upfork.dev" className="demo-cta">
            Get the component <span aria-hidden>↗</span>
          </a>
        }
      />
    </main>
  );
}

const DARK: Partial<ThemeTokens> = { background: "#000000" };
const LIGHT: Partial<ThemeTokens> = { background: "#efede8" };
