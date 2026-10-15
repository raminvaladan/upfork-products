/**
 * "Saffron Hour" and its sibling presets: the single source of truth for every colour token.
 *
 * `pnpm tokens` writes src/app/tokens.css from this file (OKLCH output), and
 * src/config/__tests__/contrast.test.ts checks every text/background pair in every preset.
 * To add a preset: add an entry to `presets` with a light and a dark token set, run `pnpm tokens`,
 * then `pnpm test`.
 */
import { mix } from "@/lib/color";

export type ChipTone = "success" | "warning" | "danger" | "info" | "plum" | "neutral" | "turquoise";

export type TokenSet = {
  background: string;
  foreground: string;
  card: string;
  popover: string;
  muted: string;
  mutedForeground: string;
  border: string;
  input: string;
  primary: string;
  primaryForeground: string;
  primaryInk: string;
  primaryEdge: string;
  secondary: string;
  secondaryForeground: string;
  accent: string;
  accentForeground: string;
  destructive: string;
  destructiveForeground: string;
  destructiveInk: string;
  success: string;
  successForeground: string;
  successInk: string;
  warning: string;
  warningInk: string;
  info: string;
  infoForeground: string;
  infoInk: string;
  plum: string;
  plumForeground: string;
  plumInk: string;
  turquoise: string;
  turquoiseInk: string;
  ring: string;
  sidebar: string;
  sidebarForeground: string;
  sidebarMuted: string;
  sidebarAccent: string;
  sidebarBorder: string;
  sidebarPrimary: string;
  charts: [string, string, string, string, string, string];
  chips: Record<ChipTone, { bg: string; fg: string }>;
};

export type PresetId = "saffron" | "pomegranate" | "pistachio" | "lapis" | "midnight";

export type Preset = {
  id: PresetId;
  name: { en: string; fa: string };
  /** Swatch shown in the customizer. */
  swatch: string;
  darkOnly?: boolean;
  light: TokenSet;
  dark: TokenSet;
};

/** Category plate tints (light). Dark mode uses the same hue at 12 % over the card. */
export const plateTints = {
  burgers: "#FDF0D5",
  pizza: "#FBE3DC",
  grill: "#EFE7DD",
  bowls: "#E3F1E4",
  pasta: "#F7F0E1",
  sides: "#FBF3CF",
  desserts: "#F4E6F1",
  drinks: "#E3ECF8",
} as const;

/** Stronger hue for each tint, used for dark-mode glows and the plate rings. */
export const plateHues: Record<keyof typeof plateTints, string> = {
  burgers: "#E9A23B",
  pizza: "#E2674F",
  grill: "#B98A5E",
  bowls: "#5DAA6A",
  pasta: "#D9B26A",
  sides: "#E5C23B",
  desserts: "#C27BB5",
  drinks: "#5E8FD6",
};

const darkChips = (card: string, inks: Record<ChipTone, string>) =>
  Object.fromEntries(
    Object.entries(inks).map(([k, ink]) => [k, { bg: mix(ink, card, 0.16), fg: ink }]),
  ) as Record<ChipTone, { bg: string; fg: string }>;

const saffronLight: TokenSet = {
  background: "#FAF7F2",
  foreground: "#1F1A16",
  card: "#FFFFFF",
  popover: "#FFFFFF",
  muted: "#F3EEE7",
  mutedForeground: "#6E6258",
  border: "#E9E2D8",
  input: "#DCD2C5",
  primary: "#F0A53A",
  primaryForeground: "#1F1A16",
  primaryInk: "#94590A",
  primaryEdge: "#D98E22",
  secondary: "#F4ECDF",
  secondaryForeground: "#3A2E24",
  accent: "#FCEFD6",
  accentForeground: "#6B4206",
  destructive: "#C2334D",
  destructiveForeground: "#FFFFFF",
  destructiveInk: "#A82A42",
  success: "#2E8655",
  successForeground: "#FFFFFF",
  successInk: "#22714A",
  warning: "#E59A2F",
  warningInk: "#8A5300",
  info: "#3557B7",
  infoForeground: "#FFFFFF",
  infoInk: "#2D4C9E",
  plum: "#7E4A96",
  plumForeground: "#FFFFFF",
  plumInk: "#6B3D80",
  turquoise: "#1E97A5",
  turquoiseInk: "#136872",
  ring: "#F0A53A",
  sidebar: "#1C1713",
  sidebarForeground: "#EDE6DC",
  sidebarMuted: "#A3968A",
  sidebarAccent: "#2A231D",
  sidebarBorder: "#2E2620",
  sidebarPrimary: "#F0A53A",
  charts: ["#C9831A", "#3F62C4", "#3A9462", "#C8475E", "#1E97A5", "#8656A0"],
  chips: {
    success: { bg: "#E4F3EA", fg: "#22714A" },
    warning: { bg: "#FCEFD6", fg: "#8A5300" },
    danger: { bg: "#FBE5E8", fg: "#A82A42" },
    info: { bg: "#E6ECFA", fg: "#2D4C9E" },
    plum: { bg: "#F2E8F6", fg: "#6B3D80" },
    neutral: { bg: "#EFE9E1", fg: "#5A4F46" },
    turquoise: { bg: "#DFF2F4", fg: "#136872" },
  },
};

