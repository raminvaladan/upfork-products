// Wisp on the café laptop: the wide shot, in to the screen, a question typed, the answer streaming with highlighted
// code, the Theme Customizer recolouring the app, back out, the end card.
// Product frames come from:  node capture.mjs --url=http://localhost:5810 --size=1440x920 --seconds=17 --warmup=3
//                              --script=instagram/06-wisp/act.mjs --out=instagram/06-wisp/product
export default {
  scene: "laptop-cafe",
  product: { dir: "product", fps: 30 },
  duration: 20.2,
  cover: 9.2,
  camera: [[0, "wide"], [1.0, "wide"], [2.2, "fit"], [2.5, "fit"], [3.2, { follow: 1.3 }], [15.9, { follow: 1.3 }], [16.4, "fit"], [16.6, "fit"], [17.4, "wide"], [20.2, "wide"]],
  fitZoom: 0.9, // the laptop's lid is wider than its screen: this keeps the whole laptop in the frame
  screenY: 1060,
  title: { kicker: "Pro · Next.js template", name: "Wisp", line: "AI chat app template", from: 1.4, to: 16.6 },
  captions: [
    { text: "Ask anything", from: 2.4, to: 5.6 },
    { text: "Answers stream in, code highlighted", from: 6.2, to: 10.8 },
    { text: "13 themes, light and dark", from: 11.4, to: 16.0 },
  ],
  end: { from: 17.3, name: "Wisp", line: "AI chat app for Next.js & shadcn/ui" },
};
