// Wisp: a question typed into the composer, the answer streaming in with highlighted code, then the Theme Customizer
// recolouring the whole app (presets, dark, Aurora). Targets are found by their accessible names.
export const pointer = {
  start: [1050, 700],
  steps: [
    { at: 2.3, to: { role: "textbox", name: "Message Wisp" }, click: true, dur: 0.65 },
    { at: 3.1, type: "Write a React button component", cps: 15 },
    { at: 5.4, to: { role: "button", name: "^Send$" }, click: true, dur: 0.5 },
    { at: 6.6, to: [1000, 560], dur: 0.9 },
    { at: 11.0, to: { role: "button", name: "^Theme Customizer$" }, click: true, dur: 0.8 },
    { at: 12.2, to: { role: "radio", name: "^Terracotta" }, click: true, dur: 0.55 },
    { at: 13.0, to: { role: "radio", name: "^Lagoon" }, click: true, dur: 0.45 },
    { at: 13.8, to: { role: "radio", name: "^Dark$" }, click: true, dur: 0.55 },
    { at: 14.7, to: { role: "radio", name: "^Aurora" }, click: true, dur: 0.55 },
    { at: 15.8, press: "Escape" },
    { at: 16.0, to: [1000, 600], dur: 0.8 },
  ],
};
