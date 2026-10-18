// Marketly on the night desk: the wide shot, in to the whole monitor, the Earth hero, the scroll into its chart
// screen and the market summary, the pointer along a chart, back out, the end card.
// Product frames come from:  node capture.mjs --url=http://localhost:3210 --size=1600x925 --seconds=13 --warmup=4
//                              --dark --script=instagram/08-marketly/act.mjs --out=instagram/08-marketly/product
export default {
  scene: "desk-night",
  product: { dir: "product", fps: 30 },
  duration: 16.2,
  cover: 2.6,
  camera: [[0, "wide"], [1.0, "wide"], [2.3, "fit"], [12.4, "fit"], [13.3, "wide"], [16.2, "wide"]],
  screenY: 1060,
  title: { kicker: "Pro · Next.js landing page", name: "Marketly", line: "Trading platform landing page", from: 1.4, to: 12.4 },
  captions: [
    { text: "A live 3D Earth hero", from: 2.4, to: 4.0 },
    { text: "Scroll into the charts", from: 4.3, to: 8.6 },
    { text: "Real market sections, mock data", from: 9.0, to: 12.3 },
  ],
  end: { from: 13.2, name: "Marketly", line: "A trading landing page, ready to re-skin" },
};
