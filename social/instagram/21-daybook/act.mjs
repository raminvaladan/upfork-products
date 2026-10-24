// Daybook: Month to Week, the grid eased up to the morning, a drag across empty time that becomes "Design review"
// (quick create, Enter), "Review contracts" dragged from Tuesday afternoon to Friday morning, then a meeting opened to
// show everyone on it. Positions are for --size=1600x856 with the grid scrolled to 8 AM (one hour = 56 px).
export function setup() {
  // the demo page's own theme switch is not part of the product
  const s = document.createElement("style");
  s.textContent = '[aria-label="Light theme"], [aria-label="Dark theme"], [aria-label="Follow the system"] { visibility: hidden !important; }';
  document.head.append(s);
}

// Ease the time grid up to 8 AM (it opens at the current time) between 3.1 s and 3.9 s. This runs in the page (it is
// sent there as text), so what it remembers lives on window.
export function act(t) {
  const grid = document.querySelector("[data-time-scroll]");
  if (!grid || t < 3.1) return;
  if (window.__gridFrom === undefined) window.__gridFrom = grid.scrollTop;
  const from = window.__gridFrom;
  const k = Math.min(1, (t - 3.1) / 0.8);
  const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const want = Math.round(from + (448 - from) * e);
  if (grid.scrollTop !== want) grid.scrollTop = want;
}

export const pointer = {
  start: [1250, 700],
  steps: [
    { at: 2.2, to: { role: "button", name: "^Week$" }, click: true, dur: 0.6 },
    // Wednesday, 1:00 → 2:30 PM
    { at: 3.4, to: [984, 492], dur: 0.7 },
    { at: 4.4, down: true },
    { at: 4.5, to: [984, 566], dur: 1.0 },
    { at: 5.8, up: true },
    { at: 6.3, type: "Design review", cps: 10 },
    { at: 7.7, to: { role: "radio", name: "^Business$" }, click: true, dur: 0.5 },
    { at: 8.4, to: { role: "button", name: "^Save$" }, click: true, dur: 0.5 },
    // Review contracts, Tuesday 2 PM → Friday 11 AM (picked up at once, so no hover card starts)
    { at: 9.0, to: [800, 552], dur: 0.75 },
    { at: 9.85, down: true },
    { at: 10.1, to: [1293, 384], dur: 1.1 },
    { at: 11.5, up: true },
    // Tuesday's Team Meeting: everyone on it, with their replies
    { at: 12.0, to: [790, 270], click: true, dur: 0.6 },
    { at: 14.6, press: "Escape" },
    { at: 15.0, to: [1250, 700], dur: 0.7 },
  ],
};
