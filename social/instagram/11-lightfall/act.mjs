// Lightfall: the light falls and the ticker pulses it, then the palette menu turns it Ember, Aurora and Orchid, and
// the theme goes light. Targets are found by their accessible names.
export const pointer = {
  start: [1180, 700],
  steps: [
    { at: 2.5, to: { role: "button", name: "^Palette" }, click: true, dur: 0.7 },
    { at: 3.8, to: { role: "option", name: "^Ember$" }, click: true, dur: 0.6 },
    { at: 5.6, to: { role: "button", name: "^Palette" }, click: true, dur: 0.5, optional: true },
    { at: 6.6, to: { role: "option", name: "^Aurora$" }, click: true, dur: 0.5 },
    { at: 8.2, to: { role: "button", name: "^Palette" }, click: true, dur: 0.5, optional: true },
    { at: 9.2, to: { role: "option", name: "^Orchid$" }, click: true, dur: 0.5 },
    { at: 10.8, to: { role: "radio", name: "^Light$" }, click: true, dur: 0.7 },
    { at: 11.9, to: [1180, 700], dur: 0.8 },
  ],
};
