// Sofreh on the panelled evening desk: the wide shot, in to the screen, the camera following the pointer through an
// order and its payment, back out, the end card.
// Product frames come from:  node capture.mjs --url=http://localhost:5710/en/pos --size=1600x923 --seconds=11.8
//                              --warmup=3 --script=instagram/03-sofreh/act.mjs --out=instagram/03-sofreh/product
export default {
  scene: "desk-panels",
  product: { dir: "product", fps: 30 },
  duration: 15.2,
  cover: 6.0,
  // [time, shot]: the camera eases between consecutive keys; { follow: z } slides after the pointer at z widths
  camera: [[0, "wide"], [1.0, "wide"], [2.2, "fit"], [2.6, "fit"], [3.3, { follow: 1.5 }], [10.2, { follow: 1.5 }], [10.9, "fit"], [11.3, "fit"], [12.1, "wide"], [15.2, "wide"]],
  fitZoom: 0.95,
  screenY: 1060,
  title: { kicker: "Pro · Next.js template", name: "Sofreh", line: "Restaurant POS & back office", from: 1.4, to: 11.3 },
  captions: [
    { text: "Ring up an order", from: 2.3, to: 6.4 },
    { text: "Charge and get paid", from: 6.9, to: 10.7 },
  ],
  end: { from: 12.0, name: "Sofreh", line: "POS, kitchen display & back office" },
};
