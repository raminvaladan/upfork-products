// Velvet Sidebar: the pointer down the rows (the hover glow follows), Series chosen (the red bar travels), the bell
// and its notifications, the sidebar folded into its monogram rail (tooltips on the icons), then "Who's watching?"
// and another profile picked. Rows are found by their accessible names; the rail's icons by position.
export function setup() {
  // the demo's own page switch is not part of the product
  const s = document.createElement("style");
  s.textContent = 'nav[aria-label="Demos"] { visibility: hidden !important; }';
  document.head.append(s);
}

export const pointer = {
  start: [1200, 650],
  steps: [
    { at: 2.4, to: { role: "button", name: "^Continue watching$" }, dur: 0.8 },
    { at: 3.2, to: { role: "button", name: "^My List" }, dur: 0.5 },
    { at: 3.9, to: { role: "button", name: "^Series$" }, click: true, dur: 0.5 },
    { at: 5.4, to: { role: "button", name: "^Notifications" }, click: true, dur: 0.8 },
    { at: 7.2, press: "Escape" },
    { at: 7.6, to: { role: "button", name: "^Collapse sidebar$" }, click: true, dur: 0.7 },
    { at: 9.0, to: [42, 461], dur: 0.6 },
    { at: 9.7, to: [42, 507], dur: 0.4 },
    { at: 10.5, to: [42, 131], click: true, dur: 0.7 },
    { at: 11.9, to: { role: "button", name: "^Mara" }, click: true, dur: 0.6, optional: true },
    { at: 13.0, to: [1100, 600], dur: 0.7 },
  ],
};
