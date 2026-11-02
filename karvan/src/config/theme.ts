/**
 * Theme presets and colour modes. Shared by the store, the boot script and the customizer; no browser APIs here.
 * The colours themselves live in src/styles/themes/*.css, generated from scripts/themes/presets.mjs.
 */
export const PRESET_IDS = ["firouzeh", "lapis", "sahara", "fjord", "jungle", "noir"] as const
export type PresetId = (typeof PRESET_IDS)[number]
export const DEFAULT_PRESET: PresetId = "firouzeh"

export const MODES = ["light", "dark", "system"] as const
export type ThemeMode = (typeof MODES)[number]
export type ResolvedMode = Exclude<ThemeMode, "system">

export const THEME_STORAGE_KEY = "karvan-theme"

/** The browser chrome colour (<meta name="theme-color">), which can't read CSS variables: Firouzeh's background. */
export const THEME_COLOR = { light: "#FBF8F3", dark: "#081118" } as const

/**
 * Runs in <head> before the first paint, so a saved theme never flashes. It is a plain inline script rather than
 * next-themes, whose script React 19 reports (UpFork lesson L-ZG08), and pages stay static: the theme never needs a
 * cookie on the server. It reads what the zustand store in src/stores/theme.ts persists.
 */
export const themeBootScript = `(function(){try{var d=document.documentElement,s=JSON.parse(localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)})||"{}").state||{},m=s.mode||"system",p=s.preset||${JSON.stringify(
  DEFAULT_PRESET,
)};if(m==="dark"||(m!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))d.classList.add("dark");d.setAttribute("data-preset",p)}catch(e){}})();`
