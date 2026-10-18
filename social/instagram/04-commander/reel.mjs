// Commander on the blue studio desk: the wide shot, in to the screen, the camera following the pointer while the cat
// watches it, the search and the cart, back out, the end card.
// Product frames come from:  node capture.mjs --url=http://localhost:4210 --size=1600x856 --seconds=11 --warmup=3
//                              --dark --script=instagram/04-commander/act.mjs --out=instagram/04-commander/product
export default {
  scene: "desk-blue-studio",
  product: { dir: "product", fps: 30 },
  duration: 14.8,
  cover: 3.4,
  camera: [[0, "wide"], [1.0, "wide"], [2.2, "fit"], [2.5, "fit"], [3.2, { follow: 1.4 }], [10.0, { follow: 1.4 }], [10.7, "fit"], [11.0, "fit"], [11.8, "wide"], [14.8, "wide"]],
  fitZoom: 0.95,
  screenY: 1060,
  title: { kicker: "Pro · React + Next.js", name: "Commander", line: "Pet shop hero section", from: 1.4, to: 11.0 },
  captions: [
    { text: "Its eyes follow your cursor", from: 2.4, to: 4.6 },
    { text: "It watches you search", from: 4.9, to: 6.8 },
    { text: "And approves what you add", from: 7.2, to: 9.8 },
  ],
  end: { from: 11.7, name: "Commander", line: "A hero that watches back" },
};
