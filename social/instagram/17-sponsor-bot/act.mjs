// Sponsor Bot's admin panel on its local demo (a copy of the demo seed, API :5480, panel :4710): the overview, the
// statistics rolled down to the day-by-day chart, campaigns, the ad shop's calendar and all its orders, then
// Settings → Appearance → فارسی and the panel turns Persian, right to left, back on the overview. Signed in through the API before the page loads, with the demo's own account (local test values).
export async function prepare({ context, url }) {
  const r = await context.request.post(new URL("/api/auth/sign-in", url).href, {
    data: { email: "demo@example.com", password: "sponsorbot-demo", remember: true },
  });
  if (!r.ok()) throw new Error(`sign-in failed: ${r.status()}`);
}

export function setup() {
  // the demo's banner is not part of the product
  const s = document.createElement("style");
  s.textContent = ".bg-amber-soft.text-center { display: none !important; }";
  document.head.append(s);
}

export const pointer = {
  start: [1200, 720],
  steps: [
    { at: 2.5, to: { role: "link", name: "^Statistics$" }, click: true, dur: 0.8 },
    { at: 3.7, to: [950, 620], dur: 0.5 },
    { at: 4.3, wheel: 560, dur: 1.0 },
    { at: 5.5, to: [700, 600], dur: 0.5 },
    { at: 6.1, to: [1400, 590], dur: 1.5 },
    { at: 7.9, to: { role: "link", name: "^Campaigns$" }, click: true, dur: 0.8 },
    { at: 9.9, to: { role: "link", name: "^Calendar$" }, click: true, dur: 0.6 },
    { at: 11.9, to: { role: "link", name: "^Orders$" }, click: true, dur: 0.6 },
    { at: 12.9, to: { text: "All", exact: true, last: true }, click: true, dur: 0.6, optional: true },
    { at: 14.9, to: { role: "link", name: "^Settings$" }, click: true, dur: 0.7 },
    { at: 16.0, to: { text: "Appearance" }, click: true, dur: 0.6 },
    { at: 17.1, to: { text: "فارسی" }, click: true, dur: 0.7, optional: true },
    { at: 18.8, to: { css: 'aside a[href="/"], nav a[href="/"]' }, click: true, dur: 0.8, optional: true },
    { at: 20.6, to: [900, 600], dur: 0.8 },
  ],
};
