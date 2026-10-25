// Wayline (dark, simulation at 20×): the live map with trucks moving, TRK-208 opened (the map flies to it and its
// stops at risk), then Exceptions with the SLA risk's one-click fix, then the Dispatch board. Targets are found by
// their accessible names, so the script survives a different seed.
export function setup() {
  // Toasts sit in the corner the end card uses; the fix shows on the page itself.
  const s = document.createElement("style");
  s.textContent = "[data-sonner-toaster]{display:none!important}";
  document.head.append(s);
}

export const pointer = {
  start: [1250, 700],
  steps: [
    { at: 2.4, to: { role: "option", name: "^TRK-208" }, click: true, dur: 0.8 },
    { at: 6.4, to: { role: "link", name: "^Exceptions" }, click: true, dur: 0.8 },
    { at: 8.0, to: { role: "option", name: "deliveries at risk on TRK-208" }, click: true, dur: 0.7, optional: true },
    { at: 9.4, to: { role: "button", name: "^Reassign to" }, click: true, dur: 0.7, optional: true },
    { at: 11.6, to: { role: "link", name: "^Dispatch board" }, click: true, dur: 0.8 },
    { at: 13.4, to: [1100, 560], dur: 1.0 },
  ],
};
