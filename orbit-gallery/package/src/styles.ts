import { darkTheme, lightTheme, themeCss } from "./theme";

// The component's stylesheet, rendered by OrbitGallery itself in a <style> (React 19 hoists and dedupes it), so
// there is no CSS file to import. Every class starts with og- and every custom property with --og-.
export const ORBIT_GALLERY_CSS = `
.og-root[data-og-theme="auto"]{${themeCss(lightTheme)}}
@media (prefers-color-scheme: dark){.og-root[data-og-theme="auto"]{${themeCss(darkTheme)}}}
.light .og-root[data-og-theme="auto"]{${themeCss(lightTheme)}}
.dark .og-root[data-og-theme="auto"]{${themeCss(darkTheme)}}

.og-root{position:relative;width:100%;height:100%;min-height:420px;overflow:hidden;isolation:isolate;
  background:var(--og-bg);color:var(--og-fg);font-family:var(--og-font-mono);
  touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;
  outline:none;cursor:grab}
.og-root[data-og-dragging]{cursor:grabbing}
.og-root *,.og-root *::before,.og-root *::after{box-sizing:border-box}
.og-canvas{position:absolute!important;inset:0;z-index:0}
.og-canvas canvas{display:block}
`;