const darkCard = "#1A1612";
const saffronDark: TokenSet = {
  background: "#120F0C",
  foreground: "#F5EFE7",
  card: darkCard,
  popover: "#1F1A15",
  muted: "#241E19",
  mutedForeground: "#A6998B",
  border: "#2F2721",
  input: "#3D332B",
  primary: "#F5B54A",
  primaryForeground: "#1A140F",
  primaryInk: "#F7C266",
  primaryEdge: "#F5B54A",
  secondary: "#2A231D",
  secondaryForeground: "#EDE6DC",
  accent: "#33281A",
  accentForeground: "#F7C266",
  destructive: "#C93A52",
  destructiveForeground: "#FFFFFF",
  destructiveInk: "#E0566C",
  success: "#4FB57A",
  successForeground: "#0E1A13",
  successInk: "#5BC48A",
  warning: "#F5B54A",
  warningInk: "#F5B54A",
  info: "#7A95EC",
  infoForeground: "#0E1328",
  infoInk: "#8DA5F0",
  plum: "#B07CC8",
  plumForeground: "#1A1020",
  plumInk: "#C092D6",
  turquoise: "#3FC3CF",
  turquoiseInk: "#3FC3CF",
  ring: "#F5B54A",
  sidebar: "#0D0B09",
  sidebarForeground: "#EDE6DC",
  sidebarMuted: "#9C8F82",
  sidebarAccent: "#1E1915",
  sidebarBorder: "#221C17",
  sidebarPrimary: "#F5B54A",
  charts: ["#F2B04A", "#7B97F0", "#5BC48A", "#EA6F84", "#3FC3CF", "#B58AD0"],
  chips: darkChips(darkCard, {
    success: "#5BC48A",
    warning: "#F5B54A",
    danger: "#E86A7E",
    info: "#8DA5F0",
    plum: "#C092D6",
    neutral: "#B3A698",
    turquoise: "#3FC3CF",
  }),
};

type PrimaryFamily = Pick<
  TokenSet,
  "primary" | "primaryForeground" | "primaryInk" | "primaryEdge" | "accent" | "accentForeground" | "ring" | "sidebarPrimary"
> & { chart1: string };

const withPrimary = (base: TokenSet, p: PrimaryFamily): TokenSet => {
  const { chart1, ...rest } = p;
  return { ...base, ...rest, charts: [chart1, ...base.charts.slice(1)] as TokenSet["charts"] };
};

const midnight: TokenSet = {
  ...saffronDark,
  background: "#0B0B0C",
  foreground: "#EDEDED",
  card: "#17171A",
  popover: "#1C1C20",
  muted: "#202024",
  mutedForeground: "#9A9AA3",
  border: "#2A2A2F",
  input: "#3A3A41",
  secondary: "#1F1F23",
  secondaryForeground: "#E4E4E7",
  accent: "#2A2416",
  accentForeground: "#F5B54A",
  primary: "#F5B54A",
  primaryForeground: "#141414",
  primaryInk: "#F5B54A",
  primaryEdge: "#F5B54A",
  destructive: "#C93A52",
  destructiveInk: "#FF6B7F",
  success: "#5BC48A",
  successInk: "#5BC48A",
  sidebar: "#08080A",
  sidebarForeground: "#E4E4E7",
  sidebarMuted: "#8E8E96",
  sidebarAccent: "#18181B",
  sidebarBorder: "#1F1F23",
  sidebarPrimary: "#F5B54A",
  chips: darkChips("#17171A", {
    success: "#5BC48A",
    warning: "#F5B54A",
    danger: "#FF6B7F",
    info: "#8DA5F0",
    plum: "#C092D6",
    neutral: "#A1A1AA",
    turquoise: "#3FC3CF",
  }),
};

