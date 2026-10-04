import { button, Leva, useControls } from "leva";
import { useEffect, useRef } from "react";
import { DEFAULTS, type DemoConfig } from "./config";

/**
 * The tuning panel (leva). Loaded only in the browser, after the page is up; the page itself never waits for it.
 * The panel and the page's own layout buttons both edit the same settings, so changes go both ways.
 */
export default function Controls({
  config,
  onChange,
  onCopy,
  open,
  light,
}: {
  config: DemoConfig;
  onChange: (next: Partial<DemoConfig>) => void;
  onCopy: () => void;
  open: boolean;
  light: boolean;
}) {
  const copy = useRef(onCopy);
  copy.current = onCopy;
  const [values, set] = useControls(() => ({
    layout: { value: config.layout, options: ["arc", "grid", "stack"] },
    radius: { value: config.radius, min: 2.6, max: 9, step: 0.1 },
    curvature: { value: config.curvature, min: 0, max: 1, step: 0.05 },
    gap: { value: config.gap, min: 0, max: 0.4, step: 0.01 },
    cardAspect: { value: config.cardAspect, min: 1, max: 2.2, step: 0.05, label: "aspect" },
    floor: { value: config.floor, options: ["reflective", "grid", "none"] },
    effects: { value: config.effects, options: ["balanced", "cinematic", "off"] },
    theme: { value: config.theme, options: ["dark", "light", "auto"] },
    quality: { value: config.quality, options: ["auto", "high", "low"] },
    autoplay: { value: config.autoplay, min: 0, max: 10, step: 0.5, label: "autoplay (s)" },
    infinite: config.infinite,
    snap: config.snap,
    "Copy props": button(() => copy.current()),
    Reset: button(() => set({ ...DEFAULTS })),
  }));

  // Panel → page.
  const last = useRef("");
  useEffect(() => {
    const next = values as unknown as DemoConfig;
    const key = JSON.stringify(next);
    if (key === last.current) return;
    last.current = key;
    onChange(next);
  }, [values, onChange]);

  // Page → panel (the layout buttons in the corner).
  useEffect(() => {
    if ((values as unknown as DemoConfig).layout !== config.layout) set({ layout: config.layout });
  }, [config.layout, set, values]);

  return (
    <div className="demo-tune" data-og-ui data-open={open ? "" : undefined}>
      <Leva fill flat titleBar={false} hideCopyButton hidden={!open} theme={light ? LIGHT : DARK} />
    </div>
  );
}

const FONTS = { mono: '"Geist Mono", ui-monospace, monospace', sans: '"Geist Mono", ui-monospace, monospace' };
const DARK = {
  colors: {
    elevation1: "#0d0d0e",
    elevation2: "#121214",
    elevation3: "#1d1d20",
    accent1: "#b8c6ff",
    accent2: "#2c3566",
    accent3: "#3b4789",
    highlight1: "#7d7a74",
    highlight2: "#b9b5ad",
    highlight3: "#f4f1ec",
    vivid1: "#ffcc66",
  },
  fonts: FONTS,
  radii: { xs: "2px", sm: "4px", lg: "10px" },
};
const LIGHT = {
  colors: {
    elevation1: "#e6e3dc",
    elevation2: "#f6f4ef",
    elevation3: "#e3dfd7",
    accent1: "#3046c8",
    accent2: "#d9dcef",
    accent3: "#c7cce9",
    highlight1: "#8a8780",
    highlight2: "#4f4d48",
    highlight3: "#111111",
    vivid1: "#b26b00",
  },
  fonts: FONTS,
  radii: { xs: "2px", sm: "4px", lg: "10px" },
};
