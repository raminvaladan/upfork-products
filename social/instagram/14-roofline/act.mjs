// Roofline over Paris (the URL's ll is lat,lng): price pills hovered (each shows its preview), one opened into the
// property page (the map flies to it), then its photo gallery. Targets are found by their accessible names.
export const pointer = {
  start: [1200, 760],
  steps: [
    { at: 2.4, to: { role: "button", name: "^Montmartre Studio" }, dur: 0.8 },
    { at: 3.8, to: { role: "button", name: "^Le Marais Apartment" }, dur: 0.8 },
    { at: 5.0, to: { role: "button", name: "^Saint-Germain Haussmann" }, click: true, dur: 0.7 },
    { at: 7.3, to: { role: "button", name: "^Show all photos" }, click: true, dur: 0.8, optional: true },
    { at: 9.4, press: "ArrowRight" },
    { at: 10.3, press: "ArrowRight" },
    { at: 11.3, press: "Escape" },
    { at: 11.6, to: [1150, 640], dur: 0.8 },
  ],
};
