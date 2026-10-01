/**
 * The 120px dark-to-transparent gradient behind the header. It travels with the sticky header, so the white text stays
 * readable over the white page body at every scroll position, on every page.
 */
export function HeaderBackdrop() {
  return <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[120px] bg-header-backdrop" />;
}
