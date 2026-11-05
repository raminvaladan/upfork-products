// Meridian (light, the Meridian preset): the Finance overview with a look along its chart, Cash flow from the sidebar,
// Equities with live prices ticking and down to the holdings, then Ctrl K to Loans & EMIs and the prepayment
// simulator's slider drawn slowly. Targets are found by their accessible names.
// The app's queries answer after a mocked 250–600 ms on our clock, and a route's server payload arrives in real time:
// act() holds each step until the address the script expects is in and nothing in <main> is a skeleton or
// "Refreshing…", running the page's clock off the record meanwhile, so no loading state reaches a frame (Meridian's
// lesson 9.4: the old page passes a ready check before the route changes).
// The quotes still move every 3 s, but on our beat: the feed is frozen (the app's own hook for screenshots, which keeps
// its "Live" badge) and act() ticks it, so one tick lands on the KPIs and the next on the holdings once they're in view.

const LIGHT = { preset: "meridian", font: "geist", mode: "light", layout: "compact", scale: "lg", density: "comfortable", sidebar: "expanded" };

export async function prepare({ context, url }) {
  // light mode and the default preset, in the cookie the server renders <html> from and in the client's own copies
  await context.addCookies([{ name: "meridian-appearance", value: encodeURIComponent(JSON.stringify(LIGHT)), url }]);
  await context.addInitScript((a) => {
    window.__meridianFreezeQuotes = true;
    try {
      localStorage.setItem("meridian-appearance", JSON.stringify(a));
      localStorage.setItem("meridian-theme", "light");
    } catch {}
  }, LIGHT);
}

export function setup() {
  // Toasts and the scroll-to-top button stay off camera.
  const s = document.createElement("style");
  s.textContent = '[data-sonner-toaster],[aria-label="Scroll to top"]{display:none!important}';
  document.head.append(s);
  // Each navigation the script makes (a link clicked, Enter in the command palette) moves act() on to the next
  // address the moment it happens, in the same step, before the router has even started.
  window.__reelNav = 0;
  addEventListener("click", (e) => { if (e.target.closest?.("a[href]")) window.__reelNav++; }, true);
  addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.closest?.("[cmdk-root]")) window.__reelNav++; }, true);
}

export async function act(t) {
  // the quotes' ticks, 3 s apart: the KPIs at the top, the holdings after the scroll, one more under the palette
  const ticks = [9.9, 12.9, 15.9];
  window.__reelTicks ??= 0;
  while (window.__reelTicks < ticks.length && t >= ticks[window.__reelTicks] && window.__meridianQuotes) {
    window.__meridianQuotes.tick();
    window.__reelTicks++;
  }

  // the address each moment should show: the next one as soon as the script has clicked its link or pressed Enter
  const routes = ["/dashboard/finance", "/dashboard/cash-flow", "/investments/equities", "/emis"];
  const nav = window.__reelNav ?? 0;
  const want = routes[Math.min(nav, routes.length - 1)];
  const navigatedNow = nav !== (window.__reelNavSeen ?? 0);
  window.__reelNavSeen = nav;
  const ready = () => {
    const main = document.querySelector("#main");
    return location.pathname.startsWith(want) && !!main &&
      !!document.querySelector('[data-slot="sidebar-wrapper"][data-motion="ready"]') &&
      !main.querySelector('[aria-busy="true"], [data-slot="skeleton"]') &&
      !main.innerText.includes("Refreshing…") && document.fonts.status === "loaded";
  };
  if (document.documentElement.classList.contains("dark") && !window.__darkSeen) {
    window.__darkSeen = true;
    console.error(`reel: dark mode at ${t.toFixed(2)} s`);
  }
  if (ready()) return;
  window.__gaveUp ??= {};
  if (window.__gaveUp[want]) return;
  // zero-delay timeouts are real; new Date() reads the real clock (Date.now is ours)
  const yieldReal = () => new Promise((r) => setTimeout(r, 0));
  const start = new Date().getTime();
  let skipped = 0;
  while (!ready()) {
    if (new Date().getTime() - start > 8000) {
      window.__gaveUp[want] = true;
      console.error(`reel: ${want} not ready at ${t.toFixed(2)} s (${location.pathname})`);
      return;
    }
    for (let k = 0; k < 4; k++) await yieldReal();
    // the server's payload comes in real time; the mocked latency and the draw-ins need the page's clock to run
    if (location.pathname.startsWith(want)) { window.__vt.tick(16); skipped += 16; }
  }
  // a hold anywhere but on the step of a navigation means the frame before it may have caught a loading state
  if (t > 0) console.error(`reel: held ${t.toFixed(2)} s for ${want}, ${skipped} ms of page time off the record${navigatedNow ? "" : " (NOT on a navigation step: check the frame before)"}`);
}

export const pointer = {
  start: [1010, 560],
  steps: [
    // Finance overview: along the main chart, the tooltip following
    { at: 1.2, to: { css: '#main [data-slot="chart"]' }, dx: -260, dur: 1.1, optional: true },
    { at: 2.4, to: { css: '#main [data-slot="chart"]' }, dx: 220, dur: 1.4, optional: true },
    { at: 4.0, to: { role: "link", name: "^Cash Flow" }, click: true, dur: 0.8 },
    // Cash flow: rest on the page while it draws in
    { at: 5.6, to: [940, 470], dur: 1.2 },
    { at: 7.8, to: { role: "link", name: "^Equities" }, click: true, dur: 0.8 },
    // Equities: off the sidebar, the KPIs tick, then down to the holdings (their card's top under the header)
    { at: 9.2, to: [1060, 420], dur: 1.0 },
    { at: 10.6, wheel: 1820, dur: 2.0 },
    // Ctrl K, "loans", Enter
    { at: 14.2, press: "Control+k" },
    { at: 14.8, type: "loans", cps: 8 },
    { at: 16.0, press: "Enter" },
    { at: 16.5, to: { role: "button", name: "^Prepayment simulator" }, click: true, dur: 0.9 },
    // the slider, drawn slowly to the right
    { at: 18.1, to: { role: "slider", name: "Extra per month" }, dur: 0.7 },
    { at: 18.9, down: true },
    { at: 19.0, to: { role: "slider", name: "Extra per month" }, dx: 250, dur: 2.6 },
    { at: 21.7, up: true },
  ],
};
