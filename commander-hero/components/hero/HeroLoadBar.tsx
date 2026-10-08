/**
 * A 2px accent line at the hero's foot that fills while the frames arrive, then fades. The stage drives it through
 * the --cmd-load variable and data-cmd-loaded on the hero, so it never re-renders.
 */
export function HeroLoadBar() {
  return <div className="cmd-loadbar" aria-hidden="true" />;
}
