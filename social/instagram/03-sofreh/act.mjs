// Sofreh's POS: two dishes, each opened in its sheet (photo, options) and added to the ticket, then charge, exact
// cash, paid in full. The pointer finds each target by its words when it starts moving toward it.
export const pointer = {
  start: [1180, 640],
  steps: [
    { at: 2.2, to: { text: "Halloumi Garden Burger" }, click: true, dur: 0.65 },
    { at: 3.35, to: { role: "button", name: "^Add to ticket" }, click: true },
    { at: 4.5, to: { text: "Truffle Funghi" }, click: true, dur: 0.6 },
    { at: 5.6, to: { role: "button", name: "^Add to ticket" }, click: true },
    { at: 6.8, to: { role: "button", name: "Charge", last: true }, click: true, dur: 0.65 },
    { at: 8.1, to: { role: "button", name: "^Exact$" }, click: true },
    { at: 9.1, to: { role: "button", name: "^Take " }, click: true },
    { at: 10.3, to: { text: "Paid in full" }, dy: 130, dur: 0.8, optional: true },
  ],
};
