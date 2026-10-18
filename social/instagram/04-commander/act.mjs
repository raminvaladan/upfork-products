// Commander: the cat's eyes follow the pointer around the hero, it watches the search being typed, and nods when a
// pick goes in the cart. The pointer finds its targets by their accessible names.
export function setup() {
  // the demo's own theme switch is not part of the product
  const s = document.createElement("style");
  s.textContent = ".fixed.bottom-5.right-5 { display: none !important; }";
  document.head.append(s);
}

export const pointer = {
  start: [430, 610],
  steps: [
    { at: 2.3, to: [1320, 190], dur: 1.0 },
    { at: 3.45, to: [880, 640], dur: 0.9 },
    { at: 4.5, to: { role: "combobox", name: "What does your pet need" }, click: true, dur: 0.7 },
    { at: 5.4, type: "salmon", cps: 8 },
    { at: 7.0, to: { role: "button", name: "^Add Wild Salmon Kibble to cart" }, click: true, dur: 0.7 },
    { at: 8.5, to: [1240, 300], dur: 0.9 },
    { at: 9.6, to: [1060, 420], dur: 0.8 },
  ],
};
