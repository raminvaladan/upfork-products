// Lightfall on the blue shelf desk: the wide shot, in to the whole monitor, the light falling, four palettes, the
// light theme, back out, the end card.
// Product frames come from:  node capture.mjs --url=http://localhost:4510 --size=1600x903 --seconds=13 --warmup=4
//                              --dark --script=instagram/11-lightfall/act.mjs --out=instagram/11-lightfall/product
export default {
  scene: "desk-blue-shelf",
  product: { dir: "product", fps: 30 },
  duration: 16.2,
  cover: 5.0,
  camera: [[0, "wide"], [1.0, "wide"], [2.3, "fit"], [12.4, "fit"], [13.3, "wide"], [16.2, "wide"]],
  screenY: 1060,
  title: { kicker: "Pro · React + WebGL", name: "Lightfall", line: "Crypto & Web3 hero section", from: 1.4, to: 12.4 },
  captions: [
    { text: "Live GPU light, pulsed by the ticker", from: 2.3, to: 4.4 },
    { text: "Six palettes", from: 4.7, to: 10.6 },
    { text: "Light and dark themes", from: 10.9, to: 12.4 },
  ],
  end: { from: 13.2, name: "Lightfall", line: "A hero that moves with the market" },
};
