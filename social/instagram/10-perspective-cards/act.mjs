// Perspective Cards: the pointer sweeps the scene (it moves like a camera), rests on a card (it lifts and faces
// you), opens it into the lightbox, pages through with the arrow keys, closes (it flies back), and hovers another.
export function setup() {
  // the demo's own theme switch and Tune button are not part of the product
  const s = document.createElement("style");
  s.textContent = 'button[aria-label="Light"], button[aria-label="System"], button[aria-label="Dark"] { visibility: hidden !important; }';
  document.head.append(s);
  for (const b of document.querySelectorAll("button")) if (b.innerText.trim() === "Tune") b.style.visibility = "hidden";
}

export const pointer = {
  start: [800, 610],
  steps: [
    { at: 2.3, to: [1380, 300], dur: 1.2 },
    { at: 3.6, to: [250, 700], dur: 1.3 },
    { at: 5.0, to: [1260, 512], dur: 0.9 },
    { at: 6.25, to: [1266, 516], click: true, dur: 0.2 },
    { at: 7.8, press: "ArrowRight" },
    { at: 8.8, press: "ArrowRight" },
    { at: 9.9, press: "Escape" },
    { at: 10.6, to: [1090, 158], dur: 0.9 },
  ],
};
