// Mailroom: a conversation opened from the inbox, a reply typed inline and sent (with its undo toast), then the
// compose window. Targets are found by their accessible names.
export function setup() {
  // the demo's own theme switch is not part of the product
  const s = document.createElement("style");
  s.textContent = '[role="radio"][aria-label="Light"], [role="radio"][aria-label="System"], [role="radio"][aria-label="Dark"] { visibility: hidden !important; }';
  document.head.append(s);
}

export const pointer = {
  start: [1200, 700],
  steps: [
    { at: 2.4, to: { role: "button", name: "^Sarah Johnson, Q4" }, click: true, dur: 0.75 },
    { at: 3.9, to: { role: "button", name: "^Reply$" }, click: true, dur: 0.7 },
    { at: 4.9, type: "Looks great, let's ship it on Friday.", cps: 16 },
    { at: 7.4, to: { role: "button", name: "^Send" }, click: true, dur: 0.6 },
    { at: 8.9, to: { role: "button", name: "^Compose" }, click: true, dur: 0.8 },
    { at: 10.0, to: { css: 'input[placeholder="Recipients"]' }, click: true, dur: 0.6 },
    { at: 10.7, type: "Priya", cps: 10 },
    { at: 11.4, press: "Enter" },
    { at: 11.7, to: { css: 'input[placeholder="Email subject"]' }, click: true, dur: 0.5 },
    { at: 12.3, type: "Launch day", cps: 12 },
    { at: 13.3, to: [1200, 640], dur: 0.8 },
  ],
};
