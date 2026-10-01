/**
 * The 120px dark-to-transparent gradient behind the header. It travels with the sticky header and keeps the white
 * text readable over the hero and the dark bands; the header hides it once it has turned white over the sheet.
 */
export function HeaderBackdrop() {
  return <div aria-hidden className="hdr-backdrop pointer-events-none absolute inset-x-0 top-0 -z-10 h-[120px] bg-header-backdrop transition-opacity duration-150" />;
}
