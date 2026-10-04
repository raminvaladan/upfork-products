import type { EffectsPreset, FloorMode, LayoutName, QualityMode, ThemeName } from "orbit-gallery";

/** Everything the demo's panel can tune, with OrbitGallery's own defaults. */
export type DemoConfig = {
  layout: LayoutName;
  radius: number;
  curvature: number;
  gap: number;
  cardAspect: number;
  floor: FloorMode;
  effects: EffectsPreset;
  quality: QualityMode;
  theme: ThemeName;
  /** Seconds per card; 0 is off. */
  autoplay: number;
  infinite: boolean;
  snap: boolean;
};

export const DEFAULTS: DemoConfig = {
  layout: "arc",
  radius: 4.2,
  curvature: 0.6,
  gap: 0.08,
  cardAspect: 1.6,
  floor: "reflective",
  effects: "balanced",
  quality: "auto",
  theme: "dark",
  autoplay: 0,
  infinite: true,
  snap: true,
};

const round = (value: number) => Math.round(value * 1000) / 1000;

/** The panel's settings as ready-to-paste JSX: only what differs from the defaults. */
export function toJsx(config: DemoConfig): string {
  const props: string[] = ["items={items}", "filter={(item) => Boolean(item.featured)}"];
  for (const key of Object.keys(DEFAULTS) as (keyof DemoConfig)[]) {
    const value = config[key];
    if (value === DEFAULTS[key]) continue;
    if (key === "autoplay") props.push(`autoplay={${round(value as number)}}`);
    else if (key === "cardAspect") props.push(`cardAspect={${round(value as number)}}`);
    else if (typeof value === "string") props.push(`${key}="${value}"`);
    else if (typeof value === "number") props.push(`${key}={${round(value)}}`);
    else props.push(value ? key : `${key}={false}`);
  }
  return `<OrbitGallery\n  ${props.join("\n  ")}\n/>`;
}

/** The demo's settings from the address bar (?layout=grid&theme=light…), for links and tests. */
export function fromSearch(search: string): Partial<DemoConfig> {
  const params = new URLSearchParams(search);
  const out: Partial<DemoConfig> = {};
  const pick = <K extends keyof DemoConfig>(key: K, parse: (v: string) => DemoConfig[K]) => {
    const raw = params.get(key);
    if (raw !== null) out[key] = parse(raw);
  };
  pick("layout", (v) => v as LayoutName);
  pick("floor", (v) => v as FloorMode);
  pick("effects", (v) => v as EffectsPreset);
  pick("quality", (v) => v as QualityMode);
  pick("theme", (v) => v as ThemeName);
  pick("radius", Number);
  pick("curvature", Number);
  pick("gap", Number);
  pick("autoplay", Number);
  return out;
}
