import type { Route, ThemeChoice } from './types';

const THEMES: ThemeChoice[] = ['auto', 'light', 'dark'];

/** `?demo=<product>/<demo>&theme=auto|light|dark&chrome=0` */
export function readRoute(): Route {
  const query = new URLSearchParams(window.location.search);
  const theme = query.get('theme') as ThemeChoice | null;
  return {
    demo: query.get('demo'),
    theme: theme && THEMES.includes(theme) ? theme : 'auto',
    chrome: query.get('chrome') !== '0',
  };
}

/** Keeps the address (and the phone frame around it, if any) on the demo being shown. */
export function writeRoute(route: Route): void {
  const query = new URLSearchParams(window.location.search);
  if (route.demo) query.set('demo', route.demo);
  else query.delete('demo');
  if (route.theme === 'auto') query.delete('theme');
  else query.set('theme', route.theme);
  const search = query.toString();
  window.history.replaceState(null, '', search ? `?${search}` : window.location.pathname);
  if (window.parent !== window) {
    window.parent.postMessage({ type: 'kit:route', demo: route.demo, theme: route.theme }, '*');
  }
}
