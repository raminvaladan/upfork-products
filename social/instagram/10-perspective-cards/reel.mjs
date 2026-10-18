// Perspective Cards on the sunlit desk: the wide shot, in to the whole monitor, the scene swept like a camera, a card
// lifted, opened into the lightbox and paged, flown back, back out, the end card.
// Product frames come from:  node capture.mjs --url=http://localhost:4310 --size=1600x938 --seconds=12.5 --warmup=4
//                              --script=instagram/10-perspective-cards/act.mjs --out=instagram/10-perspective-cards/product
export default {
  scene: "desk-day",
  product: { dir: "product", fps: 30 },
  duration: 15.6,
  cover: 8.4,
  camera: [[0, "wide"], [1.0, "wide"], [2.3, "fit"], [11.8, "fit"], [12.7, "wide"], [15.6, "wide"]],
  screenY: 1060,
  title: { kicker: "Pro · React + Framer Motion", name: "Perspective Cards", line: "3D parallax gallery hero", from: 1.4, to: 11.8 },
  captions: [
    { text: "It moves like a camera", from: 2.4, to: 4.8 },
    { text: "Cards lift and face you", from: 5.0, to: 6.2 },
    { text: "A cinematic lightbox", from: 6.6, to: 9.8 },
    { text: "Then it flies back into place", from: 10.0, to: 11.8 },
  ],
  end: { from: 12.6, name: "Perspective Cards", line: "A hero gallery with real depth" },
};
