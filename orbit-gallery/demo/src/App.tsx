import { OrbitGallery, type LayoutName, type ThemeOverrides } from "orbit-gallery";
import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { DEFAULTS, fromSearch, toJsx, type DemoConfig } from "./config";
import { items } from "./data/items";

const Controls = lazy(() => import("./Controls"));

/** The demo's type: Instrument Serif for titles, Geist Mono for the small print (both self-hosted, OFL). */
const FONTS: ThemeOverrides = {
  fontDisplay: '"Instrument Serif", "Iowan Old Style", "Times New Roman", serif',
  fontMono: '"Geist Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace',
};
const LAYOUTS: LayoutName[] = ["arc", "grid", "stack"];
const TOAST_MS = 1800;

export function App() {
  const [config, setConfig] = useState<DemoConfig>(DEFAULTS);
  const [mounted, setMounted] = useState(false);
  const [tuning, setTuning] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Address-bar settings apply after hydration, so the prerendered page and the first client render agree.
  useEffect(() => {
    setConfig((c) => ({ ...c, ...fromSearch(window.location.search) }));
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const update = useCallback((next: Partial<DemoConfig>) => setConfig((c) => ({ ...c, ...next })), []);
  const copyProps = useCallback(() => {
    const jsx = toJsx(config);
    copyText(jsx).then(
      () => setToast("Props copied"),
      () => setToast("Couldn't copy: your browser blocked the clipboard"),
    );
  }, [config]);

  const light = config.theme === "light";
  return (
    <main className="demo" data-theme={config.theme}>
      <h1 className="og-sr">OrbitGallery — an immersive 3D WebGL curved carousel for React</h1>
      <OrbitGallery
        items={items}
        filter={(item) => Boolean(item.featured)}
        layout={config.layout}
        radius={config.radius}
        curvature={config.curvature}
        gap={config.gap}
        cardAspect={config.cardAspect}
        floor={config.floor}
        effects={config.effects}
        quality={config.quality}
        autoplay={config.autoplay > 0 ? config.autoplay : false}
        infinite={config.infinite}
        snap={config.snap}
        theme={{ mode: config.theme, ...FONTS }}
        brand={
          <a href="https://upfork.dev" className="demo-brand">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
              <ellipse cx="12" cy="13" rx="10" ry="3.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
              <rect x="7.6" y="5.6" width="8.8" height="6.4" rx="1.3" fill="currentColor" />
            </svg>
            OrbitGallery
          </a>
        }
        nav={
          <nav aria-label="Demo" className="demo-nav">
            {LAYOUTS.map((name) => (
              <button key={name} type="button" aria-pressed={config.layout === name} onClick={() => update({ layout: name })}>
                {name}
              </button>
            ))}
            <span className="demo-sep" aria-hidden />
            <button type="button" aria-expanded={tuning} aria-controls="demo-tune" onClick={() => setTuning((t) => !t)}>
              Tune
            </button>
          </nav>
        }
        cta={
          <button type="button" className="demo-cta" onClick={copyProps}>
            Copy props <span aria-hidden>↗</span>
          </button>
        }
      />
      {mounted && (
        <Suspense fallback={null}>
          <div id="demo-tune">
            <Controls config={config} onChange={update} onCopy={copyProps} open={tuning} light={light} />
          </div>
        </Suspense>
      )}
      <div className="demo-toast" role="status" aria-live="polite" data-show={toast ? "" : undefined}>
        {toast}
      </div>
    </main>
  );
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;opacity:0;pointer-events:none";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    if (!ok) throw new Error("copy failed");
  }
}
