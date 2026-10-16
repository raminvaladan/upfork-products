#!/usr/bin/env node
/**
 * Writes the theme presets: src/app/themes/<id>.css (one file per preset, light and dark, switched by
 * <html data-theme="…" data-mode="light|dark|system">) and src/config/presets.ts (names and 4-colour swatches for
 * the Theme Customizer). Then checks every text pair against WCAG AA and control borders against 3:1.
 *
 *   node scripts/themes.mjs           write the files and print the contrast report
 *   node scripts/themes.mjs --check   only check (exit 1 on a failure)
 *
 * Aurora (the default) is written exactly as the design spec gives it; the other presets give the colours that
 * matter and derive the rest (mixed in OKLab).
 */
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

// Colour maths -------------------------------------------------------------------------------------------------
const hex2rgb = (h) => {
  const v = h.replace("#", "")
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255)
}
const rgb2hex = (c) => "#" + c.map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, "0")).join("").toUpperCase()
const lin = (x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
const unlin = (x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)
function toLab(h) {
  const [r, g, b] = hex2rgb(h).map(lin)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}
function fromLab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return rgb2hex([4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(unlin))
}
/** a → b by t, in OKLab. */
const mix = (a, b, t) => {
  const x = toLab(a)
  const y = toLab(b)
  return fromLab(x.map((v, i) => v + (y[i] - v) * t))
}
const luminance = (h) => {
  const [r, g, b] = hex2rgb(h).map(lin)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

// Presets -------------------------------------------------------------------------------------------------------
const STATUS = {
  light: { success: "#0B7A6E", successFill: "#12A594", warning: "#A15C07", warningFill: "#F5A524", info: "#0E7490" },
  dark: { success: "#2DD4BF", successFill: "#2DD4BF", warning: "#FBBF24", warningFill: "#FBBF24", info: "#22D3EE" },
}

/**
 * The design spec's Aurora, token for token, except the dark control border: the spec's #5C5C73 is 2.84:1 on dark
 * cards, under the 3:1 it promises, so it is #666680 (3.4:1 on cards, 3.6:1 on the background).
 */
const AURORA = {
  light: {
    background: "#FAFAFC", foreground: "#0E0E16", card: "#FFFFFF", popover: "#FFFFFF", primary: "#5B47F5", primaryForeground: "#FFFFFF",
    secondary: "#F1F1F6", secondaryForeground: "#1C1C28", muted: "#F2F2F7", mutedForeground: "#5F5F74", accent: "#EEEBFF", accentForeground: "#2E2399",
    border: "#E4E4EC", input: "#DCDCE6", controlBorder: "#8A8AA0", ring: "#8B7BFF", destructive: "#D92D36",
    sidebar: "#F5F5F9", sidebarForeground: "#1C1C28", sidebarAccent: "#EAEAF2", sidebarBorder: "#E4E4EC", sidebarPrimary: "#5B47F5",
    charts: ["#5B47F5", "#4F8CFF", "#22D3EE", "#12A594", "#F5A524"], aurora: ["#7C5CFF", "#4F8CFF", "#22D3EE"],
    code: { keyword: "#5B47F5", string: "#0B7A6E", function: "#1D4ED8", number: "#A15C07", comment: "#8A8AA0", background: "#F6F6FA" },
  },
  dark: {
    background: "#0B0B10", foreground: "#EDEDF3", card: "#13131B", popover: "#16161F", primary: "#8B7BFF", primaryForeground: "#0B0B10",
    secondary: "#1C1C27", secondaryForeground: "#E4E4EE", muted: "#17171F", mutedForeground: "#9D9DB3", accent: "#231F3F", accentForeground: "#D4CCFF",
    border: "#262633", input: "#2E2E3D", controlBorder: "#666680", ring: "#8B7BFF", destructive: "#FF6B6B",
    sidebar: "#0F0F16", sidebarForeground: "#E4E4EE", sidebarAccent: "#1C1C27", sidebarBorder: "#20202B", sidebarPrimary: "#8B7BFF",
    charts: ["#8B7BFF", "#6EA2FF", "#22D3EE", "#2DD4BF", "#FBBF24"], aurora: ["#7C5CFF", "#4F8CFF", "#22D3EE"],
    code: { keyword: "#A99BFF", string: "#5EEAD4", function: "#8AB4FF", number: "#FCD34D", comment: "#6B6B85", background: "#0F0F17" },
  },
}

/** The others: what defines each look; the rest is derived. */
const SPECS = {
  terracotta: {
    name: "Terracotta",
    light: { background: "#FAF8F1", foreground: "#211C16", card: "#FFFFFF", primary: "#B4501E", accent: "#F6E6DA", accentForeground: "#7A3214", border: "#E8E2D6", mutedForeground: "#685F55", secondary: "#F2EEE4", destructive: "#C52A2A", aurora: ["#D9622B", "#E8A23C", "#F2C66D"] },
    dark: { background: "#191613", foreground: "#F2EDE4", card: "#221E1A", primary: "#E88A5C", accent: "#3A2A20", accentForeground: "#F5C9AE", border: "#35302A", mutedForeground: "#A89F93", secondary: "#2A2622", destructive: "#FF7A6B", aurora: ["#E07A3F", "#E8A23C", "#F2C66D"] },
  },
  caffeine: {
    name: "Caffeine",
    light: { background: "#FBF8F5", foreground: "#2A1F1A", card: "#FFFFFF", primary: "#6F4E37", accent: "#F1E6DC", accentForeground: "#4A3326", border: "#E7DDD4", mutedForeground: "#6B5E56", secondary: "#F4EEE8", aurora: ["#8B5E3C", "#C08552", "#E4B98C"] },
    dark: { background: "#141110", foreground: "#EFE7E1", card: "#1C1816", primary: "#D7A97A", accent: "#2E241E", accentForeground: "#EBCDB0", border: "#2E2723", mutedForeground: "#A8998F", secondary: "#241E1B", aurora: ["#A0704C", "#C08552", "#E4B98C"] },
  },
  corporate: {
    name: "Corporate",
    light: { background: "#F8FAFC", foreground: "#0F172A", card: "#FFFFFF", primary: "#1D4ED8", accent: "#E8EFFD", accentForeground: "#1E3A8A", border: "#E2E8F0", mutedForeground: "#526075", secondary: "#F1F5F9", aurora: ["#1D4ED8", "#3B82F6", "#06B6D4"] },
    dark: { background: "#0B1120", foreground: "#E2E8F0", card: "#111A2E", primary: "#60A5FA", accent: "#172554", accentForeground: "#BFDBFE", border: "#1E293B", mutedForeground: "#94A3B8", secondary: "#162033", aurora: ["#2563EB", "#3B82F6", "#22D3EE"] },
  },
  material: {
    name: "Material",
    light: { background: "#FEF7FF", foreground: "#1D1B20", card: "#FFFFFF", primary: "#6750A4", accent: "#EADDFF", accentForeground: "#21005D", border: "#E7E0EC", mutedForeground: "#5E5869", secondary: "#F3EDF7", aurora: ["#6750A4", "#9A82DB", "#D0BCFF"] },
    dark: { background: "#141218", foreground: "#E6E0E9", card: "#1D1B20", primary: "#D0BCFF", accent: "#4F378B", accentForeground: "#EADDFF", border: "#2E2B34", mutedForeground: "#CAC4D0", secondary: "#211F26", aurora: ["#7F67BE", "#9A82DB", "#D0BCFF"] },
  },
  "modern-minimal": {
    name: "Modern Minimal",
    light: { background: "#FFFFFF", foreground: "#111111", card: "#FFFFFF", primary: "#18181B", accent: "#F4F4F5", accentForeground: "#18181B", border: "#E4E4E7", mutedForeground: "#5F5F68", secondary: "#F4F4F5", sidebar: "#FAFAFA", aurora: ["#3F3F46", "#71717A", "#A1A1AA"] },
    dark: { background: "#09090B", foreground: "#FAFAFA", card: "#111113", primary: "#FAFAFA", accent: "#1F1F23", accentForeground: "#FAFAFA", border: "#27272A", mutedForeground: "#A1A1AA", secondary: "#18181B", aurora: ["#A1A1AA", "#D4D4D8", "#FAFAFA"] },
  },
  nature: {
    name: "Nature",
    light: { background: "#F7F9F4", foreground: "#18221A", card: "#FFFFFF", primary: "#2F6B3B", accent: "#E3EFDF", accentForeground: "#1E4A27", border: "#DDE5D7", mutedForeground: "#55635A", secondary: "#EEF3EA", aurora: ["#2F6B3B", "#6BA36B", "#C3D96A"] },
    dark: { background: "#0E1410", foreground: "#E4EDE4", card: "#141C16", primary: "#7CC48A", accent: "#1D3323", accentForeground: "#C6E8CC", border: "#233026", mutedForeground: "#98AA9C", secondary: "#172019", aurora: ["#3F8A4D", "#6BA36B", "#C3D96A"] },
  },
  "pastel-dreams": {
    name: "Pastel Dreams",
    light: { background: "#FDFBFF", foreground: "#2B2440", card: "#FFFFFF", primary: "#7444C4", accent: "#F3EAFF", accentForeground: "#4B2A88", border: "#EDE5F5", mutedForeground: "#675F7D", secondary: "#FBF0F7", aurora: ["#F9A8D4", "#C4B5FD", "#93C5FD"] },
    dark: { background: "#17141F", foreground: "#EEE8F8", card: "#1E1A29", primary: "#C4B5FD", accent: "#2D2542", accentForeground: "#E9D5FF", border: "#2E2840", mutedForeground: "#ABA2C2", secondary: "#221D2F", aurora: ["#F9A8D4", "#C4B5FD", "#93C5FD"] },
  },
  clay: {
    name: "Clay",
    light: { background: "#F5F4EF", foreground: "#23201C", card: "#FCFBF8", primary: "#A9502F", accent: "#F3E3D9", accentForeground: "#76331B", border: "#E2DFD6", mutedForeground: "#66615A", secondary: "#ECEAE3", aurora: ["#A9502F", "#D98C5F", "#E9B98F"] },
    dark: { background: "#1C1B19", foreground: "#EDE9E3", card: "#252320", primary: "#E0896A", accent: "#3B2A22", accentForeground: "#F2C3AC", border: "#34312C", mutedForeground: "#A9A39A", secondary: "#2A2825", aurora: ["#C2633F", "#D98C5F", "#E9B98F"] },
  },
  lagoon: {
    name: "Lagoon",
    light: { background: "#F6FAFA", foreground: "#0F1F22", card: "#FFFFFF", primary: "#0F766E", accent: "#DDF3F1", accentForeground: "#134E4A", border: "#DCE8E8", mutedForeground: "#4F6467", secondary: "#EDF5F5", aurora: ["#0F766E", "#14B8A6", "#5EEAD4"] },
    dark: { background: "#0A1416", foreground: "#E1EEEF", card: "#101D20", primary: "#2DD4BF", accent: "#123A3A", accentForeground: "#99F6E4", border: "#1B2C2F", mutedForeground: "#8FA8AB", secondary: "#13221F", aurora: ["#0D9488", "#14B8A6", "#5EEAD4"] },
  },
  aubergine: {
    name: "Aubergine",
    light: { background: "#FAF8FB", foreground: "#1D1A21", card: "#FFFFFF", primary: "#611F69", accent: "#F3E8F5", accentForeground: "#4A154B", border: "#E6DFE8", mutedForeground: "#625966", secondary: "#F4F0F5", aurora: ["#611F69", "#9C4F96", "#E8A0BF"] },
    dark: { background: "#161218", foreground: "#EDE6EF", card: "#1E1820", primary: "#D7A6DC", accent: "#3A2140", accentForeground: "#F0D4F3", border: "#2C2430", mutedForeground: "#A99DAD", secondary: "#221B25", aurora: ["#8E3E8F", "#B86BB0", "#E8A0BF"] },
  },
  comic: {
    name: "Comic",
    light: { background: "#FFFCF5", foreground: "#1A1A1A", card: "#FFFFFF", primary: "#C8102E", accent: "#FDE7EA", accentForeground: "#8A0B20", border: "#EAE3D3", mutedForeground: "#5D584E", secondary: "#FFF3D6", aurora: ["#C8102E", "#F59E0B", "#FACC15"] },
    dark: { background: "#121212", foreground: "#F5F5F0", card: "#1B1B1B", primary: "#FF5A6E", accent: "#3A1219", accentForeground: "#FFC2CB", border: "#2A2A2A", mutedForeground: "#A8A49B", secondary: "#231F1A", aurora: ["#E11D48", "#F59E0B", "#FACC15"] },
  },
  meadow: {
    name: "Meadow",
    light: { background: "#F7F8F0", foreground: "#22301F", card: "#FFFFFF", primary: "#2B6A88", accent: "#E1F0E3", accentForeground: "#2D5A35", border: "#DDE3CF", mutedForeground: "#59644F", secondary: "#F0F4E4", aurora: ["#7FB77E", "#9CC9E6", "#F2D480"] },
    dark: { background: "#11160F", foreground: "#E8EEDF", card: "#182014", primary: "#8EC5E0", accent: "#22331F", accentForeground: "#CDE8C4", border: "#26311F", mutedForeground: "#A0AE97", secondary: "#1A2216", aurora: ["#6FA66E", "#8EC5E0", "#E8C870"] },
  },
}

function derive(spec, mode) {
  const s = { ...STATUS[mode], ...spec }
  const fg = s.foreground
  const bg = s.background
  const dark = mode === "dark"
  const out = {
    background: bg,
    foreground: fg,
    card: s.card,
    popover: s.popover ?? (dark ? mix(s.card, fg, 0.02) : s.card),
    primary: s.primary,
    primaryForeground: s.primaryForeground ?? (dark ? bg : "#FFFFFF"),
    secondary: s.secondary,
    secondaryForeground: s.secondaryForeground ?? mix(fg, bg, 0.08),
    muted: s.muted ?? mix(bg, fg, dark ? 0.04 : 0.035),
    mutedForeground: s.mutedForeground,
    accent: s.accent,
    accentForeground: s.accentForeground,
    border: s.border,
    input: s.input ?? mix(s.border, fg, 0.05),
    controlBorder: s.controlBorder ?? mix(bg, fg, dark ? 0.47 : 0.5),
    ring: s.ring ?? (dark ? s.primary : mix(s.primary, "#FFFFFF", 0.25)),
    destructive: s.destructive ?? (dark ? "#FF6B6B" : "#D92D36"),
    sidebar: s.sidebar ?? mix(bg, fg, dark ? -0.012 : 0.022),
    sidebarForeground: s.sidebarForeground ?? mix(fg, bg, 0.08),
    sidebarAccent: s.sidebarAccent ?? mix(s.sidebar ?? bg, fg, dark ? 0.08 : 0.055),
    sidebarBorder: s.sidebarBorder ?? s.border,
    sidebarPrimary: s.primary,
    success: s.success,
    successFill: s.successFill,
    warning: s.warning,
    warningFill: s.warningFill,
    info: s.info,
    charts: s.charts ?? [s.primary, s.aurora[1], s.aurora[2], s.successFill, s.warningFill],
    aurora: s.aurora,
    code: s.code ?? (dark ? AURORA.dark.code : AURORA.light.code),
  }
  if (dark) out.code = { ...out.code, background: mix(bg, fg, 0.03) }
  else out.code = { ...out.code, background: mix(mix(bg, "#FFFFFF", 0.5), fg, 0.012) }
  return out
}

// Code colours are text, so each one needs 4.5:1 on the code background (the spec's comments sat near 3:1):
// a colour that falls short moves toward the foreground until it passes.
function readableCode(t) {
  const code = { ...t.code }
  for (const k of ["keyword", "string", "function", "number", "comment"]) {
    let c = code[k]
    for (let step = 1; contrast(c, code.background) < 4.5 && step <= 40; step++) c = mix(code[k], t.foreground, step / 40)
    code[k] = c
  }
  return { ...t, code }
}

const PRESETS = [
  { id: "aurora", name: "Aurora", light: { ...AURORA.light, ...STATUS.light }, dark: { ...AURORA.dark, ...STATUS.dark } },
  ...Object.entries(SPECS).map(([id, s]) => ({ id, name: s.name, light: derive(s.light, "light"), dark: derive(s.dark, "dark") })),
].map((p) => ({ ...p, light: readableCode(p.light), dark: readableCode(p.dark) }))

const kebab = (k) => k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
function vars(t) {
  const lines = []
  for (const [k, v] of Object.entries(t)) {
    if (k === "charts") v.forEach((c, i) => lines.push(`  --chart-${i + 1}: ${c};`))
    else if (k === "aurora") v.forEach((c, i) => lines.push(`  --aurora-${i + 1}: ${c};`))
    else if (k === "code") for (const [ck, cv] of Object.entries(v)) lines.push(`  --code-${ck}: ${cv};`)
    else lines.push(`  --${kebab(k)}: ${v};`)
  }
  return lines.join("\n")
}

function css(p) {
  const sel = `[data-theme="${p.id}"]`
  return `/* ${p.name}: written by scripts/themes.mjs (edit the colours there, or here and keep both in step). */
${sel} {
${vars(p.light)}
}
${sel}[data-mode="dark"] {
${vars(p.dark)}
}
@media (prefers-color-scheme: dark) {
  ${sel}[data-mode="system"] {
${vars(p.dark).replace(/^/gm, "  ")}
  }
}
`
}

// Contrast checks -----------------------------------------------------------------------------------------------
function check(p, mode, t) {
  const fails = []
  const need = (name, a, b, min) => {
    const r = contrast(a, b)
    if (r < min) fails.push(`${p.id} ${mode}: ${name} ${r.toFixed(2)} < ${min}`)
  }
  need("foreground / background", t.foreground, t.background, 7)
  need("foreground / card", t.foreground, t.card, 7)
  need("muted-foreground / background", t.mutedForeground, t.background, 4.5)
  need("muted-foreground / card", t.mutedForeground, t.card, 4.5)
  need("muted-foreground / muted", t.mutedForeground, t.muted, 4.5)
  need("primary-foreground / primary", t.primaryForeground, t.primary, 4.5)
  need("primary as text / background", t.primary, t.background, 4.5)
  need("primary as text / card", t.primary, t.card, 4.5)
  need("accent-foreground / accent", t.accentForeground, t.accent, 4.5)
  need("secondary-foreground / secondary", t.secondaryForeground, t.secondary, 4.5)
  need("sidebar-foreground / sidebar", t.sidebarForeground, t.sidebar, 4.5)
  need("sidebar-foreground / sidebar-accent", t.sidebarForeground, t.sidebarAccent, 4.5)
  need("muted-foreground / sidebar", t.mutedForeground, t.sidebar, 4.5)
  need("destructive as text / card", t.destructive, t.card, 4.5)
  need("success as text / card", t.success, t.card, 4.5)
  need("warning as text / card", t.warning, t.card, 4.5)
  need("control border / card", t.controlBorder, t.card, 3)
  need("control border / background", t.controlBorder, t.background, 3)
  need("code comment / code background", t.code.comment, t.code.background, 4.5)
  for (const k of ["keyword", "string", "function", "number"]) need(`code ${k} / code background`, t.code[k], t.code.background, 4.5)
  return fails
}

const fails = PRESETS.flatMap((p) => [...check(p, "light", p.light), ...check(p, "dark", p.dark)])

if (!process.argv.includes("--check")) {
  const dir = path.join(root, "src", "app", "themes")
  fs.mkdirSync(dir, { recursive: true })
  for (const p of PRESETS) fs.writeFileSync(path.join(dir, `${p.id}.css`), css(p))
  fs.writeFileSync(
    path.join(dir, "index.css"),
    `/* Every preset; <html data-theme> picks one (Aurora by default). Written by scripts/themes.mjs. */\n${PRESETS.map((p) => `@import "./${p.id}.css";`).join("\n")}\n`
  )
  const ts = `// Written by scripts/themes.mjs: the Theme Customizer's presets (names and swatch colours, light and dark).
export const PRESETS = ${JSON.stringify(
    PRESETS.map((p) => ({
      id: p.id,
      name: p.name,
      swatch: { light: [p.light.background, p.light.primary, p.light.aurora[1], p.light.aurora[2]], dark: [p.dark.background, p.dark.primary, p.dark.aurora[1], p.dark.aurora[2]] },
    })),
    null,
    2
  )} as const

export type PresetId = (typeof PRESETS)[number]["id"]
`
  fs.mkdirSync(path.join(root, "src", "config"), { recursive: true })
  fs.writeFileSync(path.join(root, "src", "config", "presets.ts"), ts)
  console.log(`wrote ${PRESETS.length} presets to src/app/themes/ and src/config/presets.ts`)
}
console.log(fails.length ? `contrast: ${fails.length} problem(s)\n  ${fails.join("\n  ")}` : `contrast: every pair passes (${PRESETS.length} presets × 2 modes)`)
if (fails.length && process.argv.includes("--check")) process.exit(1)
