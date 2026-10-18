// Dynamic Carousel: a flick that carries the arc through several cards on its momentum, a slow drag back (the
// cards lean into it), the active card opened into its detail view and closed again.
export function setup() {
  // the demo's own theme switch is not part of the product
  const s = document.createElement("style");
  s.textContent = '[role="radio"][aria-label="Light"], [role="radio"][aria-label="System"], [role="radio"][aria-label="Dark"] { visibility: hidden !important; }';
  document.head.append(s);
}

export const pointer = {
  start: [1250, 760],
  steps: [
    { at: 2.4, to: [1350, 610], dur: 0.6 },
    { at: 3.05, down: true },
    { at: 3.1, to: [230, 598], dur: 0.35 },
    { at: 3.47, up: true },
    { at: 5.4, to: [560, 610], dur: 0.5 },
    { at: 5.95, down: true },
    { at: 6.0, to: [1180, 600], dur: 1.0 },
    { at: 7.05, up: true },
    { at: 8.2, to: [792, 600], click: true, dur: 0.6 },
    { at: 10.2, to: { role: "button", name: "^Close" }, click: true, dur: 0.6, optional: true },
    { at: 11.2, to: [1250, 760], dur: 0.8 },
  ],
};
