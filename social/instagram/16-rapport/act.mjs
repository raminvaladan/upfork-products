// Rapport: the grid and table views, back to the list, a search typed (matches highlight as you type), a contact
// opened into its details and its activity. Targets are found by their accessible names (no Backspace: it deletes).
export function setup() {
  // the demo's own theme switch is not part of the product
  const s = document.createElement("style");
  s.textContent = '[aria-label="Light theme"], [aria-label="Dark theme"], [aria-label="Follow the system"] { visibility: hidden !important; }';
  document.head.append(s);
}

export const pointer = {
  start: [1200, 720],
  steps: [
    { at: 2.4, to: { role: "button", name: "Grid view" }, click: true, dur: 0.75 },
    { at: 4.0, to: { role: "button", name: "Table view" }, click: true, dur: 0.5 },
    { at: 5.4, to: { role: "button", name: "List view" }, click: true, dur: 0.5 },
    { at: 6.3, to: { css: 'input[type="search"]' }, click: true, dur: 0.6 },
    { at: 7.0, type: "emma", cps: 7 },
    { at: 8.1, to: { text: "Emma Wilson" }, click: true, dur: 0.7 },
    { at: 10.1, to: { role: "tab", name: "^Activity" }, click: true, dur: 0.6, optional: true },
    { at: 11.4, to: [1150, 640], dur: 0.8 },
  ],
};