export const presets: Preset[] = [
  { id: "saffron", name: { en: "Saffron Hour", fa: "ساعت زعفرانی" }, swatch: "#F0A53A", light: saffronLight, dark: saffronDark },
  {
    id: "pomegranate",
    name: { en: "Pomegranate", fa: "انار" },
    swatch: "#B3263E",
    light: withPrimary(saffronLight, {
      primary: "#B3263E",
      primaryForeground: "#FFFFFF",
      primaryInk: "#A3223A",
      primaryEdge: "#961E34",
      accent: "#FBE5E8",
      accentForeground: "#8E1F33",
      ring: "#B3263E",
      sidebarPrimary: "#EC7A8C",
      chart1: "#C8475E",
    }),
    dark: withPrimary(saffronDark, {
      primary: "#EC7A8C",
      primaryForeground: "#1A0F11",
      primaryInk: "#F08C9C",
      primaryEdge: "#EC7A8C",
      accent: "#3A1D22",
      accentForeground: "#F08C9C",
      ring: "#EC7A8C",
      sidebarPrimary: "#EC7A8C",
      chart1: "#EA6F84",
    }),
  },
  {
    id: "pistachio",
    name: { en: "Pistachio", fa: "پسته‌ای" },
    swatch: "#8CB84F",
    light: withPrimary(saffronLight, {
      primary: "#8CB84F",
      primaryForeground: "#1F1A16",
      primaryInk: "#4A6A1E",
      primaryEdge: "#76A03C",
      accent: "#EBF3DC",
      accentForeground: "#3D5817",
      ring: "#8CB84F",
      sidebarPrimary: "#A3CC66",
      chart1: "#6E9A35",
    }),
    dark: withPrimary(saffronDark, {
      primary: "#A3CC66",
      primaryForeground: "#141A0C",
      primaryInk: "#B4D77E",
      primaryEdge: "#A3CC66",
      accent: "#26301A",
      accentForeground: "#B4D77E",
      ring: "#A3CC66",
      sidebarPrimary: "#A3CC66",
      chart1: "#A3CC66",
    }),
  },
  {
    id: "lapis",
    name: { en: "Lapis", fa: "لاجوردی" },
    swatch: "#2F55B0",
    light: withPrimary(saffronLight, {
      primary: "#2F55B0",
      primaryForeground: "#FFFFFF",
      primaryInk: "#2F55B0",
      primaryEdge: "#284A99",
      accent: "#E6ECFA",
      accentForeground: "#24448F",
      ring: "#2F55B0",
      sidebarPrimary: "#7D99EE",
      chart1: "#3F62C4",
    }),
    dark: withPrimary(saffronDark, {
      primary: "#7D99EE",
      primaryForeground: "#0E1428",
      primaryInk: "#93ABF2",
      primaryEdge: "#7D99EE",
      accent: "#1C2340",
      accentForeground: "#93ABF2",
      ring: "#7D99EE",
      sidebarPrimary: "#7D99EE",
      chart1: "#7B97F0",
    }),
  },
  { id: "midnight", name: { en: "Midnight Kitchen", fa: "آشپزخانهٔ نیمه‌شب" }, swatch: "#17171A", darkOnly: true, light: midnight, dark: midnight },
];

export const presetById = (id: PresetId) => presets.find((p) => p.id === id) ?? presets[0];

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

/** Flattens a token set into `--name: value` pairs (values as given, hex). */
export function tokenEntries(t: TokenSet): [string, string][] {
  const out: [string, string][] = [];
  for (const [k, v] of Object.entries(t)) {
    if (k === "charts") (v as string[]).forEach((c, i) => out.push([`--chart-${i + 1}`, c]));
    else if (k === "chips")
      for (const [tone, pair] of Object.entries(v as TokenSet["chips"])) {
        out.push([`--chip-${tone}`, pair.bg], [`--chip-${tone}-foreground`, pair.fg]);
      }
    else out.push([`--${kebab(k)}`, v as string]);
  }
  out.push(["--card-foreground", t.foreground], ["--popover-foreground", t.foreground]);
  out.push(["--sidebar-accent-foreground", t.sidebarForeground], ["--sidebar-primary-foreground", t.primaryForeground]);
  out.push(["--sidebar-ring", t.sidebarPrimary]);
  return out;
}

/** Plate tints for a mode, including dark-mode variants mixed over the card. */
export function plateTintEntries(mode: "light" | "dark", card: string): [string, string][] {
  return (Object.keys(plateTints) as (keyof typeof plateTints)[]).flatMap((k) => {
    const tint = mode === "light" ? plateTints[k] : mix(plateHues[k], card, 0.12);
    const glow = mode === "light" ? plateHues[k] : mix(plateHues[k], card, 0.42);
    return [
      [`--plate-${k}`, tint],
      [`--plate-${k}-hue`, glow],
    ] as [string, string][];
  });
}
