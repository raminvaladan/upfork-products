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

/** The customizer's other choices (§12 row 20). Each is an attribute on <html>, set before the first paint. */
export const RADII = ["sharp", "default", "round"] as const
export type RadiusChoice = (typeof RADII)[number]
export const DENSITIES = ["comfortable", "compact"] as const
export type DensityChoice = (typeof DENSITIES)[number]
export const LATIN_FONTS = ["serif", "geist"] as const
export type LatinFont = (typeof LATIN_FONTS)[number]
export const PERSIAN_FONTS = ["vazirmatn", "system"] as const
export type PersianFont = (typeof PERSIAN_FONTS)[number]

/** Where the shell's stores persist. Here, because the boot script reads two of them and must not import a store. */
export const STORE_KEYS = {
  role: "karvan-role",
  wishlist: "karvan-wishlist",
  compare: "karvan-compare",
  recent: "karvan-recent",
  currency: "karvan-currency",
  consent: "karvan-consent",
  announce: "karvan-announce",
  searches: "karvan-searches",
  /** My Karvan's sidebar folded to icons: "1", or nothing (P6a). Not a zustand store, so the boot script reads it as a plain string. */
  accountRail: "karvan-account-rail",
  /** The console's sidebar folded to icons: "1", or nothing (P7a), read by the boot script like `accountRail`. */
  adminRail: "karvan-admin-rail",
  /** The console's sidebar width in px, dragged or keyed (P7a); the boot script writes it into `--admin-side-w`. */
  adminWidth: "karvan-admin-width",
} as const

/** The console sidebar's width range and default, in px. The boot script ignores a saved value outside it. */
export const ADMIN_SIDEBAR = { min: 224, max: 384, initial: 272 } as const

/** The browser chrome colour (<meta name="theme-color">), which can't read CSS variables: Firouzeh's background. */
export const THEME_COLOR = { light: "#FBF8F3", dark: "#081118" } as const

/**
 * Runs in <head> before the first paint, so a saved theme never flashes. It is a plain inline script rather than
 * next-themes, whose script React 19 reports (UpFork lesson L-ZG08), and pages stay static: the theme never needs a
 * cookie on the server. It reads what the zustand stores in src/stores persist, and it's also what keeps the header from
 * jumping for a returning visitor: `data-role` picks Sign in or the avatar, `data-announce-dismissed` hides the bar.
 */
export const themeBootScript = `(function(){try{var d=document.documentElement,g=function(k){return JSON.parse(localStorage.getItem(k)||"{}").state||{}},s=g(${JSON.stringify(
  THEME_STORAGE_KEY,
)}),m=s.mode||"system",p=s.preset||${JSON.stringify(
  DEFAULT_PRESET,
)};if(m==="dark"||(m!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))d.classList.add("dark");d.setAttribute("data-preset",p);if(s.radius&&s.radius!=="default")d.setAttribute("data-radius",s.radius);if(s.density==="compact")d.setAttribute("data-density","compact");if(s.fontLatin&&s.fontLatin!=="serif")d.setAttribute("data-font-latin",s.fontLatin);if(s.fontPersian&&s.fontPersian!=="vazirmatn")d.setAttribute("data-font-persian",s.fontPersian);var r=g(${JSON.stringify(
  STORE_KEYS.role,
)});if(r.role&&r.role!=="guest"&&!(r.until&&r.until<=Date.now()))d.setAttribute("data-role",r.role);var a=g(${JSON.stringify(
  STORE_KEYS.announce,
)}).dismissed;if(a)d.setAttribute("data-announce-dismissed",a);if(localStorage.getItem(${JSON.stringify(STORE_KEYS.accountRail)})==="1")d.setAttribute("data-account-rail","");if(localStorage.getItem(${JSON.stringify(
  STORE_KEYS.adminRail,
)})==="1")d.setAttribute("data-admin-rail","");var w=+localStorage.getItem(${JSON.stringify(STORE_KEYS.adminWidth)});if(w>=${ADMIN_SIDEBAR.min}&&w<=${ADMIN_SIDEBAR.max})d.style.setProperty("--admin-side-w",w+"px")}catch(e){}})();`
