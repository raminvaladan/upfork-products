// The web-only phone frame. On a wide screen the page draws a 375x812 phone and loads the
// shell itself inside it (`embed=1`), so a demo's window is the phone's screen, as it will
// be in UpFork's preview. Narrow screens and phones get the shell directly.

const PHONE = { width: 375, height: 812 };
const BEZEL = 11;
const BAR = 56;
const WIDE = 640;

export function showPhoneFrame(): boolean {
  const query = new URLSearchParams(window.location.search);
  if (window.parent !== window || query.has('embed') || window.innerWidth < WIDE) return false;

  const inner = new URLSearchParams(query);
  inner.set('embed', '1');

  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const root = document.getElementById('root');
  if (root) root.style.display = 'none';

  const stage = document.createElement('div');
  stage.className = 'kit-stage';
  stage.innerHTML = `
    <header class="kit-bar">
      <span class="kit-name">UpFork Mobile Kit</span>
      <span class="kit-size">${PHONE.width} × ${PHONE.height}</span>
    </header>
    <div class="kit-phone">
      <iframe class="kit-screen" title="Demo" src="?${inner.toString()}"></iframe>
    </div>`;
  document.body.appendChild(stage);

  const phone = stage.querySelector<HTMLDivElement>('.kit-phone')!;
  const fit = () => {
    const outerWidth = PHONE.width + BEZEL * 2;
    const outerHeight = PHONE.height + BEZEL * 2;
    const scale = Math.min(1, (window.innerHeight - BAR - 32) / outerHeight, (window.innerWidth - 32) / outerWidth);
    phone.style.transform = `scale(${scale})`;
    phone.style.marginBottom = `${(scale - 1) * outerHeight}px`;
  };
  fit();
  window.addEventListener('resize', fit);

  // The shell inside reports where it is, so a reload comes back to the same demo.
  window.addEventListener('message', (event: MessageEvent) => {
    const data = event.data as { type?: string; demo?: string | null; theme?: string } | null;
    if (!data || data.type !== 'kit:route') return;
    const next = new URLSearchParams();
    if (data.demo) next.set('demo', data.demo);
    if (data.theme && data.theme !== 'auto') next.set('theme', data.theme);
    const search = next.toString();
    window.history.replaceState(null, '', search ? `?${search}` : window.location.pathname);
  });

  return true;
}

const CSS = `
  :root { color-scheme: light dark; --page: #E9EBEF; --ink: #0B0C0E; --muted: #6B7079; --bezel: #0E0F12; --edge: rgba(11,12,14,.14); }
  @media (prefers-color-scheme: dark) {
    :root { --page: #060607; --ink: #F2F3F5; --muted: #8C9098; --bezel: #1A1B1F; --edge: rgba(255,255,255,.12); }
  }
  html, body { margin: 0; height: 100%; background: var(--page); }
  .kit-stage { min-height: 100%; display: flex; flex-direction: column; align-items: center; }
  .kit-bar {
    height: ${BAR}px; width: min(100%, 720px); box-sizing: border-box; padding: 0 20px;
    display: flex; align-items: center; justify-content: space-between;
    font: 600 13px/1 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; color: var(--ink);
  }
  .kit-size { color: var(--muted); font-weight: 500; font-variant-numeric: tabular-nums; }
  .kit-phone {
    width: ${PHONE.width}px; height: ${PHONE.height}px; padding: ${BEZEL}px; border-radius: 58px;
    background: var(--bezel); box-shadow: 0 0 0 1px var(--edge), 0 30px 80px -20px rgba(0,0,0,.45);
    transform-origin: top center; flex: none;
  }
  .kit-screen { width: 100%; height: 100%; border: 0; border-radius: ${58 - BEZEL}px; display: block; background: #000; }
`;
