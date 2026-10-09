/** The variables a portal (the detail view, the cursor) needs from the carousel it belongs to: it lives in <body>. */
const VARS = ["--dc-font-sans", "--dc-font-display", "--dc-font-serif", "--dc-font-script", "--dc-font-mono", "--dc-accent-now"];

/** Copies the carousel's fonts and accent onto a portal, wherever they were set (the root or any ancestor). */
export function copyVars(from: Element | null | undefined, to: HTMLElement | null | undefined) {
  if (!from || !to) return;
  const style = getComputedStyle(from);
  for (const name of VARS) {
    const value = style.getPropertyValue(name).trim();
    if (value) to.style.setProperty(name, value);
  }
}
