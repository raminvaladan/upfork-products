// OrbitGallery: the arc dragged one way and back (with its momentum), the layout morphed to a stack, a grid and
// back to the arc, then a card opened. Buttons are found by their accessible names.
export const pointer = {
  start: [1180, 640],
  steps: [
    { at: 2.3, to: [960, 250], dur: 0.6 },
    { at: 2.95, down: true },
    { at: 3.0, to: [440, 262], dur: 0.75 },
    { at: 3.78, up: true },
    { at: 4.6, to: [560, 250], dur: 0.45 },
    { at: 5.1, down: true },
    { at: 5.15, to: [1080, 240], dur: 0.7 },
    { at: 5.88, up: true },
    { at: 6.5, to: { role: "button", name: "^stack$" }, click: true, dur: 0.7 },
    { at: 7.9, to: { role: "button", name: "^grid$" }, click: true, dur: 0.45 },
    { at: 9.2, to: { role: "button", name: "^arc$" }, click: true, dur: 0.45 },
    { at: 10.6, to: [800, 410], click: true, dur: 0.7 },
    { at: 12.4, to: [1180, 600], dur: 0.8 },
  ],
};
