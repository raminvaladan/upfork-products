// Duet Sidebar: the pointer down the glass dock (its tooltips), the brand mark pressed and the menu unfurling beside
// it, a row hovered (its dock icon lights too) and chosen (the indicator travels, the panel folds away), then Settings
// opened from the dock and the glass tint changed live, ending on the light theme. Targets are by position: the dock
// and the panel share their rows' names.
export function setup() {
  // the demo's own page switch is not part of the product
  const s = document.createElement("style");
  s.textContent = 'nav[aria-label="Demos"] { visibility: hidden !important; }';
  document.head.append(s);
}

export const pointer = {
  start: [1200, 700],
  steps: [
    { at: 2.4, to: [72, 346], dur: 0.8 },
    { at: 3.3, to: [72, 418], dur: 0.5 },
    { at: 4.1, to: [72, 139], click: true, dur: 0.7 },
    { at: 5.8, to: [399, 412], dur: 0.6 },
    { at: 6.6, to: [399, 340], click: true, dur: 0.5 },
    { at: 7.9, to: [72, 663], click: true, dur: 0.8 },
    { at: 9.2, to: { role: "radio", name: "^Ocean$" }, click: true, dur: 0.6 },
    { at: 10.3, to: { role: "radio", name: "^Violet$" }, click: true, dur: 0.4 },
    { at: 11.3, to: { role: "radio", name: "^Light$" }, click: true, dur: 0.6 },
    { at: 12.6, to: [1150, 600], dur: 0.8 },
  ],
};
