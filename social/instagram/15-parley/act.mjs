// Parley: the Product Team group opened, a message typed and sent, a 👍 added to a reaction, then a video call.
// Targets are found by their accessible names.
export function setup() {
  // the demo's own theme switch is not part of the product
  const s = document.createElement("style");
  s.textContent = '[aria-label="Light theme"], [aria-label="Dark theme"], [aria-label="Follow the system"] { visibility: hidden !important; }';
  document.head.append(s);
}

export const pointer = {
  start: [1200, 720],
  steps: [
    { at: 2.4, to: { role: "button", name: "^Product Team" }, click: true, dur: 0.75 },
    { at: 3.8, to: { css: "textarea" }, click: true, dur: 0.7 },
    { at: 4.6, type: "Onboarding v2 is live, thanks everyone!", cps: 17 },
    { at: 7.1, press: "Enter" },
    { at: 7.7, to: { role: "button", name: "^Let us discuss in standup" }, dur: 0.7, optional: true },
    { at: 9.2, to: { role: "button", name: "^Video call$" }, click: true, dur: 0.8 },
    { at: 11.0, to: [1000, 600], dur: 0.8 },
  ],
};
